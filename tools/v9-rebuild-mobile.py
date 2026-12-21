"""Rebuild the exact V9.7.1 extracted ZIP, without modifying original geometry."""
import gzip, hashlib, io, json, sys, zipfile
from pathlib import Path

repo = Path(__file__).resolve().parents[1]
artifact, output = map(Path, sys.argv[1:])
assert hashlib.sha256(artifact.read_bytes()).hexdigest() == '8731f3cc718712f2332c1fbb1e27d82893cda46235a2f2a557229f4bd9f17d5e'
inventory = json.loads((repo/'docs/v9-mobile-files.json').read_text())
assert not output.exists(), 'Output directory must be new'
with zipfile.ZipFile(artifact) as outer, zipfile.ZipFile(io.BytesIO(outer.read('zug3d-v9-itch-test.zip'))) as base:
    assert base.testzip() is None
    for name, digest in inventory.items():
        relative = Path(name)
        assert not relative.is_absolute() and '..' not in relative.parts
        override = repo/'mobile'/relative
        if override.is_file():
            data = override.read_bytes()
        elif name.startswith('terrain/') and name.endswith('.bin'):
            data = gzip.decompress(base.read(name+'.gz'))
        else:
            data = base.read(name)
        assert hashlib.sha256(data).hexdigest() == digest, name
        target = output/relative
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(data)
assert set(p.relative_to(output).as_posix() for p in output.rglob('*') if p.is_file()) == set(inventory)
print(f'{len(inventory)} extracted files match the reference ZIP byte for byte')
