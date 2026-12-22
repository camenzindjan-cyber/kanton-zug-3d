import copy,importlib.util,unittest
from pathlib import Path
s=importlib.util.spec_from_file_location('extra',Path(__file__).with_name('v924c-buildings.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class Tests(unittest.TestCase):
 def fixture(self):
  s={'boundarySha256':m.BOUNDARY_SHA,'boundaryApprovedForScopeOnly':True,'geometryChanged':False,'releaseAllowed':False,'newBuildingCandidates':sorted(m.EXPECTED)};c=[]
  for k in sorted(m.EXPECTED):
   item='swissbuildings3d_3_0_2025_'+k;p=m.a.BUILD
   c.append({'tile':k,'state':'intersects_50m_scope','alreadyAcquired':False,'asset':{'collection':p,'item':item,'href':f'https://data.geo.admin.ch/{p}/{item}/{item}_2056_5728.gdb.zip'}})
  return s,c
 def test_exact(self):
  s,c=self.fixture();self.assertEqual(set(m.plan(s,c)),m.EXPECTED)
 def test_wrong_source(self):
  s,c=self.fixture();c[0]['asset']['href']='https://example.invalid/file.zip'
  with self.assertRaises(ValueError):m.plan(s,c)
 def test_missing(self):
  s,c=self.fixture();c.pop()
  with self.assertRaises(ValueError):m.plan(s,c)
 def test_wrong_boundary(self):
  s,c=self.fixture();s['boundarySha256']='a'*64
  with self.assertRaises(ValueError):m.plan(s,c)
if __name__=='__main__':unittest.main(verbosity=2)
