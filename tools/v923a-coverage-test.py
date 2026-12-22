import copy,importlib.util,json,sys,unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('gate',Path(__file__).with_name('v923a-coverage-gate.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
p=Path(sys.argv.pop(1));raw=(p/'inventory.json').read_bytes();sha=(p/'inventory-sha256.txt').read_text().strip();data=json.loads(raw)
class Test(unittest.TestCase):
 def reject(self,action,r=raw,h=sha):
  v=m.evaluate(r,h,action);self.assertFalse(v['accepted']);self.assertFalse(v['wholeCantonRelease']);self.assertEqual(v['geometryWrites'],0)
 def test_reference_review(self):self.assertTrue(m.evaluate(raw,sha,'inspect_reference')['accepted'])
 def test_acquisition(self):self.assertTrue(m.evaluate(raw,sha,'plan_original_acquisition')['accepted'])
 def test_import_blocked(self):
  for op in ['import_reference','import_original','replace_geometry','release','whole_canton_release','unknown','']:
   with self.subTest(op=op):self.reject(op)
 def test_hash_mismatch(self):self.reject('inspect_reference',h='0'*64)
 def test_tampered(self):self.reject('inspect_reference',r=raw+b' ')
 def tamper(self,key,field,value):
  d=copy.deepcopy(data);d[key][field]=value;b=json.dumps(d).encode();self.reject('inspect_reference',b,m.digest(b))
 def test_geometry_flag(self):self.tamper('releaseGate','geometryChanges',1)
 def test_forged_approval(self):self.tamper('releaseGate','wholeCantonApproved',True)
 def test_fake_reference_approval(self):self.tamper('releaseGate','referenceAsOriginalApproved',True)
 def test_missing_block(self):self.tamper('reference','referenceDecodedBlocks',data['reference']['referenceDecodedBlocks'][:-1])
 def test_fake_quantization(self):self.tamper('reference','buildingQuantizationCm',0)
 def test_false_coverage(self):self.tamper('coverageSampling','referenceTerrainMissingSamples',0)
 def test_fake_identity(self):self.tamper('referenceVsPilot','referenceFidsAvailable',True)
 def test_pilot_unverified(self):self.tamper('pilot','originalWkbVerified',0)
 def test_wrong_height_result(self):self.tamper('referenceVsPilot','alignedBottomRaisedOver0_1m',0)
 def test_malformed(self):self.reject('inspect_reference',b'not json',m.digest(b'not json'))
if __name__=='__main__':unittest.main(verbosity=2)
