import copy,gzip,hashlib,importlib.util,json,tempfile,unittest,zipfile
from pathlib import Path
from osgeo import gdal,ogr,osr
def module(name,file):
 s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file));m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
m=module('validator','v923c-validate.py');a=module('acquisition','v923b-acquire.py')
gdal.UseExceptions();ogr.UseExceptions()
class Tests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.p=Path(self.tmp.name)
  self.db=self.p/'x.gpkg';self.gz=self.p/'x.gz'
  sr=osr.SpatialReference();sr.ImportFromEPSG(2056)
  ds=ogr.GetDriverByName('GPKG').CreateDataSource(str(self.db));layer=ds.CreateLayer('Building_solid',sr,ogr.wkbMultiPolygon25D)
  f=ogr.Feature(layer.GetLayerDefn());f.SetGeometry(ogr.CreateGeometryFromWkt('MULTIPOLYGON Z (((2681000 1223000 440,2681001 1223000 440,2681001 1223001 441,2681000 1223000 440)))'));layer.CreateFeature(f);f=None;layer=None;ds=None
  self.r=a.extract(self.db,self.gz,'1131-23','a'*64)
 def compare(self):return m.compare_layer(self.db,self.gz,'1131-23','a'*64,self.r)
 def mutate(self,fn):
  with gzip.open(self.gz,'rt') as f: rows=[json.loads(x) for x in f]
  fn(rows);raw=''.join(json.dumps(x)+'\n' for x in rows).encode()
  with gzip.open(self.gz,'wb') as f:f.write(raw)
  self.r['uncompressedJsonlSha256']=hashlib.sha256(raw).hexdigest()
 def test_match(self):self.assertEqual(self.compare()[0]['count'],1)
 def test_wrong_wkb_even_with_new_hash(self):
  def f(rows):
   w=bytes(ogr.CreateGeometryFromWkt('MULTIPOLYGON Z (((2681000 1223000 441,2681001 1223000 441,2681001 1223001 442,2681000 1223000 441)))').ExportToIsoWkb())
   rows[0]['wkb_hex']=w.hex();rows[0]['wkbSha256']=hashlib.sha256(w).hexdigest()
  self.mutate(f)
  with self.assertRaisesRegex(ValueError,'raw source vs WKB'):self.compare()
 def test_missing_fid(self):
  self.mutate(lambda rows:rows.clear())
  with self.assertRaisesRegex(ValueError,'missing source FID'):self.compare()
 def test_duplicate_fid(self):
  self.mutate(lambda rows:rows.append(copy.deepcopy(rows[0])))
  with self.assertRaises(ValueError):self.compare()
 def test_wrong_provenance(self):
  self.mutate(lambda rows:rows[0].update(sourceArchiveSha256='b'*64))
  with self.assertRaises(ValueError):self.compare()
 def test_wrong_totals(self):
  self.r['expected']=2
  with self.assertRaises(ValueError):self.compare()
 def test_bad_zip(self):
  p=self.p/'bad.zip'
  with zipfile.ZipFile(p,'w') as z:z.writestr('../x','x')
  with self.assertRaises(ValueError):m.unpack(p,self.p/'ext')
 def terrain(self):
  k='swissalti3d_2026_2681-1223';d={'id':k,'properties':{},'assets':{'tif':{'href':f'https://data.geo.admin.ch/{m.TERRAIN}/{k}/{k}_2_2056_5728.tif'}}}
  bounds=[[2681001,1223001],[2682001,1223999]]
  return a.terrain_candidates([d],bounds),{'reference':{'boundaryBoundsEN':bounds}}
 def test_terrain_gap(self):
  t,i=self.terrain();r=m.terrain_validate(t,i);self.assertEqual(r['with2026'],1);self.assertEqual(r['missing2026'][0]['key'],'2682-1223');self.assertFalse(r['selectionMade'])
 def test_terrain_selection_rejected(self):
  t,i=self.terrain();t['tiles'][0]['selected']='fake'
  with self.assertRaises(ValueError):m.terrain_validate(t,i)
 def test_terrain_missing_row(self):
  t,i=self.terrain();t['tiles'].pop()
  with self.assertRaises(ValueError):m.terrain_validate(t,i)
 def test_false_year_flag(self):
  t,i=self.terrain();t['tiles'][0]['has2026']=False
  with self.assertRaises(ValueError):m.terrain_validate(t,i)
if __name__=='__main__':unittest.main(verbosity=2)
