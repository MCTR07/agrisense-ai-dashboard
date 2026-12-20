"""AgriSense retrospective daily maximum temperature and >=1 mm event benchmark."""
from functools import lru_cache
import os
for key in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ[key] = '1'
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import json
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import Ridge, LogisticRegression
from sklearn.ensemble import (HistGradientBoostingRegressor, HistGradientBoostingClassifier,
                              RandomForestRegressor, RandomForestClassifier)
from fetch import COLS, SITES, digest, url

MODELS = ['yesterday', 'week', 'month', 'climate', 'linear', 'forest', 'boost']
DATES = pd.date_range('2016-01-01', '2025-12-31')
OUT = Path('results')

def require(ok, why):
    if not ok:
        raise ValueError(why)

@lru_cache(maxsize=1)
def load():
    manifest = json.loads(Path('data/manifest.json').read_text())
    frames, grids = {}, set()
    for site, coords in SITES.items():
        raw = json.loads(Path('data', site+'.json').read_text())
        grid = (raw['latitude'],raw['longitude'])
        require(grid not in grids and max(abs(a-b) for a,b in zip(coords,grid))<0.4, site+' grid')
        grids.add(grid)
        require(manifest[site]==dict(url=url(*coords),grid=list(grid),daily_sha256=digest(raw)),site+' manifest')
        require(raw['utc_offset_seconds']==19800 and
                [raw['daily_units'][c] for c in COLS]==['°C','°C','mm','km/h'],site+' units/time')
        d = pd.DataFrame(raw['daily']).set_index('time')[COLS].astype(float)
        d.index = pd.to_datetime(d.index)
        require(d.index.equals(DATES) and np.isfinite(d.values).all(),site+' calendar/missing')
        require((d.iloc[:,0]>=d.iloc[:,1]).all() and (d.iloc[:,2:]>=0).all().all(),site+' ranges')
        frames[site] = d
    return frames

def features(d):
    # The row index is the TARGET day. Shift before doing any arithmetic on observations.
    past = d.shift(1)
    phase = 2*np.pi*d.index.dayofyear/365.25
    x = pd.DataFrame(dict(sin=np.sin(phase),cos=np.cos(phase)),index=d.index)
    for c in COLS:
        a = np.log1p(past[c]) if c==COLS[2] else past[c]
        for lag in [1,2,7]:
            x[c+str(lag)] = a.shift(lag-1)
        for width in [7,28]:
            x[c+'mean'+str(width)] = a.rolling(width).mean()
    return x

def reference(y, binary, year):
    prev = y.shift(1)
    hist = y[y.index.year<year]
    fn = 'mean' if binary else 'median'
    out = pd.DataFrame({'yesterday':prev, 'week':prev.rolling(7).agg(fn),
                        'month':prev.rolling(28).agg(fn)})
    out['climate'] = y.index.month.map(hist.groupby(hist.index.month).agg(fn))
    return out

def fold(args):
    site, year, transfer = args
    frames = load()
    train_sites = [s for s in frames if s!=site] if transfer else [site]
    test = frames[site].loc[str(year)]
    xt = features(frames[site]).loc[test.index]
    train = [frames[s].loc[:str(year-1)] for s in train_sites]
    x = pd.concat([features(d).iloc[28:] for d in train])
    require(x.index.max()<test.index.min(), 'chronology')
    results = []
    for binary, target in enumerate(['Tmax','Rain']):
        def label(d):
            return (d[COLS[2]]>=1).astype(int) if binary else d[COLS[0]]
        y = pd.concat([label(d).iloc[28:] for d in train])
        require(x.index.equals(y.index), 'alignment')
        predictions = reference(label(frames[site]),binary,year).loc[test.index].copy()
        # Transfer excludes the target grid from both parameter fitting and monthly normals.
        if transfer:
            hist = pd.concat([label(d) for d in train])
            predictions['climate'] = test.index.month.map(hist.groupby(hist.index.month).agg('mean' if binary else 'median'))
        linear = LogisticRegression(C=1,max_iter=500) if binary else Ridge(alpha=1)
        rf = RandomForestClassifier if binary else RandomForestRegressor
        gb = HistGradientBoostingClassifier if binary else HistGradientBoostingRegressor
        learners = dict(linear=make_pipeline(StandardScaler(),linear),
                        forest=rf(n_estimators=48,max_depth=10,min_samples_leaf=8,
                                  max_features=0.6,random_state=42,n_jobs=1),
                        boost=gb(max_iter=80,learning_rate=.06,max_leaf_nodes=15,
                                 l2_regularization=1,early_stopping=False,random_state=42))
        for name, model in learners.items():
            model.fit(x,y)
            predictions[name] = model.predict_proba(xt)[:,1] if binary else model.predict(xt)
        require(np.isfinite(predictions.values).all(),'nonfinite prediction')
        if binary:
            require(predictions.min().min()>=0 and predictions.max().max()<=1,'invalid probability')
        results.append(predictions.assign(actual=label(test),site=site,target=target,
                          split='transfer' if transfer else 'local',train_n=len(y)))
    return pd.concat(results)

if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    frames=load()
    pd.concat([d.assign(site=s) for s,d in frames.items()]).to_csv(OUT/'inputs.csv',index_label='date')
    jobs=[(s,y,False) for y in [2023,2024,2025] for s in SITES]+[(s,2025,True) for s in SITES]
    with ProcessPoolExecutor(max_workers=4) as pool:
        runs=[]
        for job, run in zip(jobs,pool.map(fold,jobs)):
            print(job,flush=True)
            runs.append(run)
    full=pd.concat(runs)
    require(len(full)==12*2*(1096+365),'incomplete folds')
    full.to_csv(OUT/'daily.csv',index_label='date')
    from report import summarize
    summarize()
