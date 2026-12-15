#!/usr/bin/env python3
"""Static checks for the isolated Cesium Zug preview."""
from pathlib import Path
import re
import subprocess
import tempfile

html_path = Path("cesium-zug/index.html")
source = html_path.read_text(encoding="utf-8")
scripts = re.findall(r"<script(?:\\s[^>]*)?>(.*?)</script>", source, flags=re.DOTALL | re.IGNORECASE)
inline_scripts = [part for part in scripts if part.strip()]
if not inline_scripts:
    raise SystemExit("FAIL: no inline application script found")

for index, script in enumerate(inline_scripts, start=1):
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as handle:
        handle.write(script)
        temp_path = Path(handle.name)
    try:
        result = subprocess.run(["node", "--check", str(temp_path)], text=True, capture_output=True)
        if result.returncode:
            raise SystemExit(f"FAIL: inline script {index} syntax error:\\n{result.stderr}")
    finally:
        temp_path.unlink(missing_ok=True)

required = [
    "Cesium.Cesium3DTileset.fromIonAssetId",
    "GOOGLE_PHOTOREALISTIC_ASSET_ID = 2275207",
    "role=\"status\"",
    "async function startWorld()",
    "catch (error)",
    "Cesium.Ion.defaultAccessToken = token",
]
for item in required:
    if item not in source:
        raise SystemExit(f"FAIL: required implementation marker missing: {item}")

if re.search(r"(?:eyJ[A-Za-z0-9_-]{20,}\\.|CESIUM_ION_TOKEN\\s*[:=]\\s*['\"][^'\"]+)", source):
    raise SystemExit("FAIL: possible hard-coded Cesium token detected")

print(f"PASS: {len(inline_scripts)} inline script(s) parse with Node.js")
print("PASS: Cesium 3D Tiles, status reporting, error handling and runtime token input markers found")
print("PASS: no hard-coded token pattern detected")
