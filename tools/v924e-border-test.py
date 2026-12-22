import importlib.util,unittest
from pathlib import Path
from osgeo import ogr,gdal
s=importlib.util.spec_from_file_location('border',Path(__file__).with_name('v924e-border.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m);gdal.UseExceptions();ogr.UseExceptions()
class Tests(unittest.TestCase):
 def setUp(self):self.p=m.sc.rect(0,0,10,10)
 def test_inside(self):self.assertEqual(m.relation(ogr.CreateGeometryFromWkt('TIN Z (((1 1 0,2 1 0,2 2 1,1 1 0)))'),self.p)['status'],'all_projected_faces_inside')
 def test_cross(self):self.assertEqual(m.relation(ogr.CreateGeometryFromWkt('TIN Z (((9 1 0,11 1 0,11 2 1,9 1 0)))'),self.p)['status'],'boundary_contact_or_crossing_review')
 def test_outside(self):self.assertEqual(m.relation(ogr.CreateGeometryFromWkt('TIN Z (((11 1 0,12 1 0,12 2 1,11 1 0)))'),self.p)['status'],'all_projected_faces_outside')
 def test_vertical(self):self.assertEqual(m.relation(ogr.CreateGeometryFromWkt('TIN Z (((1 1 0,1 1 1,1 2 1,1 1 0)))'),self.p)['status'],'all_projected_faces_inside')
 def test_point_projection(self):
  g=ogr.CreateGeometryFromWkt('TIN Z (((1 1 0,1 1 1,1 1 2,1 1 0)))')
  self.assertEqual(m.relation(g,self.p)['status'],'all_projected_faces_inside')
 def test_lv95_vertical(self):
  p=m.sc.rect(2681000,1223000,2681010,1223010)
  g=ogr.CreateGeometryFromWkt('TIN Z (((2681001.123456 1223001.123456 440,2681001.123456 1223001.123456 445,2681002.123456 1223002.123456 445,2681001.123456 1223001.123456 440)))')
  self.assertEqual(m.relation(g,p)['status'],'all_projected_faces_inside')
 def test_invalid_polygon_hull_conservative(self):
  g=ogr.CreateGeometryFromWkt('MULTIPOLYGON Z (((9 1 0,11 3 0,11 1 0,9 3 0,9 1 0)))')
  r=m.relation(g,self.p);self.assertEqual(r['status'],'projection_uncertain_review');self.assertEqual(r['conservativeHullParts'],1)
 def test_invalid_polygon_hull_inside(self):
  g=ogr.CreateGeometryFromWkt('MULTIPOLYGON Z (((1 1 0,3 3 0,3 1 0,1 3 0,1 1 0)))')
  r=m.relation(g,self.p);self.assertEqual(r['status'],'all_projected_faces_inside');self.assertEqual(r['conservativeHullParts'],1)
if __name__=='__main__':unittest.main(verbosity=2)
