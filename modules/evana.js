const BASE = new URL('../', import.meta.url).href;
let py = null, chargement = null;

async function preparer() {
  if (py) return py;
  if (!chargement) chargement = (async () => {
    const { loadPyodide } = await import(BASE + 'pyodide/pyodide.mjs');
    const p = await loadPyodide({ indexURL: BASE + 'pyodide/' });
    const pack = await (await fetch(BASE + 'evana/evana.json')).json();
    for (const [chemin, contenu] of Object.entries(pack)) {
      const dossier = ('/evana/' + chemin.split('/').slice(0, -1).join('/')).replace(/\/$/, '');
      p.FS.mkdirTree(dossier);
      p.FS.writeFile('/evana/' + chemin, contenu);
    }
    py = p;
    return p;
  })();
  return chargement;
}

const ANSI = /\x1b\[[0-9;]*m/g;

export async function executer(code) {
  const p = await preparer();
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
