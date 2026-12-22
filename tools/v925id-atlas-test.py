import importlib.util,unittest,tempfile,json
from pathlib import Path
import numpy as np
s=importlib.util.spec_from_file_location('atlas',Path(__file__).with_name('v925id-atlas.py'));a=importlib.util.module_from_spec(s);s.loader.exec_module(a)
class Test(unittest.TestCase):
 def fixture(self):
  pts=np.array([[[0,2,0],[2,2,2]],[[0,0,0],[2,0,2]]],dtype=float)
  t=np.array([[[[pts[0,0],pts[1,0],pts[0,1]],[pts[0,1],pts[1,0],pts[1,1]]]]])
  s=np.array([[[.2,.2,2.2],[1.8,.2,3.8],[.2,1.8,2.2]]])
  return pts,t,s
 def test_exact_separation(self):
  pts,t,s=self.fixture();lo,hi,w,checked,err,hits=a.check_gap(s,t)
  self.assertAlmostEqual(lo,2);self.assertAlmostEqual(hi,2);self.assertEqual(checked,1);self.assertLess(err,1e-8);self.assertGreater(hits,0)
 def test_json_numeric_summary(self):
  _,t,s=self.fixture();lo,hi,w,n,err,hits=a.check_gap(s,t);values={"above25cm":sum(int(x>.25) for x in [lo]),"min":lo,"max":hi,"error":err,"hits":hits,"witness":w.tolist()};self.assertEqual(json.loads(json.dumps(values))["above25cm"],1)
 def test_vertical_wall(self):
  _,t,_=self.fixture();s=np.array([[[1,1,2],[1,1,4],[1,1.5,3]]]);lo,hi,*_=a.check_gap(s,t);self.assertAlmostEqual(lo,1);self.assertAlmostEqual(hi,3)
 def test_no_overlap(self):
  _,t,s=self.fixture();self.assertIsNone(a.clip_clearance(s[0]+[10,10,0],t[0,0,0]))
 def test_render_sections(self):
  pts,t,s=self.fixture();lo,_,w,*_=a.check_gap(s,t)
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'test.png';gaps=a.draw(s,t,pts,w,lo,w[2]-lo,np.zeros(3),{'tile':'test','fid':1,'topologyClass':'flat_source_surface'},p);self.assertTrue(p.exists());self.assertTrue(all(abs(x-2)<1e-8 for x in gaps))
 def test_lattice_diagonal(self):
  class T:
   def sample(self,e,n):return e+n
  pts,t=a.NativeTerrain.grid(T(),[1,3,1,3,0,8],np.zeros(3),margin=0)
  self.assertEqual(pts.tolist(),[[[1,3,4],[3,3,6]],[[1,1,2],[3,1,4]]])
  self.assertEqual(t[0,0,0].tolist(),[[1,3,4],[1,1,2],[3,3,6]])
if __name__=='__main__':unittest.main(verbosity=2)
