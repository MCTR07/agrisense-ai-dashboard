from pathlib import Path
import json
from benchmark import load
expected=json.loads(Path('snapshot.json').read_text())
seen=json.loads(Path('data/manifest.json').read_text())
bad=[s for s in sorted(set(expected)|set(seen)) if expected.get(s)!=seen.get(s)]
if bad:raise SystemExit('Snapshot mismatch: '+', '.join(bad))
print('Verified daily hashes, coordinates and units for',len(load()),'grids')
