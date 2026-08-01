// ════════════════════════════════════════════════
// MODULE C — .c / .h
// Chargé en RAM uniquement quand nécessaire
// ════════════════════════════════════════════════
const MODULE_C = {
  nom:        'C',
  extensions: ['.c', '.h'],
  couleur:    '#555555',
  icone:      '©',
  compilateur: null, // sera: WebAssembly GCC plus tard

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
    'func':    { texte: 'void () {\n    \n}',                      offset: 8  },
  },

  symboles: [
    { label:'()',   val:'(',     paire:true  },
    { label:'""',   val:'"',    paire:true  },
    { label:'{}',   val:'{',    paire:true  },
    { label:'[]',   val:'[',    paire:true  },
    { label:'->', val:'->',   paire:false },
    { label:'==',   val:'==',   paire:false },
    { label:'!=',   val:'!=',   paire:false },
    { label:'<=',   val:'<=',   paire:false },
    { label:'>=',   val:'>=',   paire:false },
    { label:'&&',   val:' && ', paire:false },
    { label:'||',   val:' || ', paire:false },
    { label:'!',    val:'!',    paire:false },
    { label:'++',   val:'++',   paire:false },
    { label:'--',   val:'--',   paire:false },
    { label:'+=',   val:'+= ',  paire:false },
    { label:'-=',   val:'-= ',  paire:false },
    { label:'*',    val:'*',    paire:false },
    { label:'&',    val:'&',    paire:false },
    { label:';',    val:';',    paire:false },
    { label:',',    val:',',    paire:false },
    { label:'TAB',  val:'\t',   paire:false },
    { label:'//',   val:'// ',  paire:false },
    { label:'/*',   val:'/* */',paire:false },
  ],

  paires: { '(':')', '"':'"', '{':'}', '[':']' },

  regles_couleur: [
    { re: '(\\/\\/[^\\n]*)',                                                  cls:'c-comment' },
    { re: '(\\/\\*[\\s\\S]*?\\*\\/)',                                         cls:'c-comment' },
    { re: '("#(?:include|define|ifdef|ifndef|endif|pragma)[^\\n]*")',         cls:'c-comment' },
    { re: '(#(?:include|define|ifdef|ifndef|endif|pragma)[^\\n]*)',           cls:'c-kw1'     },
    { re: '("[^"]*")',                                                         cls:'c-string'  },
    { re: "('[^']*')",                                                         cls:'c-string'  },
    { re: '\\b(auto|break|case|char|const|continue|default|do|double|else|enum|extern|float|for|goto|if|inline|int|long|register|restrict|return|short|signed|sizeof|static|struct|switch|typedef|union|unsigned|void|volatile|while)\\b', cls:'c-kw2' },
    { re: '\\b(NULL|true|false|bool)\\b',                                     cls:'c-bool'    },
    { re: '\\b(printf|scanf|malloc|free|calloc|realloc|strlen|strcpy|strcat|strcmp|fopen|fclose|fprintf|memcpy|memset|exit|atoi|rand)\\b', cls:'c-builtin' },
    { re: '\\b(\\d+(?:\\.\\d+)?[uUlLfF]*)\\b',                               cls:'c-number'  },
    { re: '(==|!=|<=|>=|&&|\\|\\||\\+\\+|--|\\+=|-=|->|[+\\-*\\/%<>=!&|^~])', cls:'c-op'    },
  ],
};

export default MODULE_C;
