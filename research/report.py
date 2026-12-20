"""Date-paired metrics. Positive gains favour gradient boosting."""
import numpy as np
import pandas as pd
from pathlib import Path
OUT=Path('results')
METHODS=['yesterday','week','month','climate','linear','forest','boost']

def interval(g, target, baseline, block, draws=2000):
    err=g[METHODS].sub(g.actual,axis=0).abs()**(2 if target=='Rain' else 1)
    delta=(err[baseline]-err.boost).groupby(g.date).mean().sort_index().to_numpy()
    rng=np.random.default_rng(20261221)
    n=len(delta)
    starts=rng.integers(n,size=(draws,-(-n//block)))
    idx=((starts[:,:,None]+np.arange(block))%n).reshape(draws,-1)[:,:n]
    lo,hi=np.quantile(delta[idx].mean(1),[.025,.975])
    return dict(reference=baseline,block=block,gain=delta.mean(),low=lo,high=hi)

def summarize():
    a=pd.read_csv(OUT/'daily.csv',parse_dates=['date'])
    assert not a.duplicated(['date','site','target','split']).any()
    a['season']=a.date.dt.month.map({i:'Jan-Feb' if i<=2 else 'Mar-May' if i<=5 else 'Jun-Sep' if i<=9 else 'Oct-Dec' for i in range(1,13)})
    a['year']=a.date.dt.year
    scores=[]; intervals=[]
    for (split,target),d in a.groupby(['split','target']):
        rain=target=='Rain'
        for key in ['all','site','season','year','grid_year']:
            if key=='grid_year' and split!='local':continue
            groups=[('all',d)] if key=='all' else d.groupby(['site','year'] if key=='grid_year' else key)
            for label,h in groups:
                errs=h[METHODS].sub(h.actual,axis=0)
                loss=(errs**2).mean() if rain else errs.abs().mean()
                scores.append(dict(split=split,target=target,group=key,label=label,n=len(h),
                              winner=loss.idxmin(),**loss.to_dict()))
        for baseline in METHODS[:4]:
            for size in [7,14,28]:
                intervals.append(dict(split=split,target=target,**interval(d,target,baseline,size)))
    scores=pd.DataFrame(scores)
    scores.to_csv(OUT/'scores.csv',index=False)
    print(scores[scores.group=='all'].to_string(index=False))
    pd.DataFrame(intervals).to_csv(OUT/'intervals.csv',index=False)
    diagnostics=[];calibration=[]
    for split,d in a.groupby('split'):
        t=d[d.target=='Tmax'];r=d[d.target=='Rain']
        for name in METHODS:
            e=t[name]-t.actual
            q=r[name];wet=r.actual==1; flag=q>=.5
            diagnostics.append(dict(split=split,method=name,rmse=np.sqrt((e**2).mean()),bias=e.mean(),
                events=wet.sum(),wet_loss=((1-q[wet])**2).mean(),dry_loss=(q[~wet]**2).mean(),
                hits=(wet&flag).sum(),misses=(wet&~flag).sum(),false_alarms=(~wet&flag).sum(),
                precision=wet[flag].mean(),recall=flag[wet].mean()))
            for k,h in r.groupby(np.minimum(9,np.floor(q*10).astype(int))):
                calibration.append(dict(split=split,method=name,bin_start=k/10,n=len(h),mean_p=h[name].mean(),observed=h.actual.mean()))
    for name,data in [('diagnostics',diagnostics),('calibration',calibration)]:
        pd.DataFrame(data).to_csv(OUT/(name+'.csv'),index=False)

if __name__=='__main__':
    summarize()
