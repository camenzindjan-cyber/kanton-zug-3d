import tempfile,unittest,importlib.util,json,zipfile,gzip,hashlib
from pathlib import Path
from osgeo import gdal,ogr,osr
s=importlib.util.spec_from_file_location('acq',Path(__file__).with_name('v923b-acquire.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
gdal.UseExceptions();ogr.UseExceptions()
def item(tile='1131-23',year=2025):
 k=f'swissbuildings3d_3_0_{year}_{tile}'
 return {'id':k,'properties':{'datetime':f'{year}-01-01T00:00:00Z'},'assets':{'gdb':{'href':f'https://data.geo.admin.ch/{m.BUILD}/{k}/{k}_2056_5728.gdb.zip'}}}
class Test(unittest.TestCase):
 def test_exact_building(self):self.assertEqual(m.building_asset(item(),'1131-23')['item'],'swissbuildings3d_3_0_2025_1131-23')
 def test_reject_newer(self):
  with self.assertRaises(ValueError):m.building_asset(item(year=2026),'1131-23')
 def test_reject_wrong_tile(self):
  with self.assertRaises(ValueError):m.building_asset(item(),'1131-24')
 def test_reject_host(self):
  d=item();d['assets']['gdb']['href']=d['assets']['gdb']['href'].replace('data.geo.admin.ch','example.invalid')
  with self.assertRaises(ValueError):m.building_asset(d,'1131-23')
 def test_reject_missing(self):
  d=item();d['assets']={}
  with self.assertRaises(ValueError):m.building_asset(d,'1131-23')
 def test_zip_traversal(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=Path(tmp)/'bad.zip'
   with zipfile.ZipFile(p,'w') as z:z.writestr('../bad','bad')
   with self.assertRaises(ValueError):m.unpack(p,Path(tmp)/'ext')
 def test_zip_duplicate(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=Path(tmp)/'bad.zip'
   with zipfile.ZipFile(p,'w') as z:z.writestr('fake.gdb/a','a');z.writestr('fake.gdb/a','b')
   with self.assertRaises(ValueError):m.unpack(p,Path(tmp)/'ext')
 def test_terrain_candidates_no_selection(self):
  k='swissalti3d_2026_2681-1223';d={'id':k,'properties':{},'assets':{'tif':{'href':f'https://data.geo.admin.ch/{m.TERRAIN}/{k}/{k}_2_2056_5728.tif'}}}
  t=m.terrain_candidates([d],[[2681001,1223001],[2682001,1223999]])
  self.assertEqual(t['tileCount'],2);self.assertEqual(t['with2026'],1);self.assertEqual(t['withoutCandidate'],1);self.assertTrue(all(x['selected'] is None for x in t['tiles']))
 def test_lossless_roundtrip(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=Path(tmp)/'x.gpkg';dst=Path(tmp)/'out.gz';sr=osr.SpatialReference();sr.ImportFromEPSG(2056)
   ds=ogr.GetDriverByName('GPKG').CreateDataSource(str(p));l=ds.CreateLayer('Building_solid',sr,ogr.wkbMultiPolygon25D)
   feature=ogr.Feature(l.GetLayerDefn());g=ogr.CreateGeometryFromWkt('MULTIPOLYGON Z (((2681000 1223000 440,2681001 1223000 440,2681001 1223001 441,2681000 1223000 440)))');expected=bytes(g.ExportToIsoWkb());feature.SetGeometry(g);self.assertEqual(l.CreateFeature(feature),0);feature=None;l=None;ds=None
   r=m.extract(p,dst,'1131-23','a'*64);self.assertEqual(r['extracted'],1)
   with gzip.open(dst,'rt') as f: row=json.loads(f.readline())
   self.assertEqual(bytes.fromhex(row['wkb_hex']),expected);self.assertEqual(row['wkbSha256'],hashlib.sha256(expected).hexdigest());self.assertEqual(row['tile'],'1131-23')
 def test_bad_2d(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=Path(tmp)/'x.gpkg';sr=osr.SpatialReference();sr.ImportFromEPSG(2056);ds=ogr.GetDriverByName('GPKG').CreateDataSource(str(p));l=ds.CreateLayer('Building_solid',sr,ogr.wkbMultiPolygon)
   f=ogr.Feature(l.GetLayerDefn());f.SetGeometry(ogr.CreateGeometryFromWkt('MULTIPOLYGON (((0 0,1 0,1 1,0 0)))'));l.CreateFeature(f);f=None;l=None;ds=None
   with self.assertRaises(ValueError):m.extract(p,Path(tmp)/'out.gz','1131-23','a'*64)
if __name__=='__main__':unittest.main(verbosity=2)
