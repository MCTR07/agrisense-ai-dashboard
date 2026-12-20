"""Fetch one grid series per city. Reuse local snapshots unless explicitly removed."""
import json, subprocess, hashlib, time
from pathlib import Path
from urllib.parse import urlencode
SITES=dict(Bengaluru=(12.9716,77.5946),Kolar=(13.136,78.129),Chikkaballapur=(13.435,77.731),Mysuru=(12.296,76.639),Mandya=(12.524,76.895),Hassan=(13.007,76.10),Tumakuru=(13.34,77.10),Chitradurga=(14.23,76.4),Davanagere=(14.464,75.922),Shivamogga=(13.93,75.568),Belagavi=(15.849,74.498),Ballari=(15.14,76.92))
COLS='temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max'.split(',')
def url(lat,lon):
 return 'https://archive-api.open-meteo.com/v1/archive?'+urlencode(dict(latitude=lat,longitude=lon,start_date='2016-01-01',end_date='2025-12-31',daily=','.join(COLS),timezone='Asia/Kolkata',models='era5'),safe=',')
def digest(obj):
 return hashlib.sha256(json.dumps(obj['daily'],sort_keys=True,separators=(',',':')).encode()).hexdigest()
if __name__=='__main__':
 Path('data').mkdir(exist_ok=True)
 log={}
 for site,coords in SITES.items():
  path=Path('data',site+'.json')
  if not path.exists():
   raw=subprocess.check_output(['curl','--max-time','90','--retry','3','-fsS',url(*coords)])
   json.loads(raw)['daily']
   path.write_bytes(raw)
   time.sleep(1)
  obj=json.loads(path.read_text())
  log[site]=dict(url=url(*coords),grid=[obj['latitude'],obj['longitude']],daily_sha256=digest(obj))
  print(site,log[site]['grid'],len(obj['daily']['time']),flush=True)
 Path('data/manifest.json').write_text(json.dumps(log,indent=2))
