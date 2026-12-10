import json, pathlib, sys
racine = pathlib.Path(sys.argv[1])
out = {}
for f in racine.rglob('*'):
    if f.suffix in ('.py', '.json') and '__pycache__' not in f.parts:
        out[f.relative_to(racine).as_posix()] = f.read_text(encoding='utf-8')
pathlib.Path(sys.argv[2]).write_text(json.dumps(out, ensure_ascii=False), encoding='utf-8')
print(len(out), 'fichiers')
