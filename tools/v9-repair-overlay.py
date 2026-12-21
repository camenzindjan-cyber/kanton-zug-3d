"""V9 opt-in repair overlay; never writes or modifies source geometry."""
import hashlib,json,struct
from pathlib import Path
CANDIDATE_SHA='0deb565cec2524b5849d43399f8f7fb5ab622ca148c303bdbd52dd47c6e4ba52'
def mesh_hash(faces):
    return hashlib.sha256(b''.join(struct.pack('<ddd',*p) for t in faces for p in t)).hexdigest()
class Overlay:
    def __init__(self,path):
        raw=Path(path).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=CANDIDATE_SHA:raise ValueError('Unverified candidate package')
        rows=json.loads(raw)['candidates']
        self._meshes={r['fid']:tuple(tuple(tuple(p) for p in t) for t in r['triangles']) for r in rows}
        if len(rows)!=5 or len(self._meshes)!=5:raise ValueError('Unexpected candidate count')
        for r in rows:
            if mesh_hash(self._meshes[r['fid']])!=r['sha256_float64_le']:raise ValueError('Mesh hash mismatch')
        self._enabled=set()
    def enable(self,fid):
        if fid not in self._meshes:raise ValueError('Candidate not available')
        self._enabled.add(fid)
    def disable(self,fid):self._enabled.discard(fid)
    def reset(self):self._enabled.clear()
    def resolve(self,fid,original):
        return self._meshes[fid] if fid in self._enabled else original
