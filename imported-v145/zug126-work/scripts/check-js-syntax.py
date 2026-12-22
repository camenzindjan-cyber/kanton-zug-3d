from pathlib import Path
import subprocess
files = sorted(Path('new-engine').rglob('*.js'))
for file in files:
    subprocess.run(['node', '--check', str(file)], check=True)
print(f'JavaScript syntax OK: {len(files)} files')
