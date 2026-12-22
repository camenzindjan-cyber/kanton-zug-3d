import unittest,importlib.util
from pathlib import Path
from osgeo import ogr
import numpy as np
s=importlib.util.spec_from_file_location('audit',Path(__file__).with_name('v925ic-source-audit.py'));a=importlib.util.module_from_spec(s);s.loader.exec_module(a)
class Tests(unittest.TestCase):
 def topo(self,wkt):return a.topology(ogr.CreateGeometryFromWkt(wkt))
 def test_flat(self):
  r,v,e=self.topo('TIN Z (((0 0 3,1 0 3,1 1 3,0 0 3)))');self.assertEqual(r['topologyClass'],'flat_source_surface');self.assertEqual(r['openEdges'],3);self.assertEqual(r['upwardProjectedAreaM2'],.5)
 def test_connected_open(self):
  r,_,_=self.topo('TIN Z (((0 0 0,1 0 0,1 1 1,0 0 0)),((0 0 0,1 1 1,0 1 0,0 0 0)))');self.assertEqual(r['edgeComponents'],1);self.assertEqual(r['openEdges'],4);self.assertEqual(r['sameDirectionEdges'],0);self.assertEqual(r['topologyClass'],'open_or_nonmanifold_source')
 def test_closed_tetrahedron(self):
  r,_,_=self.topo('TIN Z (((0 0 0,0 1 0,1 0 0,0 0 0)),((0 0 0,1 0 0,0 0 1,0 0 0)),((0 0 0,0 0 1,0 1 0,0 0 0)),((1 0 0,0 1 0,0 0 1,1 0 0)))');self.assertEqual(r['topologyClass'],'edge_closed_consistent_orientation');self.assertEqual(r['openEdges'],0);self.assertEqual(r['sameDirectionEdges'],0)
 def test_edge_and_direction(self):
  r,v,e=self.topo('TIN Z (((0 0 0,1 0 0,0 1 0,0 0 0)),((0 0 0,1 0 0,0 0 1,0 0 0)))');self.assertEqual(r['sameDirectionEdges'],1);_,v2,e2=self.topo('TIN Z (((1 0 0,0 0 0,0 -1 0,1 0 0)))');self.assertEqual(len(v&v2),2);self.assertEqual(len(e&e2),1)
 def test_triangle_orientation(self):
  p=np.array([[0,0,0],[1,0,0],[0,1,0]],dtype='f4');self.assertEqual(a.triangles_signature(p,np.array([0,1,2])),a.triangles_signature(p,np.array([1,2,0])));self.assertNotEqual(a.triangles_signature(p,np.array([0,1,2])),a.triangles_signature(p,np.array([0,2,1])))
 def test_neighbour_bbox(self):
  self.assertTrue(a.near([0,1,0,1,0,1],[1.5,2,0,1,0,1]));self.assertFalse(a.near([0,1,0,1,0,1],[1.501,2,0,1,0,1]))
if __name__=='__main__':unittest.main(verbosity=2)
