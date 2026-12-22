"""Check all original WKB identities and compare the two exceptional FIDs to rendered geometry."""
import hashlib,gzip,json,struct,sys,zipfile
from pathlib import Path
from collections import Counter
source,root,out,prior=map(Path,sys.argv[1:5]);ids={r['fid'] for r in json.loads(prior.read_text())['rows'] if r['local']['nativeAbove']};assert len(ids)==42;ids.add('994')
idx=json.loads((root/'render/render-index.json').read_bytes());raw=(root/'render/positions.bin').read_bytes()
sha=lambda x:hashlib.sha256(x).hexdigest()
assert sha(source.read_bytes())==idx['sourceSha256'];assert sha(raw)==idx['positionsSha256']
seen=set();rows=[]
def parse(w):
    off=0
    def get(fmt):
        nonlocal off
        r=struct.unpack_from(fmt,w,off);off+=struct.calcsize(fmt);return r
    endian,t=get('<BI');assert endian==1 and t in (1006,1016)
    n,=get('<I');f=[]
    for _ in range(n):
        assert get('<BI')==(1,1003 if t==1006 else 1017)
        assert get('<II')==(1,4)
        a=tuple(get('<ddd') for _ in range(4));assert a[0]==a[-1];f.append(a[:3])
    assert off==len(w);return f
with zipfile.ZipFile(source) as z,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz')) as stream:
    for line in stream:
        r=json.loads(line);fid=str(r['fid']);assert fid not in seen;seen.add(fid)
        rec=idx['buildings'][fid];w=bytes.fromhex(r['wkb_hex']);assert sha(w)==rec['sourceWkbSha256'],fid
        if fid in ids:
            e,n,h=idx['origin'];faces=parse(w);sf=[tuple(struct.unpack('<fff',struct.pack('<fff',x-e,y-h,n-z)) for x,z,y in t) for t in faces]
            rf=[tuple(tuple(a[i:i+3]) for i in (0,3,6)) for a in struct.iter_unpack('<9f',raw[rec['byteOffset']:rec['byteOffset']+rec['byteLength']])]
            key=lambda t:tuple(sorted(t))
            assert Counter(map(key,sf))==Counter(map(key,rf)),fid
            rows.append({'fid':fid,'triangles':len(sf),'sourceRenderUnorientedTriangleMultisetIdentical':True,'sourceWkbSha256':sha(w),'sourceTrianglesLocalDouble':[[[x-e,y-h,n-z] for x,z,y in t] for t in faces]})
assert seen==set(idx['buildings'])
out.write_text(json.dumps({'allSourceWkbHashesVerified':len(seen),'sourceArchiveSha256':idx['sourceSha256'],'candidates':rows},separators=(',',':'))+'\n')
print('PASS all WKB hashes and all selected source/render face multisets',len(seen),[(r['fid'],r['triangles']) for r in rows])
