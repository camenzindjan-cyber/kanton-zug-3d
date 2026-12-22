import importlib.util,unittest
from pathlib import Path
import numpy as np
s=importlib.util.spec_from_file_location('terrainstage',Path(__file__).with_name('v925b-terrain-stage.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class Tests(unittest.TestCase):
 def test_split(self):
  a=np.arange(250000,dtype='<f4').reshape(500,500);b,c,ix=m.split(a);self.assertEqual(len(b),4);self.assertEqual(len(b[0]),250000);self.assertEqual(np.frombuffer(b[3],dtype='<f4')[0],a[250,250]);self.assertEqual(np.frombuffer(c,dtype='<f4')[-1],a[499,499]);self.assertEqual(ix[-1],499)
 def test_nan(self):
  a=np.zeros((500,500),dtype='<f4');a[0,0]=np.nan
  with self.assertRaises(ValueError):m.split(a)
 def test_neighbors(self):
  keys={'2681-1223','2682-1223','2681-1224'};n=m.neighbors('2681-1223',keys);self.assertEqual(n['east'],'2682-1223');self.assertEqual(n['north'],'2681-1224');self.assertIsNone(n['ne'])
 def test_dtype(self):
  with self.assertRaises(ValueError):m.split(np.zeros((500,500),dtype='<f8'))
if __name__=='__main__':unittest.main(verbosity=2)
