// SPDX-License-Identifier: AGPL-3.0-or-later
// JeAlgo — Copyright (C) 2026 Sasori
// Logiciel libre : redistribuable et modifiable selon la GNU Affero General
// Public License version 3, ou (à votre choix) toute version ultérieure. Voir LICENSE.

const BASE = new URL('../', import.meta.url).href;
let py = null, chargement = null;
const ANSI = /\x1b\[[0-9;]*m/g;

export async function preparer() {
  if (py) return py;
  if (!chargement) chargement = (async () => {
    const t0 = performance.now();
    const dt = () => ((performance.now() - t0) / 1000).toFixed(1) + 's';
    console.log('[EVANA] import pyodide.mjs…');
    const { loadPyodide } = await import(BASE + 'pyodide/pyodide.mjs');
    console.log('[EVANA] loadPyodide…', dt());
    const p = await loadPyodide({ indexURL: BASE + 'pyodide/' });
    console.log('[EVANA] Python prêt', dt());
    const pack = await (await fetch(BASE + 'evana/evana.json')).json();
    for (const [chemin, contenu] of Object.entries(pack)) {
      const dossier = ('/evana/' + chemin.split('/').slice(0, -1).join('/')).replace(/\/$/, '');
      p.FS.mkdirTree(dossier);
      p.FS.writeFile('/evana/' + chemin, contenu);
    }
    console.log('[EVANA] fichiers copiés', dt());
    py = p;
    return p;
  })().catch(e => { chargement = null; throw e; });
  return chargement;
}

// Appelé en arrière-plan à l'ouverture du site : charge Python avant le 1er ▶
export const prechauffer = () => preparer().catch(() => {});

export async function executer(code) {
  let p;
  try {
    p = await preparer();
  } catch (e) {
    console.error('[EVANA] échec du chargement', e);
    return '❌ Impossible de charger Python :\n' + (e && e.message ? e.message : String(e));
  }
  const sortie = [];
  p.setStdout({ batched: s => sortie.push(s) });
  p.setStderr({ batched: s => sortie.push(s) });
  p.setStdin({
    stdin: () => {
      const q = sortie.length ? sortie[sortie.length - 1].replace(ANSI, '') : 'Saisie :';
      const r = prompt(q);
      return r === null ? null : r;
    }
  });
  p.FS.writeFile('/evana/prog.algo', code);
  try {
    await p.runPythonAsync(`
import sys, os, runpy
os.chdir('/evana')
if '/evana' not in sys.path: sys.path.insert(0, '/evana')
sys.argv = ['evana', 'prog.algo']
try:
    runpy.run_path('/evana/main.py', run_name='__main__')
except SystemExit:
    pass
`);
  } catch (e) {
    sortie.push('Erreur interne : ' + String(e.message).trim().split('\n').pop());
  }
  let t = sortie.join('\n').replace(ANSI, '');
  t = t.replace(/^\s*=== prog\.algo ===\s*/, '');
  return t.trim() || '(aucune sortie)';
}

// ── Python pur (fichiers .py) : même Pyodide qu'EVANA, espace de noms isolé ──
export async function executerPython(code) {
  let p;
  try {
    p = await preparer();
  } catch (e) {
    return '❌ Impossible de charger Python :\n' + (e && e.message ? e.message : String(e));
  }
  const sortie = [];
  p.setStdout({ batched: s => sortie.push(s) });
  p.setStderr({ batched: s => sortie.push(s) });
  p.setStdin({
    stdin: () => {
      const q = sortie.length ? sortie[sortie.length - 1].replace(ANSI, '') : 'Saisie :';
      const r = prompt(q);
      return r === null ? null : r;
    }
  });
  p.globals.set('_code_utilisateur', code);
  try {
    await p.runPythonAsync(`
import sys, traceback
_g = {'__name__': '__main__'}
try:
    exec(compile(_code_utilisateur, 'prog.py', 'exec'), _g)
except SystemExit:
    pass
except BaseException as e:
    print(''.join(traceback.format_exception(type(e), e, e.__traceback__.tb_next if e.__traceback__ else None)), file=sys.stderr, end='')
`);
  } catch (e) {
    sortie.push('Erreur interne : ' + String(e.message).trim().split('\n').pop());
  }
  return sortie.join('\n').replace(ANSI, '').trim() || '(aucune sortie)';
}
