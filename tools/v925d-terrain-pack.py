"""Pack verified terrain blocks into HTTP-friendly tile blobs; preserve all native sample bits."""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
def req(c,m):
 if not c:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def verified(root,r):
 p=root/r['file'];b=p.read_bytes();req(len(b)==r['bytes'] and sha(b)==r['sha256'],'input blob hash/size');return b
def tile_pack(root,t):
 key=t['key'];expected=[(0,0),(250,0),(0,250),(250,250)]
 req(len(t['blocks'])==4 and [(b['xOffset'],b['yOffset']) for b in t['blocks']]==expected,'block placement')
 blocks=[verified(root,b) for b in t['blocks']]
 req(all(len(b)==250000 for b in blocks),'block size')
 native=np.empty((500,500),dtype='<f4')
 for b,(x,y) in zip(blocks,expected):native[y:y+250,x:x+250]=np.frombuffer(b,dtype='<f4').reshape(250,250)
 req(sha(native.tobytes())==t['nativeSampleSha256'] and np.isfinite(native).all(),'native sample mismatch')
 coarse=verified(root,t['coarse']);axis=t['coarse']['nativeIndices']
 req(axis==list(range(0,500,10))+[499] and coarse==native[np.ix_(axis,axis)].tobytes(),'overview mismatch')
 detail=b''.join(blocks);parts=[]
 for i,b in enumerate(blocks):parts.append(dict(offset=i*250000,bytes=len(b),sha256=sha(b),xOffset=expected[i][0],yOffset=expected[i][1]))
 return detail,coarse,parts
def build(root,out):
 m=json.loads((root/'manifest.json').read_text())
 req(m['version']=='V9.25-B' and m['tiles']==289 and m['nativeSamples']==72250000 and m['detailBlocks']==1156 and not m['heightResampled'] and not m['geometryChanged'] and not m['releaseAllowed'],'terrain stage gate')
 records=m['tileRecords'];req(len(records)==len({t['key'] for t in records})==289,'tile identity')
 out.mkdir(parents=True,exist_ok=True);(out/'tiles').mkdir(exist_ok=True)
 results=[];coarse=[];offset=0
 for t in sorted(records,key=lambda r:r['key']):
  detail,c,parts=tile_pack(root,t);name='tiles/'+t['key']+'.bin';p=out/name;p.write_bytes(detail);req(digest(p)==sha(detail),'detail output checksum')
  results.append({k:t[k] for k in ('key','sourceSha256','nativeSampleSha256','sampleOriginEN','spacingEN','neighbors')}|{'detail':{'file':name,'sha256':sha(detail),'bytes':len(detail),'blocks':parts},'coarse':{'offset':offset,'bytes':len(c),'sha256':sha(c),'nativeIndices':t['coarse']['nativeIndices']}})
  coarse.append(c);offset+=len(c)
 allc=b''.join(coarse);p=out/'overview.bin';p.write_bytes(allc);req(digest(p)==sha(allc) and len(allc)==m['bytesOverview'],'overview output checksum')
 with p.open('rb') as f:
  for t in results:
   c=t['coarse'];f.seek(c['offset']);req(sha(f.read(c['bytes']))==c['sha256'],'overview slice checksum')
 detail_bytes=sum(t['detail']['bytes'] for t in results);req(detail_bytes==m['bytesDetail'],'detail size')
 summary=dict(version='V9.25-D',tiles=len(results),nativeSamples=m['nativeSamples'],detailFiles=len(results),overviewFiles=1,payloadFiles=len(results)+1,previousPayloadFiles=m['detailBlocks']+m['tiles'],detailBytes=detail_bytes,overviewBytes=len(allc),maxDetailFileBytes=max(t['detail']['bytes'] for t in results),heightResampled=False,geometryChanged=False,browserTested=False,releaseAllowed=False)
 (out/'manifest.json').write_text(json.dumps(summary|{'sourceManifestSha256':digest(root/'manifest.json'),'boundarySha256':m['boundarySha256'],'overview':{'file':'overview.bin','sha256':sha(allc),'bytes':len(allc)},'tileRecords':results},separators=(',',':'))+'\n')
 (out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('output',type=Path);a=p.parse_args();build(a.input,a.output)
