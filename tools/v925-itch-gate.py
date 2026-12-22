"""Static fail-closed itch.io HTML5 ZIP structure/budget validation, no publishing."""
import argparse,hashlib,json,re,stat,zipfile
from pathlib import Path,PurePosixPath
# itch.io HTML5 documentation; conservative decimal MB limits.
MAX_FILES=1000;MAX_TOTAL=500_000_000;MAX_FILE=200_000_000;MAX_PATH=240
def inspect(path,limits=(MAX_FILES,MAX_TOTAL,MAX_FILE,MAX_PATH)):
 files,total,each,plen=limits;errors=[];seen=set();casefold=set();count=0;size=0;largest=0;root_index=False
 try:
  with zipfile.ZipFile(path) as z:
   for i in z.infolist():
    n=i.filename;q=PurePosixPath(n)
    if q.is_absolute() or '..' in q.parts or '\\' in n or not q.parts or re.match(r'^[A-Za-z]:',n) or any(ord(c)<32 for c in n):errors.append('unsafe path: '+n)
    if n!=str(q)+('/' if i.is_dir() else ''):errors.append('noncanonical path: '+n)
    if n in seen or n.casefold() in casefold:errors.append('duplicate or case-colliding path: '+n)
    seen.add(n);casefold.add(n.casefold())
    if stat.S_ISLNK(i.external_attr>>16):errors.append('symlink: '+n)
    if len(n)>plen:errors.append('path length: '+n)
    if i.is_dir():continue
    count+=1;size+=i.file_size;largest=max(largest,i.file_size)
    if i.file_size>each:errors.append('single-file budget: '+n)
    if n=='index.html':root_index=i.file_size>0
   if count>files:errors.append('file count budget')
   if size>total:errors.append('uncompressed total budget')
   if not root_index:errors.append('missing or empty root index.html')
   if not errors:
    bad=z.testzip()
    if bad:errors.append('CRC failure: '+bad)
 except (OSError,zipfile.BadZipFile,RuntimeError) as e:errors.append('invalid ZIP: '+str(e))
 return {'file':path.name,'staticGatePassed':not errors,'rootIndex':root_index,'files':count,'extractedBytes':size,'largestFileBytes':largest,'limits':{'files':files,'extractedBytes':total,'singleFileBytes':each,'pathCharacters':plen},'errors':errors,'browserTested':False,'published':False,'releaseDecision':'separate gate required'}
def main():
 p=argparse.ArgumentParser();p.add_argument('zip',type=Path);p.add_argument('--out',type=Path);a=p.parse_args();r=inspect(a.zip)
 with a.zip.open('rb') as f:r['sha256']=hashlib.file_digest(f,'sha256').hexdigest()
 s=json.dumps(r,indent=2)+'\n';print(s)
 if a.out:a.out.write_text(s)
 return int(not r['staticGatePassed'])
if __name__=='__main__':raise SystemExit(main())
