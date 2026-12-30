// SPDX-License-Identifier: AGPL-3.0-or-later
// JeAlgo — Copyright (C) 2026 Sasori
// Logiciel libre : redistribuable et modifiable selon la GNU Affero General
// Public License version 3, ou (à votre choix) toute version ultérieure. Voir LICENSE.

// ── Exécution du C : PicoC (interpréteur C en WebAssembly, licence MIT) ──
const BASE_C = new URL('../', import.meta.url).href;
let chargementC = null;

function chargerPicoc() {
  if (window.picocjs) return Promise.resolve();
  if (!chargementC) chargementC = new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = BASE_C + 'lib/picoc.umd.js';
    s.onload = ok;
    s.onerror = () => { chargementC = null; ko(new Error('lib/picoc.umd.js introuvable')); };
    document.head.appendChild(s);
  });
  return chargementC;
}

// PicoC n'affiche une ligne qu'à son « \n » : on ajoute un \n final autour de main()
function completerC(code) {
  const r = /\bmain\s*\(\s*(void)?\s*\)/.exec(code);
  if (!r) return code;
  return code.slice(0, r.index) + '__jealgo_main()' + code.slice(r.index + r[0].length) +
         '\nint main() { __jealgo_main(); printf("\\n"); return 0; }\n';
}

async function executerC(code) {
  try { await chargerPicoc(); }
  catch (e) { return '❌ Impossible de charger l\'interpréteur C :\n' + e.message; }
  const sortie = [];
  window.picocjs.runC(completerC(code), ligne => sortie.push(ligne));
  // le programme tourne d'un seul bloc : dès qu'une sortie arrive, tout est arrivé
  const debut = Date.now();
  while (!sortie.length && Date.now() - debut < 4000) await new Promise(r => setTimeout(r, 50));
  return sortie.join('\n').trim() || '(aucune sortie)';
}

const MODULE_C = {
  nom:        'C',
  extensions: ['.c', '.h'],
  couleur:    '#555555',
  icone:      '©',
  compilateur: {
    prechauffer: () => chargerPicoc().catch(() => {}),
    executer:    executerC
  },
  // PicoC signale les erreurs ainsi : « file.c:2:22 comma expected »
  ligneErreur(sortie) {
    const m = String(sortie).match(/file\.c:(\d+):/);
    return m ? parseInt(m[1], 10) : null;
  },

  mots_cles: [
    'auto','break','case','char','const','continue','default',
    'do','double','else','enum','extern','float','for','goto',
    'if','inline','int','long','register','restrict','return',
    'short','signed','sizeof','static','struct','switch','typedef',
    'union','unsigned','void','volatile','while',
    'NULL','true','false','bool',
    'printf','scanf','malloc','free','calloc','realloc',
    'strlen','strcpy','strcat','strcmp','strncpy',
    'fopen','fclose','fread','fwrite','fprintf','fscanf',
    'memcpy','memset','memmove',
    'exit','abort','atoi','atof','rand','srand',
    '#include','#define','#ifdef','#ifndef','#endif','#pragma',
  ],

  templates: {
    'main':    { texte: 'int main() {\n    \n    return 0;\n}',    offset: 14 },
    'if':      { texte: 'if () {\n    \n}',                        offset: 6  },
    'else':    { texte: 'else {\n    \n}',                         offset: 5  },
    'for':     { texte: 'for (int i = 0; i < ; i++) {\n    \n}',  offset: 14 },
    'while':   { texte: 'while () {\n    \n}',                     offset: 9  },
    'struct':  { texte: 'struct  {\n    \n};',                     offset: 5  },
    'printf':  { texte: 'printf("")',                              offset: 2  },
    'scanf':   { texte: 'scanf("", &)',                            offset: 3  },
    'include': { texte: '#include <stdio.h>',                      offset: 0  },
    'malloc':  { texte: 'malloc(sizeof())',                        offset: 1  },
    'func':    { texte: 'void  () {\n    \n}',                     offset: 9  },
  },

  symboles: [
    { label:'()',  val:'(',      paire:true  },
    { label:'""',  val:'"',     paire:true  },
    { label:'{}',  val:'{',     paire:true  },
    { label:'[]',  val:'[',     paire:true  },
    { label:'->',  val:'->',    paire:false },
    { label:'==',  val:'==',    paire:false },
    { label:'!=',  val:'!=',    paire:false },
    { label:'<=',  val:'<=',    paire:false },
    { label:'>=',  val:'>=',    paire:false },
    { label:'&&',  val:' && ',  paire:false },
    { label:'||',  val:' || ',  paire:false },
    { label:'!',   val:'!',     paire:false },
    { label:'++',  val:'++',    paire:false },
    { label:'--',  val:'--',    paire:false },
    { label:'+=',  val:'+= ',   paire:false },
    { label:'-=',  val:'-= ',   paire:false },
    { label:'*',   val:'*',     paire:false },
    { label:'&',   val:'&',     paire:false },
    { label:';',   val:';',     paire:false },
    { label:',',   val:',',     paire:false },
    { label:'TAB', val:'\t',    paire:false },
    { label:'//',  val:'// ',   paire:false },
    { label:'/*',  val:'/*  */',paire:false },
  ],

  paires: { '(':')', '"':'"', '{':'}', '[':']' },

  regles_couleur: [
    { re: '(#(?:include|define|ifdef|ifndef|endif|pragma|if|else|error|warning)[^\\n]*)', cls:'c-kw1'     },
    { re: '(\\/\\/[^\\n]*)',                                                               cls:'c-comment' },
    { re: '(\\/\\*[\\s\\S]*?\\*\\/)',                                                      cls:'c-comment' },
    { re: '("[^"\\\\]*(?:\\\\.[^"\\\\]*)*")',                                              cls:'c-string'  },
    { re: "('[^'\\\\]*(?:\\\\.[^'\\\\]*)*')",                                              cls:'c-string'  },
    { re: '\\b(auto|break|case|char|const|continue|default|do|double|else|enum|extern|float|for|goto|if|inline|int|long|register|restrict|return|short|signed|sizeof|static|struct|switch|typedef|union|unsigned|void|volatile|while)\\b', cls:'c-kw2' },
    { re: '\\b(NULL|true|false|bool)\\b',                                                  cls:'c-bool'    },
    { re: '\\b(printf|scanf|malloc|free|calloc|realloc|strlen|strcpy|strcat|strcmp|fopen|fclose|fprintf|memcpy|memset|exit|atoi|rand)\\b', cls:'c-builtin' },
    { re: '\\b(\\d+(?:\\.\\d+)?[uUlLfF]*)\\b',                                            cls:'c-number'  },
    { re: '(==|!=|<=|>=|&&|\\|\\||\\+\\+|--|\\+=|-=|->|[+\\-*\\/%<>=!&|^~])',             cls:'c-op'      },
  ],
};

export default MODULE_C;
