"""Apply only isolated diagnostic overrides to verified V9.7.1 extracted package."""
import hashlib,json,sys
from pathlib import Path
repo=Path(__file__).resolve().parents[1]
root=Path(sys.argv[1])
old=json.loads((repo/'docs/v9-mobile-files.json').read_text())
new=json.loads((repo/'docs/v9.8-diagnosis-files.json').read_text())
def inventory():return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file()}
assert inventory()==old
changed={n for n in new if old.get(n)!=new[n]}
assert changed=={'index.html','v9-building-overlay.mjs','repair-hypotheses.json','CHANGELOG-V9.8-DIAG.txt'}
for n in changed:
    data=(repo/'docs/v9-repair-hypothesis-meshes.json' if n=='repair-hypotheses.json' else repo/'mobile-diagnosis'/n).read_bytes()
    assert hashlib.sha256(data).hexdigest()==new[n]
    (root/n).write_bytes(data)
assert inventory()==new
print('Verified',len(new),'V9.8 diagnostic package files')
