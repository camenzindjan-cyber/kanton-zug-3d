"""Build a lossless FID index from the pinned V8 measurement package.
Offsets refer to source triangle order, NOT the existing renderer buffer.
"""
import gzip,hashlib,importlib.util,json,sys,zipfile
from pathlib import Path
spec=importlib.util.spec_from_file_location('audit',Path(__file__).with_name('v8-mesh-audit.py'))
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
source=Path(sys.argv[1]);out=Path(sys.argv[2])
assert hashlib.sha256(source.read_bytes()).hexdigest()==a.EXPECTED_ZIP
rows={};offset=0
with zipfile.ZipFile(source) as z:
    for row in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
        fid=str(row['fid']);assert fid not in rows
        blob=bytes.fromhex(row['wkb_hex']);typ,faces=a.parse(blob)
        rows[fid]={'triangleOffset':offset,'triangleCount':len(faces),'sourceWkbSha256':hashlib.sha256(blob).hexdigest()}
        offset+=len(faces)
assert len(rows)==3459 and offset==271570
out.write_text(json.dumps({'crs':'EPSG:2056','sourceSha256':a.EXPECTED_ZIP,'layout':'source-order-only','triangleCount':offset,'buildings':rows},separators=(',',':')))
print('Indexed',len(rows),'source buildings;',offset,'triangles')
