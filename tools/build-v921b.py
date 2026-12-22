"""V9.21-B: one additional centre from the existing native terrain tile (cell 42788)."""
import hashlib,json,sys,struct
from pathlib import Path
root=Path(sys.argv[1]);d=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def inv():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
before=json.loads((d/'v921a-manifest.json').read_text());assert inv()==before
p=root/'index.html';s=p.read_text();assert s.count('V9.21-A')==4;p.write_text(s.replace('V9.21-A','V9.21-B'))
p=root/'terrain/overview-centers.bin';b=p.read_bytes();pairs=list(struct.iter_unpack('<If',b));assert len(pairs)==2500
cell=42788;i,j=cell%250,cell//250;x,y=i*10+5,j*10+5
block=(root/'terrain'/f'{y//250*10+x//250}.bin').read_bytes()
h,=struct.unpack_from('<f',block,4*((y%250)*250+x%250));assert cell not in dict(pairs)
b2=b''.join(struct.pack('<If',*v) for v in sorted(pairs+[(cell,h)]));p.write_bytes(b2)
p=root/'v8-streaming.mjs';s=p.read_text();assert s.count('bytes.byteLength!==20000')==1 and s.count('i<20000')==1 and s.count(sha(b))==1
p.write_text(s.replace('bytes.byteLength!==20000','bytes.byteLength!==20008').replace('i<20000','i<bytes.byteLength').replace(sha(b),sha(b2)))
after=inv();assert {k for k in before if before[k]!=after[k]}=={'index.html','terrain/overview-centers.bin','v8-streaming.mjs'}
if '--record' in sys.argv:
 (d/'v921b-manifest.json').write_text(json.dumps(after,indent=2,sort_keys=True)+'\n')
else:assert after==json.loads((d/'v921b-manifest.json').read_text())
print('PASS: 118 files unchanged, all building and native raster coordinates unchanged; one existing native centre added to overview cell 42788',h)
