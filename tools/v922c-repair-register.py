"""V9.22-C read-only repair register and fail-closed proposal gate.
No method writes to the runtime or source. The policy permits review metadata only.
All geometry operations are explicitly blocked in this revision.
"""
import argparse, csv, gzip, hashlib, json, re, sys, zipfile
from pathlib import Path
VERSION='V9.22-C'
RULESET='v922c-review-only-v1'
HASH=re.compile(r'^[0-9a-f]{64}$')
def require(condition,message):
    if not condition:raise ValueError(message)
def sha(data):return hashlib.sha256(data).hexdigest()
def filehash(p):return sha(Path(p).read_bytes())
def read(p):return json.loads(Path(p).read_text())
def canonical(data):return json.dumps(data,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
def revision(data):return sha(canonical(data))
def source_identity(source, index):
    require(filehash(source)==index['sourceSha256'],'source archive mismatch')
    ids={}
    with zipfile.ZipFile(source) as z,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz')) as stream:
        metadata=json.loads(z.read('report.json'))
        require(metadata['crs']==index['crs'] and metadata['layer']=='Building_solid','source layer or CRS mismatch')
        for line in stream:
            r=json.loads(line);fid=str(r['fid'])
            require(fid not in ids and fid in index['buildings'],'duplicate/unknown original FID '+fid)
            h=sha(bytes.fromhex(r['wkb_hex']))
            require(h==index['buildings'][fid]['sourceWkbSha256'],'original WKB mismatch '+fid)
            ids[fid]=h
    require(set(ids)==set(index['buildings']) and len(ids)==3459,'incomplete source')
    return metadata,ids
def build(root,source,audit,review,manifest,previous,current):
    root=Path(root); index=read(root/'render/render-index.json'); terrain=read(root/'terrain/manifest.json'); known=read(manifest)
    require(len(known)==122,'wrong trusted runtime manifest')
    for path,h in known.items():
        require(HASH.fullmatch(h) is not None and filehash(root/path)==h,'runtime hash mismatch '+path)
    require(filehash(root/'render/positions.bin')==index['positionsSha256'],'render position hash mismatch')
    metadata,ids=source_identity(source,index)
    old=read(previous); cur=read(current)
    require(old['version']=='V9.21-B' and cur['version']=='V9.21-C','wrong LOD comparison versions')
    for v in (old,cur):
        require(v['sourceArchiveSha256']==index['sourceSha256'] and v['terrainSourceSha256']==terrain['sourceSha256'],'LOD source mismatch')
    require(old['lowerEnvelope']['overviewOnlyAboveSamples']==10 and cur['lowerEnvelope']['overviewOnlyAboveSamples']==0,'LOD evidence mismatch')
    A=read(audit); B=read(review);rows=A['selected'];cases={str(x['fid']):x for x in B}
    require(len(rows)==len(cases)==len(B)==43 and len({r['fid'] for r in rows})==43,'incomplete candidate set')
    require(set(cases)=={r['fid'] for r in rows},'review/source FID mismatch')
    require(A['summary']['sourcePositiveWitnesses']==1290 and A['summary']['sourceStableWitnesses']==1154,'wrong audit base')
    src=index['sourceSha256'];ts=terrain['sourceSha256']; register=[]
    for r in sorted(rows,key=lambda r:int(r['fid'])):
        fid=r['fid']; c=cases[fid]
        require(ids[fid]==r['sourceWkbSha256'],'candidate original WKB mismatch '+fid)
        require(r['classification']==c['classification'] and r['exactPositive']==c['positive'] and r['stable']==c['stable'] and r['sourceNativeMin']==c['sourceMin'] and r['sourceNativeMax']==c['sourceMax'],'review result mismatch '+fid)
        require(c['repairAuthorized'] is False and c['resolution']=='NO_GEOMETRY_CHANGE_SOURCE_INTENT_UNVERIFIED','unauthorized review state '+fid)
        require(r['topology']['components']==1 and not any(r['topology'][k] for k in ['boundary','nonmanifold','winding']),'unexpected original shell topology '+fid)
        require(c['strictCrossings']==r['sourceStrictCrossings'],'crossing mismatch '+fid)
        if c['classification']=='SOURCE_FULLY_ABOVE':
            require(c['sourceMin']>0 and c['strictCrossings']==0,'above proof mismatch')
            cause='ORIGINAL_HULL_ABOVE_NATIVE_TERRAIN';state='SOURCE_CLARIFICATION_REQUIRED';priority='P1'
        elif c['classification']=='SOURCE_FULLY_BELOW':
            require(c['sourceMax']<0 and c['strictCrossings']==0,'below proof mismatch')
            cause='ORIGINAL_HULL_BELOW_NATIVE_TERRAIN';state='SOURCE_CLARIFICATION_REQUIRED';priority='P1'
        elif c['classification']=='SOURCE_PERSISTENT_LOCAL_GAP':
            require(c['stable']>0 and c['strictCrossings']>0,'local proof mismatch')
            cause='LOCAL_FREE_SPACE_IN_SOURCE_TERRAIN_RELATION';state='PRESERVE_UNTIL_PROVEN_ERROR';priority='P2'
        elif c['classification']=='SOURCE_EDGE_OR_NARROW_GAP':
            f=c['fineEdge'];require(c['stable']==0 and c['strictCrossings']>0 and f['sampleCount']==961 and 0<=f['positive']<=f['covered']<=961,'fine edge mismatch')
            cause=('NO_ADDITIONAL_AREA_SAMPLE' if f['positive']==0 else 'ISOLATED_FINE_RASTER_HITS' if f['positive']<20 else 'LOCAL_NEAR_THRESHOLD_GAP')
            state='MONITOR_NO_REPAIR_EVIDENCE';priority='P3'
        else:raise ValueError('unknown classification '+fid)
        require(c['priority']==priority,'priority mismatch '+fid)
        identity={'fid':fid,'sourceArchiveSha256':src,'sourceWkbSha256':ids[fid],'terrainSourceSha256':ts,'crs':index['crs']}
        register.append({'key':revision(identity),'identity':identity,'priority':priority,'cause':cause,'status':state,'classification':c['classification'],
                         'evidence':{'nativeMin':c['sourceMin'],'nativeMax':c['sourceMax'],'strictCrossings':c['strictCrossings'],'positive':c['positive'],'stable':c['stable'],'fineEdge':c['fineEdge'],'visualObservation':c['visualObservation'],'imageSha256':c['imageSha256']},
                         'geometryChangeAllowed':False,'reason':'No verified mismatch requiring alteration; source intent unverified. No geometry change authorization.'})
    require(sum(r['evidence']['positive'] for r in register)==1290 and sum(r['evidence']['stable'] for r in register)==1154,'witness total mismatch')
    return {'version':VERSION,'policy':RULESET,'source':{'archiveSha256':src,'datasetSha256':metadata['source_sha256'],'terrainSourceSha256':ts,'layer':metadata['layer'],'crs':index['crs'],'sourceWkbVerified':len(ids),'runtimeManifestSha256':filehash(manifest),'runtimeFilesVerified':len(known),'positionsSha256':index['positionsSha256']},
            'evidenceHashes':{'undersideAudit':filehash(audit),'visualReview':filehash(review),'oldLOD':filehash(previous),'currentLOD':filehash(current)},
            'fixedTechnicalFinding':{'cause':'Coarse overview terrain triangulation generated false gaps relative to native terrain','beforeVersion':'V9.21-B','beforeOverviewOnlySamples':10,'afterVersion':'V9.21-C','afterOverviewOnlySamples':0},
            'candidates':register}
def check_registry(reg,expected):
    require(HASH.fullmatch(expected) is not None and revision(reg)==expected,'untrusted or altered registry')
    require(reg['version']==VERSION and reg['policy']==RULESET,'unknown revision/policy')
    candidates=reg['candidates'];require(len(candidates)==43,'wrong registry size')
    keys={}
    for r in candidates:
        i=r['identity']; require(revision(i)==r['key'] and r['key'] not in keys,'candidate identity mismatch / duplicate')
        require(i['sourceArchiveSha256']==reg['source']['archiveSha256'] and i['terrainSourceSha256']==reg['source']['terrainSourceSha256'],'candidate source identity mismatch')
        require(r['geometryChangeAllowed'] is False,'policy cannot authorize geometry')
        keys[r['key']]=r
    return keys
def gate(reg,expected,request):
    try:
        keys=check_registry(reg,expected)
        require(isinstance(request,dict) and set(request)=={'registryRevision','proposals'},'malformed request')
        require(request['registryRevision']==expected,'stale registry revision')
        proposals=request['proposals'];require(isinstance(proposals,list) and 0<len(proposals)<=43,'invalid proposal count')
        seen=set(); decisions=[]
        for proposal in proposals:
            require(isinstance(proposal,dict) and set(proposal)=={'key','identity','action'},'invalid proposal fields')
            key=proposal['key'];require(isinstance(key,str) and key in keys and key not in seen,'unknown/duplicate candidate')
            seen.add(key)
            require(proposal['identity']==keys[key]['identity'],'stale/altered source identity')
            action=proposal['action']
            require(action in ('review','preserve','request_source_clarification'),'geometry action or unknown action forbidden')
            decisions.append({'key':key,'action':action,'decision':'ALLOW_REVIEW_ONLY'})
        return {'accepted':True,'geometryWrites':0,'decisions':decisions}
    except (ValueError,KeyError,TypeError,AttributeError) as err:
        return {'accepted':False,'geometryWrites':0,'reason':str(err),'decisions':[]}
def main():
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='command',required=True)
    b=sub.add_parser('build')
    for name in ('runtime','source','audit','review','manifest','previous','current','output'):b.add_argument(name,type=Path)
    g=sub.add_parser('gate');g.add_argument('registry',type=Path);g.add_argument('expected_revision');g.add_argument('request',type=Path)
    a=p.parse_args()
    if a.command=='build':
        reg=build(a.runtime,a.source,a.audit,a.review,a.manifest,a.previous,a.current)
        a.output.mkdir(parents=True,exist_ok=True);(a.output/'registry.json').write_text(json.dumps(reg,indent=2,ensure_ascii=False)+'\n')
        rev=revision(reg);(a.output/'registry-revision.txt').write_text(rev+'\n');check_registry(reg,rev)
        print('PASS',rev,len(reg['candidates']))
    else:
        response=gate(read(a.registry),a.expected_revision,read(a.request));print(json.dumps(response,indent=2));sys.exit(0 if response['accepted'] else 2)
if __name__=='__main__':main()
