// ════════════════════════════════════════════════
// MODULE ALGORITHME — .algo / .je
// Chargé en RAM uniquement quand nécessaire
// ════════════════════════════════════════════════
const MODULE_ALGO = {
  nom:        'Algorithme',
  extensions: ['.algo', '.je'],
  couleur:    '#2d7a45',
  icone:      '⚙',
  compilateur: null, // sera branché plus tard

  mots_cles: [
    'Algorithme','Debut','Début','Fin','Variable','Variables',
    'Constante','Constantes','Si','Sinon','Alors','Fin Si',
    'Fin cas','Cas','Vaut','Pour','Faire','Fin Pour',
    'Tant que','Fin Tant que','Repeter','Répeter','Répéter',
    'Jusqu','Tableau','Ecrire','Lire','Retourne','Fonction',
    'Procedure','entier','reel','booleen','caractere',
    'chaine de caracteres','vrai','faux','mod','div','et','ou','non'
  ],

  templates: {
    'ecrire':  { texte: 'Ecrire("")',                           offset: 2  },
    'lire':    { texte: 'Lire()',                                offset: 1  },
    'algo':    { texte: 'Algorithme \nDebut\n\nFin',             offset: 15 },
    'si':      { texte: 'Si  Alors\n\nFin Si',                   offset: 12 },
    'pour':    { texte: "Pour  <- 1 jusqu'\nFaire\n\nFin Pour",  offset: 32 },
    'tantque': { texte: 'Tant que \nFaire\n\nFin Tant que',      offset: 22 },
    'fonc':    { texte: 'Fonction ():\n\nFin Fonction',          offset: 10 },
    'proc':    { texte: 'Procedure ():\n\nFin Procedure',        offset: 12 },
  },

  symboles: [
    { label:'<-',  val:'<-',    paire:false },
    { label:'<--', val:'<--',   paire:false },
    { label:'()',  val:'(',     paire:true  },
    { label:'""',  val:'"',     paire:true  },
    { label:'[]',  val:'[',     paire:true  },
    { label:'<',   val:'<',     paire:false },
    { label:'>',   val:'>',     paire:false },
    { label:'<=',  val:'<=',    paire:false },
    { label:'>=',  val:'>=',    paire:false },
    { label:'==',  val:'==',    paire:false },
    { label:'!=',  val:'!=',    paire:false },
    { label:'mod', val:' mod ', paire:false },
    { label:'div', val:' div ', paire:false },
    { label:'et',  val:' et ',  paire:false },
    { label:'ou',  val:' ou ',  paire:false },
    { label:'non', val:'non ',  paire:false },
    { label:':',   val:':',     paire:false },
    { label:',',   val:',',     paire:false },
    { label:';',   val:';',     paire:false },
    { label:'+',   val:'+',     paire:false },
    { label:'-',   val:'-',     paire:false },
    { label:'*',   val:'*',     paire:false },
    { label:'/',   val:'/',     paire:false },
  ],

  paires: { '(':')', '"':'"', '[':']' },

  regles_couleur: [
    { re: '(#[^\\n]*)',                                                     cls:'c-comment' },
    { re: '("(?:[^"\\\\]|\\\\.)*")',                                        cls:'c-string'  },
    { re: '\\b(Algorithme|Debut|Début|Fin)\\b',                             cls:'c-kw1',    flags:'gi' },
    { re: '\\b(Variables?|Constantes?)\\b',                                 cls:'c-type',   flags:'gi' },
    { re: '\\b(Fin\\s+Si|Fin\\s+Pour|Fin\\s+Tant\\s+que|Fin\\s+Cas|Si|Sinon|Alors|Cas|Vaut|Pour|Faire|Tant\\s+que|Repeter|Répeter|Jusqu|Tableau)\\b', cls:'c-kw2', flags:'gi' },
    { re: '\\b(Ecrire|Écrire|Lire|entiers?|réels?|reels?|booléens?|caractères?|caracteres?|chaine\\s+de\\s+caractères?)\\b', cls:'c-builtin', flags:'gi' },
    { re: '\\b(Retourne)\\b',                                               cls:'c-func',   flags:'gi' },
    { re: '\\b(Fonction|Procedure)\\b',                                     cls:'c-type',   flags:'gi' },
    { re: '\\b(vrai|faux)\\b',                                              cls:'c-bool',   flags:'gi' },
    { re: '\\b(mod|div|et|ou|non)\\b',                                      cls:'c-op',     flags:'gi' },
    { re: '(<--|<-|<=|>=|<>|==|!=|[+\\-*\\/^<>=])',                         cls:'c-op'      },
    { re: '\\b(\\d+(?:\\.\\d+)?)\\b',                                       cls:'c-number'  },
  ],
};

export default MODULE_ALGO;
