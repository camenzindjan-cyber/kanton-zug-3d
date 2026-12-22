import importlib.util,tempfile,unittest,zipfile
from pathlib import Path
s=importlib.util.spec_from_file_location('gate',Path(__file__).with_name('v925-itch-gate.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class Tests(unittest.TestCase):
 def make(self,entries):
  t=tempfile.TemporaryDirectory();self.addCleanup(t.cleanup);p=Path(t.name)/'a.zip'
  with zipfile.ZipFile(p,'w') as z:
   for n,b in entries:z.writestr(n,b)
  return p
 def test_good(self):self.assertTrue(m.inspect(self.make([('index.html','<html>'),('data/a.bin','x')]))['staticGatePassed'])
 def test_nested(self):self.assertFalse(m.inspect(self.make([('folder/index.html','x')]))['staticGatePassed'])
 def test_case(self):self.assertFalse(m.inspect(self.make([('Index.html','x')]))['staticGatePassed'])
 def test_unsafe(self):self.assertFalse(m.inspect(self.make([('index.html','x'),('../x','a')]))['staticGatePassed'])
 def test_collision(self):self.assertFalse(m.inspect(self.make([('index.html','x'),('A','a'),('a','a')]))['staticGatePassed'])
 def test_limits(self):
  p=self.make([('index.html','x'),('x','abcd')]);self.assertFalse(m.inspect(p,(1,5,5,240))['staticGatePassed']);self.assertFalse(m.inspect(p,(2,4,5,240))['staticGatePassed']);self.assertFalse(m.inspect(p,(2,5,3,240))['staticGatePassed'])
if __name__=='__main__':unittest.main(verbosity=2)
