"""Export FID-addressable render positions without modifying measurement data."""
import gzip,hashlib,importlib.util,json,struct,sys,zipfile
from pathlib import Path
spec=importlib.util.spec_from_file_location('audit',Path(__file__).with_name('v8-mesh-audit.py'))
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
source=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
assert hashlib.sha256(source.read_bytes()).hexdigest()==a.EXPECTED_ZIP
origin=(2683500.0,1225500.0,553.9292602539062)
index={};data=bytearray()
with zipfile.ZipFile(source) as z:
    for row in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
        fid=str(row['fid']);assert fid not in index
        blob=bytes.fromhex(row['wkb_hex']);typ,faces=a.parse(blob)
        start=len(data)
        for triangle in faces:
            for e,n,h in triangle:
                data.extend(struct.pack('<fff',e-origin[0],h-origin[2],-(n-origin[1])))
        index[fid]={'byteOffset':start,'byteLength':len(data)-start,'triangleCount':len(faces),'sourceWkbSha256':hashlib.sha256(blob).hexdigest()}
assert len(index)==3459 and len(data)==271570*36
(out/'positions.bin').write_bytes(data)
(out/'render-index.json').write_text(json.dumps({'crs':'EPSG:2056','origin':origin,'sourceSha256':a.EXPECTED_ZIP,'positionsSha256':hashlib.sha256(data).hexdigest(),'buildings':index,'layout':'float32-le XYZ, nonindexed, all source faces'},separators=(',',':')))
print('Exported',len(index),'buildings;',len(data),'bytes')
