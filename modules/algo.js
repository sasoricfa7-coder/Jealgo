// ════════════════════════════════════════════════
// MODULE ALGORITHME — EVANA (.algo / .je)
// Syntaxe publiée 0.0.0-PreAlpha — casse et accents ignorés
// ════════════════════════════════════════════════

// ── Outils : un mot devient un motif tolérant aux accents et aux espaces ──
const ACC = { a:'[aàâä]', e:'[eéèêë]', i:'[iîï]', o:'[oôö]', u:'[uùûü]', c:'[cç]' };
const motif = m => m
  .replace(/[aeiouc]/gi, x => ACC[x.toLowerCase()])
  .replace(/'/g, "['’]")
  .replace(/ /g, '\\s+');
const mots = liste => {
  const alt = [...liste].sort((a, b) => b.length - a.length).map(motif).join('|');
  return '(?<![\\p{L}\\d_])(' + alt + ')(?![\\p{L}\\d_])';
};

// ── Templates : ¤ marque la position du curseur ──
const tpl = s => {
  const i = s.indexOf('¤');
  const texte = s.replace('¤', '');
  return { texte, offset: texte.length - i };
};

const MODULE_ALGO = {
  nom:        'Algorithme',
  extensions: ['.algo', '.je'],
  couleur:    '#2d7a45',
  icone:      '⚙',

  // Branché sur EVANA (Python via Pyodide, chargé seulement au 1er ▶)
  compilateur: {
    executer: code => import('./evana.js').then(m => m.executer(code)),
  },

  mots_cles: [
    'Algorithme','Debut','Début','Fin','Variables','Constantes',
    'Si','Alors','Sinon','Fin si','Cas','Vaut','Fin cas',
    'Pour','pas','Faire','Fin pour','Tant que','Fin tant que',
    'Repeter','Répéter',"Jusqu'a",'Tableau',
    'Ecrire','Écrire','Lire','Retourne',
    'Fonction','Procedure',
    'entier','reel','réel','booleen','booléen','chaine','caractere','caractère',
    'vrai','faux','mod','div','et','ou','non'
  ],

  templates: {
    'algo':    tpl('Algorithme ¤\nDebut\n    \nFin'),
    'var':     tpl('Variables\n    ¤ : entier'),
    'const':   tpl('Constantes\n    ¤ ← '),
    'ecrire':  tpl('Ecrire("¤")'),
    'lire':    tpl('Lire(¤)'),
    'si':      tpl('Si ¤ Alors\n    \nFin si'),
    'cas':     tpl('Cas ¤ vaut\n    1 : \n    Sinon : \nFin cas'),
    'pour':    tpl('Pour i ← 1 a ¤ pas 1 faire\n    \nFin pour'),
    'tantque': tpl('Tant que ¤ faire\n    \nFin tant que'),
    'repeter': tpl("Repeter\n    \nJusqu'a ¤"),
    'fonc':    tpl('Fonction ¤() : entier\nDebut\n    Retourne \nFin'),
    'proc':    tpl('Procedure ¤()\nDebut\n    \nFin'),
    'tab':     tpl('Tableau ¤(5) : entier'),
  },

  symboles: [
    { label:'←',   val:'←',     paire:false },
    { label:'<--', val:'<--',   paire:false },
    { label:'()',  val:'(',     paire:true  },
    { label:'""',  val:'"',     paire:true  },
    { label:"''",  val:"'",     paire:true  },
    { label:'<',   val:'<',     paire:false },
    { label:'>',   val:'>',     paire:false },
    { label:'<=',  val:'<=',    paire:false },
    { label:'>=',  val:'>=',    paire:false },
    { label:'=',   val:'=',     paire:false },
    { label:'<>',  val:'<>',    paire:false },
    { label:'mod', val:' mod ', paire:false },
    { label:'div', val:' div ', paire:false },
    { label:'^',   val:'^',     paire:false },
    { label:'et',  val:' et ',  paire:false },
    { label:'ou',  val:' ou ',  paire:false },
    { label:'non', val:'non ',  paire:false },
    { label:':',   val:' : ',   paire:false },
    { label:',',   val:', ',    paire:false },
    { label:'%',   val:'%',     paire:false },
    { label:'+',   val:'+',     paire:false },
    { label:'-',   val:'-',     paire:false },
    { label:'*',   val:'*',     paire:false },
    { label:'/',   val:'/',     paire:false },
  ],

  paires: { '(':')', '"':'"', "'":"'" },

  regles_couleur: [
    // commentaire : % ... %  (jamais fermé = jusqu'à la fin)
    { re: '(%[^%]*(?:%|$))',                         cls:'c-comment' },
    { re: '("(?:[^"\\\\\\n]|\\\\.)*"?)',             cls:'c-string'  },
    // Jusqu'a avant la règle caractère, pour ne pas confondre ' avec un caractère
    { re: mots(["jusqu'a", 'jusqua']),               cls:'c-kw2', flags:'giu' },
    { re: "('[^'\\n]{1,2}')",                        cls:'c-string'  },
    // Fin <bloc> avant Fin seul
    { re: mots(['fin si','fin pour','fin tant que','fin cas']), cls:'c-kw2', flags:'giu' },
    { re: mots(['algorithmes','algorithme','debut','fin']),     cls:'c-kw1', flags:'giu' },
    { re: mots(['variables','variable','constantes','constante','fonctions','fonction','procedures','procedure','tableaux','tableau']), cls:'c-type', flags:'giu' },
    { re: mots(['si','sinon','alors','cas','vaut','pour','pas','faire','tant que','repeter']), cls:'c-kw2', flags:'giu' },
    { re: mots(['ecrire','lire','entiers','entier','reels','reel','booleens','booleen','bools','bool',
                'chaines de caracteres','chaine de caracteres','chaines des caracteres','chaine des caracteres',
                'chaines','chaine','caracteres','caractere']), cls:'c-builtin', flags:'giu' },
    { re: mots(['retourner','retourne']),            cls:'c-func', flags:'giu' },
    { re: mots(['vrai','faux']),                     cls:'c-bool', flags:'giu' },
    { re: mots(['mod','div','et','ou','non']),       cls:'c-op',   flags:'giu' },
    { re: '(←|<--|<=|>=|<>|[+\\-*\\/^<>=])',         cls:'c-op'      },
    { re: '\\b(\\d+(?:\\.\\d+)?)\\b',                cls:'c-number'  },
  ],
};

setTimeout(() => import('./evana.js').then(m => m.prechauffer()), 800);
export default MODULE_ALGO;
