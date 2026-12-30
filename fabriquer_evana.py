# SPDX-License-Identifier: AGPL-3.0-or-later
# JeAlgo — Copyright (C) 2026 Sasori
# Logiciel libre : redistribuable et modifiable selon la GNU Affero General
# Public License version 3, ou (à votre choix) toute version ultérieure. Voir LICENSE.

import json, pathlib, sys
racine = pathlib.Path(sys.argv[1])
out = {}
for f in racine.rglob('*'):
    if f.suffix in ('.py', '.json') and '__pycache__' not in f.parts:
        out[f.relative_to(racine).as_posix()] = f.read_text(encoding='utf-8')
pathlib.Path(sys.argv[2]).write_text(json.dumps(out, ensure_ascii=False), encoding='utf-8')
print(len(out), 'fichiers')
