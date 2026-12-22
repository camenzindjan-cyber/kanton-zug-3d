import importlib.util,tempfile,unittest
from pathlib import Path
import numpy as np
s=importlib.util.spec_from_file_location('pack',Path(__file__).with_name('v925d-terrain-pack.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class Tests(unittest.TestCase):
 def setUp(self):
  tmp=tempfile.TemporaryDirectory();self.addCleanup(tmp.cleanup);self.root=Path(tmp.name)
  self.native=np.arange(250000,dtype='<f4').reshape(500,500)/32;self.native[0,0]=-0.
  self.t={'key':'2681-1223','nativeSampleSha256':m.sha(self.native.tobytes()),'blocks':[]}
  for i,(x,y) in enumerate([(0,0),(250,0),(0,250),(250,250)]):
   self.t['blocks'].append(self.write(str(i),self.native[y:y+250,x:x+250].tobytes())|{'xOffset':x,'yOffset':y})
  axis=list(range(0,500,10))+[499];self.t['coarse']=self.write('coarse',self.native[np.ix_(axis,axis)].tobytes())|{'nativeIndices':axis}
 def write(self,name,b):
  (self.root/name).write_bytes(b);return dict(file=name,bytes=len(b),sha256=m.sha(b))
 def test_exact(self):
  d,c,p=m.tile_pack(self.root,self.t);self.assertEqual(len(d),1000000);self.assertEqual(len(c),10404)
  for b,r in zip(self.t['blocks'],p):self.assertEqual(d[r['offset']:r['offset']+r['bytes']],(self.root/b['file']).read_bytes())
 def test_corrupt(self):
  (self.root/'0').write_bytes(bytes(250000))
  with self.assertRaisesRegex(ValueError,'hash/size'):m.tile_pack(self.root,self.t)
 def test_wrong_placement(self):
  self.t['blocks'].reverse()
  with self.assertRaisesRegex(ValueError,'placement'):m.tile_pack(self.root,self.t)
 def test_wrong_native(self):
  self.t['nativeSampleSha256']='x'
  with self.assertRaisesRegex(ValueError,'native sample'):m.tile_pack(self.root,self.t)
 def test_wrong_overview(self):
  self.t['coarse'].update(self.write('coarse',bytes(10404)))
  with self.assertRaisesRegex(ValueError,'overview mismatch'):m.tile_pack(self.root,self.t)
if __name__=='__main__':unittest.main(verbosity=2)
