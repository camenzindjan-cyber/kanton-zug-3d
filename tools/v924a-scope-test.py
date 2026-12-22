import importlib.util,tempfile,unittest,zipfile
from pathlib import Path
from osgeo import ogr,gdal,osr
s=importlib.util.spec_from_file_location('scope',Path(__file__).with_name('v924a-scope.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
gdal.UseExceptions();ogr.UseExceptions()
class Tests(unittest.TestCase):
 def setUp(self):self.p=m.rect(1000,1000,2000,2000)
 def test_inside(self):self.assertEqual(m.classify(self.p,(1100,1200,1100,1200,0,1)),'inside_bbox')
 def test_outside(self):self.assertEqual(m.classify(self.p,(2100,2200,1100,1200,0,1)),'outside_bbox')
 def test_touch(self):self.assertEqual(m.classify(self.p,(2000,2100,1100,1200,0,1)),'boundary_review')
 def test_cross(self):self.assertEqual(m.classify(self.p,(1900,2100,1100,1200,0,1)),'boundary_review')
 def test_degenerate(self):self.assertEqual(m.classify(self.p,(1100,1100,1100,1200,0,1)),'boundary_review')
 def test_hole(self):
  p=self.p.Difference(m.rect(1300,1300,1700,1700));self.assertEqual(m.classify(p,(1400,1500,1400,1500,0,1)),'outside_bbox')
 def test_support_and_no_selection(self):
  rows=m.tile_plan(self.p,{'tiles':[{'key':'1-1','candidates':[{'year':2026}]}]});self.assertEqual(len(rows),9);self.assertEqual(sum(x['scope']=='canton' for x in rows),1);self.assertEqual(sum(x['has2026'] for x in rows),1);self.assertTrue(all(x['selected'] is None for x in rows))
 def test_approved_boundary_asset(self):
  href=f'https://data.geo.admin.ch/{m.B}/{m.ITEM}/{m.ITEM}_2056_5728.gdb.zip';self.assertEqual(m.boundary_asset({'id':m.ITEM,'assets':{'a':{'href':href}}}),href)
  with self.assertRaises(ValueError):m.boundary_asset({'id':'swissboundaries3d_2027-01','assets':{'a':{'href':href}}})
 def test_boundary_identity(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'boundary.gpkg';ds=ogr.GetDriverByName('GPKG').CreateDataSource(str(p));l=ds.CreateLayer('tlm_kantonsgebiet',m.srs(2056),ogr.wkbPolygon)
   l.CreateField(ogr.FieldDefn('name',ogr.OFTString));l.CreateField(ogr.FieldDefn('kantonsnummer',ogr.OFTInteger))
   for name,num,x in [('Zug',9,2681000),('Other',8,2683000)]:
    f=ogr.Feature(l.GetLayerDefn());f.SetField('name',name);f.SetField('kantonsnummer',num);f.SetGeometry(m.rect(x,1223000,x+1000,1224000));l.CreateFeature(f);f=None
   l=None;ds=None
   q,r,layer=m.boundary(p);self.assertEqual(q.GetArea(),1000000);self.assertEqual(len(r),1)
 def test_windows_archive(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'b.zip'
   with zipfile.ZipFile(p,'w') as z:z.writestr('boundary.gdb'+chr(92)+'x','test')
   self.assertEqual((m.unpack_boundary(p,Path(t)/'out')/'x').read_text(),'test')
 def test_archive_traversal(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'b.zip'
   with zipfile.ZipFile(p,'w') as z:z.writestr('..'+chr(92)+'x','test')
   with self.assertRaises(ValueError):m.unpack_boundary(p,Path(t)/'out')
 def test_archive_duplicate_normalized(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'b.zip'
   with zipfile.ZipFile(p,'w') as z:z.writestr('boundary.gdb/x','a');z.writestr('boundary.gdb'+chr(92)+'x','b')
   with self.assertRaises(ValueError):m.unpack_boundary(p,Path(t)/'out')
 def test_compound_crs(self):
  vert=osr.SpatialReference();vert.ImportFromEPSG(5728);c=osr.SpatialReference();c.SetCompoundCS('LV95 LN02',m.srs(2056),vert);self.assertTrue(m.horizontal_lv95(c).IsSame(m.srs(2056)))
 def test_wrong_horizontal_crs(self):
  with self.assertRaises(ValueError):m.horizontal_lv95(m.srs(4326))
if __name__=='__main__':unittest.main(verbosity=2)
