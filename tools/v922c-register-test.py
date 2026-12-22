"""Regression tests for V9.22-C review-only policy; no runtime writes."""
import copy, importlib.util, json, sys, unittest
from pathlib import Path
P=Path(__file__).with_name('v922c-repair-register.py')
spec=importlib.util.spec_from_file_location('register',P);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
directory=Path(sys.argv.pop(1))
reg=m.read(directory/'registry.json');rev=(directory/'registry-revision.txt').read_text().strip()
class GateTests(unittest.TestCase):
 def req(self,action='review'):
  c=reg['candidates'][0]
  return {'registryRevision':rev,'proposals':[{'key':c['key'],'identity':copy.deepcopy(c['identity']),'action':action}]}
 def gate(self,r,registry=reg,digest=rev):return m.gate(registry,digest,r)
 def reject(self,r,registry=reg,digest=rev):
  v=self.gate(r,registry,digest);self.assertFalse(v['accepted']);self.assertEqual(v['geometryWrites'],0);self.assertEqual(v['decisions'],[])
 def test_01_trusted_integrity(self):
  keys=m.check_registry(reg,rev);self.assertEqual(len(keys),43);self.assertEqual(m.revision(reg),rev)
 def test_02_all_review(self):
  r={'registryRevision':rev,'proposals':[{'key':c['key'],'identity':c['identity'],'action':'review'} for c in reg['candidates']]}
  v=self.gate(r);self.assertTrue(v['accepted']);self.assertEqual(v['geometryWrites'],0);self.assertEqual(len(v['decisions']),43)
 def test_03_preserve(self):self.assertTrue(self.gate(self.req('preserve'))['accepted'])
 def test_04_clarify(self):self.assertTrue(self.gate(self.req('request_source_clarification'))['accepted'])
 def test_05_geometry_actions_blocked(self):
  for action in ['geometry_change','translate','lower','raise','scale','snap_to_ground','fill_opening','delete','replace_mesh','force','']:
   with self.subTest(action=action):self.reject(self.req(action))
 def test_06_unknown_fid(self):
  r=self.req();r['proposals'][0]['identity']['fid']='999999';self.reject(r)
 def test_07_wrong_wkb(self):
  r=self.req();r['proposals'][0]['identity']['sourceWkbSha256']='0'*64;self.reject(r)
 def test_08_wrong_terrain(self):
  r=self.req();r['proposals'][0]['identity']['terrainSourceSha256']='0'*64;self.reject(r)
 def test_09_wrong_archive(self):
  r=self.req();r['proposals'][0]['identity']['sourceArchiveSha256']='0'*64;self.reject(r)
 def test_10_wrong_crs(self):
  r=self.req();r['proposals'][0]['identity']['crs']='EPSG:4326';self.reject(r)
 def test_11_stale_revision(self):
  r=self.req();r['registryRevision']='0'*64;self.reject(r)
 def test_12_forged_approval(self):
  r=self.req('geometry_change');r['proposals'][0]['approved']=True;self.reject(r)
 def test_13_wrong_key(self):
  r=self.req();r['proposals'][0]['key']='0'*64;self.reject(r)
 def test_14_duplicate(self):
  r=self.req();r['proposals']*=2;self.reject(r)
 def test_15_batch_atomic(self):
  r=self.req();c=reg['candidates'][1];r['proposals'].append({'key':c['key'],'identity':c['identity'],'action':'geometry_change'});self.reject(r)
 def test_16_tampered_registry(self):
  k=copy.deepcopy(reg);k['candidates'][0]['status']='APPROVED';self.reject(self.req(),k)
 def test_17_no_self_authorization(self):
  k=copy.deepcopy(reg);k['candidates'][0]['geometryChangeAllowed']=True;d=m.revision(k);r=self.req();r['registryRevision']=d;self.reject(r,k,d)
 def test_18_malformed(self):
  for r in [None,[],{}, {'registryRevision':rev,'proposals':[]},{'registryRevision':rev,'proposals':[None]},{'registryRevision':rev,'proposals':[{'key':[],'identity':{},'action':'review'}]}]:
   with self.subTest(r=r):self.reject(r)
 def test_19_missing_evidence(self):
  r=self.req();del r['proposals'][0]['identity']['sourceWkbSha256'];self.reject(r)
 def test_20_bad_expected_digest(self):self.reject(self.req(),digest='bad')
 def test_21_no_input_mutation(self):
  r=self.req();before=copy.deepcopy(r);regbefore=copy.deepcopy(reg);self.gate(r);self.assertEqual(before,r);self.assertEqual(regbefore,reg)
 def test_22_expected_counts(self):
  self.assertEqual(sum(c['evidence']['positive'] for c in reg['candidates']),1290)
  self.assertEqual(sum(c['evidence']['stable'] for c in reg['candidates']),1154)
  self.assertEqual(sum(c['geometryChangeAllowed'] for c in reg['candidates']),0)
  self.assertEqual(reg['fixedTechnicalFinding']['afterOverviewOnlySamples'],0)
 def test_23_all_geometry_blocked(self):
  for c in reg['candidates']:
   rr={'registryRevision':rev,'proposals':[{'key':c['key'],'identity':c['identity'],'action':'geometry_change'}]}
   self.reject(rr)
if __name__=='__main__':unittest.main(verbosity=2)
