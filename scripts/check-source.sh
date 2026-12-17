#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
node --check "$ROOT/app/src/main/assets/app.js"
python3 - <<'PY' "$ROOT"
import importlib.util, pathlib, tempfile, os, sys
root = pathlib.Path(sys.argv[1])
runner = root / 'app/src/main/python/syntax_runner.py'
spec = importlib.util.spec_from_file_location('syntax_runner', runner)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
with tempfile.TemporaryDirectory() as directory:
    pathlib.Path(directory, '.env').write_text('PORT=4312\nLABEL="SynTax test"\n', encoding='utf-8')
    output = module.run_source('import os\nprint(os.getenv("PORT"))\nprint(os.getenv("LABEL"))\n', str(pathlib.Path(directory, 'main.py')), directory)
    assert output == '4312\nSynTax test\n', repr(output)
    assert 'PORT' not in os.environ
    error = module.run_source('raise RuntimeError("smoke-test")', str(pathlib.Path(directory, 'bad.py')), directory)
    assert 'RuntimeError: smoke-test' in error
print('Python runner: PASS')
PY
python3 - <<'PY' "$ROOT"
import pathlib, xml.etree.ElementTree as ET, sys
root = pathlib.Path(sys.argv[1])
ET.parse(root / 'app/src/main/AndroidManifest.xml')
print('AndroidManifest XML: PASS')
PY
bash -n "$ROOT/gradlew"
echo 'Source checks: PASS'
