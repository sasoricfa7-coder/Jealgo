// ════════════════════════════════════════════════
// MODULE TEXTE — fallback pour toute extension
// ════════════════════════════════════════════════
const MODULE_TEXTE = {
  nom:        'Texte',
  extensions: ['*'],
  couleur:    '#666666',
  icone:      '📄',
  compilateur: null,
  mots_cles:  [],
  templates:  {},
  symboles: [
    { label:'()',  val:'(',  paire:true  },
    { label:'""',  val:'"',  paire:true  },
    { label:'[]',  val:'[',  paire:true  },
    { label:',',   val:',',  paire:false },
    { label:';',   val:';',  paire:false },
    { label:'TAB', val:'\t', paire:false },
  ],
  paires: { '(':')', '"':'"', '[':']' },
  regles_couleur: [],
};

export default MODULE_TEXTE;
