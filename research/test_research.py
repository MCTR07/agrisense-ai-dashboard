import unittest
from benchmark import *
from report import interval

class Tests(unittest.TestCase):
    def test_manifest(self):
        frames=load()
        self.assertEqual(sum(map(len,frames.values())),43836)
        self.assertEqual(len({digest(json.loads(Path('data',s+'.json').read_text())) for s in frames}),12)

    def test_future(self):
        d=load()['Bengaluru']
        changed=d.copy()
        day='2025-02-17'
        changed.loc[day:,:]=999
        pd.testing.assert_frame_equal(features(d).loc[:day],features(changed).loc[:day])
        for b in [False,True]:
            def refs(df):
                y=(df[COLS[2]]>=1).astype(int) if b else df[COLS[0]]
                return reference(y,b,2025).loc['2025-01-01':day]
            pd.testing.assert_frame_equal(refs(d),refs(changed))

    def test_folds(self):
        if not (OUT/'daily.csv').exists():self.skipTest('Run benchmark first')
        a=pd.read_csv(OUT/'daily.csv',parse_dates=['date'])
        self.assertEqual(len(a),35064)
        self.assertFalse(a.isna().any().any())
        self.assertFalse(a.duplicated(['date','target','site','split']).any())
        for (site,target,split),d in a.groupby(['site','target','split']):
            f=load()[site]
            y=f[COLS[0]] if target=='Tmax' else (f[COLS[2]]>=1).astype(int)
            self.assertEqual(len(d),1096 if split=='local' else 365)
            np.testing.assert_allclose(d.actual,y.loc[d.date])
            np.testing.assert_allclose(d.yesterday,y.shift(1).loc[d.date])
            n=d.date.dt.year.map(lambda year: (len(f.loc[:str(year-1)])-28)*(11 if split=='transfer' else 1))
            np.testing.assert_array_equal(d.train_n,n)
            if target=='Rain':self.assertTrue(((d[MODELS]>=0)&(d[MODELS]<=1)).all().all())

    def test_scores(self):
        if not (OUT/'scores.csv').exists():self.skipTest('Run report first')
        a=pd.read_csv(OUT/'daily.csv')
        summary=pd.read_csv(OUT/'scores.csv')
        for r in summary[summary.group=='all'].itertuples():
            d=a[(a.target==r.target)&(a.split==r.split)]
            for m in MODELS:
                value=sum(abs(v-y)**(1 if r.target=='Tmax' else 2) for v,y in zip(d[m],d.actual))/len(d)
                self.assertAlmostEqual(value,getattr(r,m),10)

if __name__=='__main__':unittest.main()
