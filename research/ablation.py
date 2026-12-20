"""Local folds only. Remove feature families without changing rows or regularization."""
from benchmark import *
from sklearn.metrics import mean_absolute_error, brier_score_loss

def main():
    rows=[]
    for site,d in load().items():
        x=features(d).iloc[28:]
        for year in (2023,2024,2025):
            tr=x.index.year<year
            te=x.index.year==year
            for target in ['Rain','Tmax']:
                binary=target=='Rain'
                y=((d[COLS[2]]>=1).astype(int) if binary else d[COLS[0]]).iloc[28:]
                own=COLS[2] if binary else COLS[0]
                for name,cols in [('calendar',['sin','cos']),('own+calendar',[c for c in x if c.startswith(own) or c in ['sin','cos']]),('weather',list(x.columns[2:])),('full',list(x))]:
                    f=x[cols]
                    model=make_pipeline(StandardScaler(),LogisticRegression(C=1,max_iter=500) if binary else Ridge(alpha=1))
                    model.fit(f[tr],y[tr])
                    loss=brier_score_loss(y[te],model.predict_proba(f[te])[:,1]) if binary else mean_absolute_error(y[te],model.predict(f[te]))
                    rows.append([site,year,target,name,te.sum(),loss])
    a=pd.DataFrame(rows,columns=['site','year','target','features','n','loss'])
    a.to_csv(OUT/'ablation.csv',index=False)
    for (target,name),r in a.groupby(['target','features']):
        score=np.average(r.loss,weights=r.n)
        print(target,name,score)
        if name=='full':
            ref=pd.read_csv(OUT/'scores.csv')
            np.testing.assert_allclose(score,ref.query("split=='local' and group=='all' and target==@target").linear.item())
if __name__=='__main__':main()
