import importlib.util,tempfile,unittest
from pathlib import Path
import numpy as np
from osgeo import gdal,osr
s=importlib.util.spec_from_file_location('terrain',Path(__file__).with_name('v924b-terrain.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m);gdal.UseExceptions()
class Tests(unittest.TestCase):
 def raster(self,grid=None,gt=(2681000,2,0,1224000,0,-2),epsg=2056):
  t=tempfile.TemporaryDirectory();self.addCleanup(t.cleanup);p=Path(t.name)/'a.tif';ds=gdal.GetDriverByName('GTiff').Create(str(p),500,500,1,gdal.GDT_Float32);sr=osr.SpatialReference();sr.ImportFromEPSG(epsg);ds.SetSpatialRef(sr);ds.SetGeoTransform(gt);b=ds.GetRasterBand(1);b.SetNoDataValue(-9999);b.WriteArray(np.full((500,500),440,dtype=np.float32) if grid is None else grid);b=None;ds=None;return p
 def test_native(self):
  a,r=m.raster(self.raster(),'2681-1223');self.assertEqual(r['samples'],250000);self.assertEqual(a[0,0],440)
 def test_bad_grid(self):
  with self.assertRaises(ValueError):m.raster(self.raster(gt=(2681000,2,0,1224001,0,-2)),'2681-1223')
 def test_nodata(self):
  a=np.full((500,500),440,dtype=np.float32);a[0,0]=-9999
  with self.assertRaises(ValueError):m.raster(self.raster(a),'2681-1223')
 def test_crs(self):
  with self.assertRaises(ValueError):m.raster(self.raster(epsg=4326),'2681-1223')
 def test_pilot_hashes(self):
  a=np.arange(2500*2500,dtype='<f4').reshape(2500,2500);tiles={}
  for y in range(10):
   for x in range(10):
    b=a[y*250:(y+1)*250,x*250:(x+1)*250].tobytes();tiles[str(y*10+x)+'.bin']={'sha256':m.sha(b),'bytes':len(b)}
  axis=list(range(0,2500,10))+[2499];b=a[np.ix_(axis,axis)].tobytes();manifest={'tiles':tiles,'coarse':{'sha256':m.sha(b),'bytes':len(b)}}
  r=m.check_pilot(a,manifest);self.assertEqual(r['matchingRuntimeBlocks'],100);self.assertTrue(r['coarseMatch'])
  a[1,1]+=1;self.assertEqual(m.check_pilot(a,manifest)['matchingRuntimeBlocks'],99)
if __name__=='__main__':unittest.main(verbosity=2)
