import gzip,importlib.util,json,unittest,zipfile
from pathlib import Path
from osgeo import ogr,gdal
s=importlib.util.spec_from_file_location('render',Path(__file__).with_name('v925c-render.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
gdal.UseExceptions();ogr.UseExceptions()
class Tests(unittest.TestCase):
 def setUp(self):self.c=m.CDT();self.addCleanup(self.c.close)
 def render(self,wkt,origin=(0,0,0)):return m.render(ogr.CreateGeometryFromWkt(wkt),origin,self.c)
 def test_index_exact(self):
  p,i,r=self.render('TIN Z (((0 0 0,1 0 0,1 1 0,0 0 0)),((0 0 0,1 1 0,0 1 0,0 0 0)))');self.assertEqual((r['vertices'],r['triangles']),(4,2));self.assertEqual(i.tolist(),[0,1,2,0,2,3])
 def test_hole(self):
  p,i,r=self.render('MULTIPOLYGON Z (((1 1 0,5 1 0,5 5 0,1 5 0,1 1 0),(2 2 0,2 3 0,3 3 0,3 2 0,2 2 0)))');self.assertEqual(r['triangles'],8);self.assertEqual(r['vertices'],8)
 def test_vertical(self):
  p,i,r=self.render('MULTIPOLYGON Z (((1 1 1,1 5 1,1 5 5,1 1 5,1 1 1)))');self.assertEqual(r['triangles'],2)
 def test_nonplanar(self):
  with self.assertRaisesRegex(ValueError,'nonplanar'):self.render('MULTIPOLYGON Z (((0 0 0,1 0 0,1 1 1,0 1 0,0 0 0)))')
 def test_float_precision(self):
  p,i,r=self.render('TIN Z (((2681000.123456 1223000.123456 440.123456,2681001 1223000 440,2681000 1223001 440,2681000.123456 1223000.123456 440.123456)))',(2681500,1223500,500));self.assertLess(r['maxRoundtripErrorM'],m.TOL)
 def test_collapsed(self):
  with self.assertRaisesRegex(ValueError,'degenerate'):self.render('TIN Z (((500 500 0,500.00000001 500 0,500 501 0,500 500 0)))')
 def test_preserve_source_degenerate(self):
  p,i,r=self.render('TIN Z (((1 1 0,1 1 0,1 2 0,1 1 0)))');self.assertEqual(r['sourceDegenerateTriangles'],1)
 def test_polygon_source_triangle(self):
  p,i,r=self.render("MULTIPOLYGON Z (((1 1 0,1 1 0,1 2 0,1 1 0)),((1 1 1,1 1 2,1 1 3,1 1 1)))");self.assertEqual(r["sourceDegenerateTriangles"],2);self.assertEqual(r["triangles"],2)
 def test_zero_area_bowtie(self):
  with self.assertRaisesRegex(ValueError,"zero-area"):self.render("MULTIPOLYGON Z (((0 0 0,1 1 0,0 1 0,1 0 0,0 0 0)))")
 def test_concave(self):
  p,i,r=self.render('MULTIPOLYGON Z (((0 0 0,4 0 0,4 4 0,2 2 0,0 4 0,0 0 0)))');self.assertEqual(r['triangles'],3)
if __name__=='__main__':unittest.main(verbosity=2)
