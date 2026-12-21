import hashlib,json,sys,zipfile
from pathlib import Path
names=['index.html','map-touch.mjs','v8-streaming.mjs','v9-building-overlay.mjs']
with zipfile.ZipFile(sys.argv[1]) as z:
    assert z.testzip() is None
    assert len(z.namelist())==len(set(z.namelist()))
    assert not any(n.endswith('.zip') for n in z.namelist())
    inventory={n:hashlib.sha256(z.read(n)).hexdigest() for n in names}
    print(json.dumps(inventory,indent=2))
    if len(sys.argv)>2:
        for n,h in inventory.items():
            assert hashlib.sha256((Path(sys.argv[2])/n).read_bytes()).hexdigest()==h,n
