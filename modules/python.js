// SPDX-License-Identifier: AGPL-3.0-or-later
// JeAlgo — Copyright (C) 2026 Sasori
// Logiciel libre : redistribuable et modifiable selon la GNU Affero General
// Public License version 3, ou (à votre choix) toute version ultérieure. Voir LICENSE.

// ════════════════════════════════════════════════
// MODULE PYTHON — .py
// Chargé en RAM uniquement quand nécessaire
// ════════════════════════════════════════════════
const MODULE_PYTHON = {
  nom:        'Python',
  extensions: ['.py'],
  couleur:    '#3572A5',
  icone:      '🐍',
  compilateur: {
    prechauffer: async () => (await import('./evana.js')).prechauffer(),
    executer:    async (code) => (await import('./evana.js')).executerPython(code)
  },
  // numéro de la dernière ligne de prog.py citée dans le message d'erreur
  ligneErreur(sortie) {
    const m = [...String(sortie).matchAll(/File "prog\.py", line (\d+)/g)];
    return m.length ? parseInt(m[m.length - 1][1], 10) : null;
  },

  mots_cles: [
    'False','None','True','and','as','assert','async','await',
    'break','class','continue','def','del','elif','else','except',
    'finally','for','from','global','if','import','in','is',
    'lambda','nonlocal','not','or','pass','raise','return',
    'try','while','with','yield',
    'print','input','len','range','int','float','str','list',
    'dict','tuple','set','bool','type','open','enumerate',
    'zip','map','filter','sorted','reversed','sum','min','max',
    'abs','round','isinstance','hasattr','getattr','setattr',
  ],

  templates: {
    'def':    { texte: 'def ():\n    ',              offset: 6  },
    'class':  { texte: 'class :\n    def __init__(self):\n        ', offset: 22 },
    'if':     { texte: 'if :\n    ',                 offset: 6  },
    'elif':   { texte: 'elif :\n    ',               offset: 7  },
    'for':    { texte: 'for  in :\n    ',            offset: 9  },
    'while':  { texte: 'while :\n    ',              offset: 7  },
    'try':    { texte: 'try:\n    \nexcept Exception as e:\n    pass', offset: 28 },
    'print':  { texte: 'print("")',                  offset: 2  },
    'input':  { texte: 'input("")',                  offset: 2  },
    'import': { texte: 'import ',                    offset: 0  },
    'with':   { texte: 'with  as f:\n    ',          offset: 8  },
  },

  symboles: [
    { label:'()',   val:'(',    paire:true  },
    { label:'""',   val:'"',   paire:true  },
    { label:"''",   val:"'",   paire:true  },
    { label:'[]',   val:'[',   paire:true  },
    { label:'{}',   val:'{',   paire:true  },
    { label:':',    val:':',   paire:false },
    { label:'==',   val:'==',  paire:false },
    { label:'!=',   val:'!=',  paire:false },
    { label:'<=',   val:'<=',  paire:false },
    { label:'>=',   val:'>=',  paire:false },
    { label:'and',  val:' and ', paire:false },
    { label:'or',   val:' or ',  paire:false },
    { label:'not',  val:'not ',  paire:false },
    { label:'in',   val:' in ',  paire:false },
    { label:'+=',   val:'+= ',   paire:false },
    { label:'-=',   val:'-= ',   paire:false },
    { label:'**',   val:'**',    paire:false },
    { label:'//',   val:'//',    paire:false },
    { label:'%',    val:'%',     paire:false },
    { label:',',    val:',',     paire:false },
    { label:'->',   val:' -> ',  paire:false },
    { label:'TAB',  val:'\t',    paire:false },
    { label:'#',    val:'# ',    paire:false },
  ],

  paires: { '(':')', '"':'"', "'":"'", '[':']', '{':'}' },

  regles_couleur: [
    { re: '(#[^\\n]*)',                                                      cls:'c-comment' },
    { re: '("""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\')',                       cls:'c-string'  },
    { re: '("[^"]*"|\'[^\']*\')',                                             cls:'c-string'  },
    { re: '\\b(False|None|True)\\b',                                         cls:'c-bool'    },
    { re: '\\b(def|class|lambda|return|yield)\\b',                           cls:'c-func'    },
    { re: '\\b(if|elif|else|for|while|break|continue|pass|try|except|finally|with|as|raise)\\b', cls:'c-kw2' },
    { re: '\\b(import|from|global|nonlocal|del|assert|async|await|in|is|and|or|not)\\b',        cls:'c-kw1' },
    { re: '\\b(print|input|len|range|int|float|str|list|dict|tuple|set|bool|type|open|enumerate|zip|map|filter|sorted|reversed|sum|min|max|abs|round|isinstance)\\b', cls:'c-builtin' },
    { re: '\\b(\\d+(?:\\.\\d+)?)\\b',                                        cls:'c-number'  },
    { re: '(==|!=|<=|>=|\\+=|-=|\\*=|\\/=|\\*\\*|\\/\\/|[+\\-*\\/%<>=])',  cls:'c-op'      },
  ],
};

export default MODULE_PYTHON;
