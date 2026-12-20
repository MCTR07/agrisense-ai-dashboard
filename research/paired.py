"""Sensitivity to comparator and block length. Positive = candidate has smaller loss."""
import pandas as pd
from report import interval,OUT,METHODS
def main():
    d=pd.read_csv(OUT/'daily.csv',parse_dates=['date'])
    rows=[]
    for (split,target),a in d.groupby(['split','target']):
        for model in ['linear','boost']:
            b=a if model=='boost' else a.rename(columns={'linear':'boost','boost':'linear'})
            for ref in METHODS:
                if ref==model:continue
                for k in [7,14,28]:
                    r=interval(b,target,'linear' if ref=='boost' else ref,k)
                    r.update(reference=ref,candidate=model,split=split,target=target)
                    rows.append(r)
    pd.DataFrame(rows).to_csv(OUT/'paired.csv',index=False)
if __name__=='__main__':main()
