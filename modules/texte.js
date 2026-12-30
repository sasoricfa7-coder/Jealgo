// SPDX-License-Identifier: AGPL-3.0-or-later
// JeAlgo — Copyright (C) 2026 Sasori
// Logiciel libre : redistribuable et modifiable selon la GNU Affero General
// Public License version 3, ou (à votre choix) toute version ultérieure. Voir LICENSE.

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
