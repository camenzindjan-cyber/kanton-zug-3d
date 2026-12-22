"""Read-only V9.23-A coverage gate. The current reference may only be inspected.
No full-canton release or import is authorized until verified originals are acquired.
Expected inventory digest must come from trusted Git revision, not request.
"""
import argparse,hashlib,json,re,sys
from pathlib import Path
def digest(raw):return hashlib.sha256(raw).hexdigest()
def require(c,msg):
 if not c:raise ValueError(msg)
def evaluate(raw,expected,action):
 try:
  require(isinstance(expected,str) and re.fullmatch('[0-9a-f]{64}',expected) and digest(raw)==expected,'Untrusted/changed inventory')
  d=json.loads(raw);require(d['version']=='V9.23-A','Unexpected version')
  r,p,c,v,g=[d[k] for k in ('reference','pilot','coverageSampling','referenceVsPilot','releaseGate')]
  require(r['crs']=='EPSG:2056' and r['buildingQuantizationCm']==10.0,'Unexpected source')
  require(r['blocks']==len(r['referenceDecodedBlocks'])==26 and sum(x['buildings'] for x in r['referenceDecodedBlocks'])==r['buildings']==24649,'Incomplete block inventory')
  require(sum(x['triangles'] for x in r['referenceDecodedBlocks'])==r['triangles']==1748569,'Triangle totals mismatch')
  require(p['originalWkbVerified']==p['buildingCount']==3459 and p['runtimeFilesVerified']==122,'Invalid pilot verification')
  require(c['boundarySampleCount']==c['referenceTerrainCoveredSamples']+c['referenceTerrainMissingSamples']==23691,'Invalid sample totals')
  require(c['referenceTerrainMissingSamples']==689 and c['pilotTerrainCoveredSamples']==2500,'Wrong coverage result')
  require(v['referenceFidsAvailable'] is False and v['noIdMappingApproved'] is True,'Source identity cannot be established')
  require(v['bboxAlignedWithin0_1m']==3459 and v['alignedBottomRaisedOver0_1m']==3290,'Reference height evidence mismatch')
  require(g['wholeCantonApproved'] is False and g['referenceAsOriginalApproved'] is False and g['geometryChanges']==0 and bool(g['blockers']),'Invalid release status')
  require(action in ('inspect_reference','plan_original_acquisition'),'Import/release/geometry modification forbidden in V9.23-A')
  return {'accepted':True,'action':action,'geometryWrites':0,'wholeCantonRelease':False,'blockers':g['blockers']}
 except (ValueError,TypeError,KeyError,AttributeError) as e:
  return {'accepted':False,'geometryWrites':0,'wholeCantonRelease':False,'reason':str(e)}
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('inventory',type=Path);p.add_argument('expected');p.add_argument('action');a=p.parse_args()
 r=evaluate(a.inventory.read_bytes(),a.expected,a.action);print(json.dumps(r,indent=2));sys.exit(0 if r['accepted'] else 2)
