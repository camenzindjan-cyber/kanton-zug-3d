import gzip,importlib.util,tempfile,unittest
from pathlib import Path
s=importlib.util.spec_from_file_location('stage',Path(__file__).with_name('v925a-stage.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class Tests(unittest.TestCase):
 def test_cell_boundary(self):self.assertEqual(set(m.bbox_cells((1000,1000,1000,1000,1,2))),{'0-0','0-1','1-0','1-1'})
 def test_multiple_cells(self):
  b=(999,1001,100,200,1,2);self.assertEqual(set(m.bbox_cells(b)),{'0-0','1-0'});self.assertIn(m.home(b),m.bbox_cells(b))
 def test_nonfinite(self):
  with self.assertRaises(ValueError):m.bbox_cells((0,float('nan'),0,1,0,1))
 def test_scope(self):
  self.assertEqual(m.status({'bboxClassification':'boundary_review','borderStatus':'all_projected_faces_inside'}),'inside')
  self.assertEqual(m.status({'bboxClassification':'boundary_review','borderStatus':'boundary_contact_or_crossing_review'}),'crossing_included')
  self.assertEqual(m.status({'bboxClassification':'outside_bbox','borderStatus':''}),'outside')
 def test_deterministic_gzip(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'a.gz';q=Path(t)/'b.gz';m.gzwrite(p,[b'abc\n']);m.gzwrite(q,[b'abc\n']);self.assertEqual(m.digest(p),m.digest(q));self.assertEqual(gzip.decompress(p.read_bytes()),b'abc\n')
if __name__=='__main__':unittest.main(verbosity=2)
