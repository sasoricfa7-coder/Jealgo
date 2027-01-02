// SPDX-License-Identifier: AGPL-3.0-or-later
// JeAlgo — Copyright (C) 2026 Sasori
// Logiciel libre : redistribuable et modifiable selon la GNU Affero General
// Public License version 3, ou (à votre choix) toute version ultérieure. Voir LICENSE.


// ── SERVICE WORKER ──
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.update();
    setInterval(() => { if (navigator.onLine) reg.update(); }, 30000);
    reg.addEventListener('updatefound', () => {
      const nv = reg.installing;
      nv.addEventListener('statechange', () => {
        if (nv.state === 'installed' && navigator.serviceWorker.controller) {
          nv.postMessage('SKIP_WAITING');
        }
      });
    });
  });
  const avaitControleur = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!avaitControleur) return;   // 1re visite : pas de rechargement
    sauvegarderBrouillon();
    window.location.reload();
  });
}

// ── REGISTRE DES MODULES ──
const REGISTRE = {
  '.algo': { nom:'Algorithme', icone:'⚙',  couleur:'#2d7a45', fichier:'modules/algo.js'   },
  '.je':   { nom:'Algorithme', icone:'⚙',  couleur:'#2d7a45', fichier:'modules/algo.js'   },
  '*':     { nom:'Texte',      icone:'📄', couleur:'#666666', fichier:'modules/texte.js'  },
};

const CACHE_MODULES = {};
let moduleActif = null;

// ── CHARGEMENT DYNAMIQUE ──
async function chargerModule(extension) {
  const info = REGISTRE[extension] || REGISTRE['*'];
  if (CACHE_MODULES[info.fichier]) {
    moduleActif = CACHE_MODULES[info.fichier];
    appliquerModule();
    return;
  }
  try {
    const mod = await import('./' + info.fichier);
    CACHE_MODULES[info.fichier] = mod.default;
    moduleActif = mod.default;
    appliquerModule();
  } catch(e) {
    console.warn('Module non trouvé:', info.fichier);
    moduleActif = {
      nom:'Texte', extensions:['*'], couleur:'#666',
      icone:'📄', mots_cles:[], templates:{}, symboles:[],
      paires:{}, regles_couleur:[], compilateur:null
    };
    appliquerModule();
  }
}

function appliquerModule() {
  if (!moduleActif) return;
  document.documentElement.style.setProperty('--lang-couleur', moduleActif.couleur);
  document.getElementById('lang-badge').textContent =
    moduleActif.icone + ' ' + moduleActif.nom;
  // Bouton Exécuter visible seulement si compilateur rattaché
  const btnExec = document.getElementById('btn-exec');
  btnExec.style.display = moduleActif.compilateur ? 'inline-block' : 'none';
  construireSymboles();
  majColoreur();
  prechauffer();
}

// Charge le moteur (ex. Python) en arrière-plan dès que le langage est actif,
// pour que le 1er ▶ soit immédiat.
function prechauffer() {
  const c = moduleActif && moduleActif.compilateur;
  if (!c || typeof c.prechauffer !== 'function' || c._chauffe) return;
  c._chauffe = true;
  setTimeout(() => {
    try { Promise.resolve(c.prechauffer()).catch(() => {}); } catch (_) {}
  }, 600);
}

function getExtension(nom) {
  nom = nom.slice(nom.lastIndexOf('/') + 1);
  const idx = nom.lastIndexOf('.');
  return idx >= 0 ? nom.slice(idx).toLowerCase() : '*';
}

// ── ÉTAT ──
let titreFichier      = 'sans_titre.algo';
let cheminFichier     = null;
let zoomLevel         = 1;
let historique        = [];
let futur             = [];
let ignoreChange      = false;
let suggEvent         = null;
let panneauFichOuvert = false;
let panneauSymOuvert  = false;
let suggActifs        = [];
let renommerAncien    = null;
let ligneErreur       = null;

const editeur     = document.getElementById('editeur');
const coloreur    = document.getElementById('coloreur');
const numeros     = document.getElementById('numeros');
const statut      = document.getElementById('statut');
const suggScroll  = document.getElementById('sugg-scroll');
const suggInner   = document.getElementById('sugg-inner');
const panneauFich = document.getElementById('panneau-fich');
const fichListe   = document.getElementById('fich-liste');
const panneau     = document.getElementById('panneau-sym');
const symInner    = document.getElementById('sym-inner');
const importInput = document.getElementById('import-input');
const btnFich     = document.getElementById('btn-fich');
const btnSym      = document.getElementById('btn-sym');
const btnVerrou   = document.getElementById('btn-verrou');
const menuPlus    = document.getElementById('menu-plus');

// ── BROUILLON ──
const CLE_BROUILLON = 'jealgo_brouillon_texte';
const CLE_TITRE     = 'jealgo_brouillon_titre';
const CLE_CHEMIN    = 'jealgo_brouillon_chemin';

function sauvegarderBrouillon() {
  localStorage.setItem(CLE_BROUILLON, editeur.value);
  localStorage.setItem(CLE_TITRE,     titreFichier);
  localStorage.setItem(CLE_CHEMIN,    cheminFichier || '');
}

// ── EXEMPLES PRÉINSTALLÉS : lus dans le dossier exemples/ (1re ouverture) ──
// Renvoie le nom du fichier à ouvrir en premier, ou null si rien n'est disponible.
async function semerExemples() {
  try {
    const rep = await fetch('exemples/index.json', { cache: 'no-cache' });
    if (!rep.ok) return null;
    const noms = await rep.json();
    if (!Array.isArray(noms) || !noms.length) return null;
    const liste = getListe();
    for (const n of noms) {
      const cle = 'exemples/' + n;
      if (localStorage.getItem('jealgo_' + cle) === null) {
        const r = await fetch('exemples/' + n, { cache: 'no-cache' });
        if (!r.ok) continue;
        localStorage.setItem('jealgo_' + cle, await r.text());
      }
      if (!liste.includes(cle)) liste.push(cle);
    }
    setListe(liste);
    return 'exemples/' + noms[0];
  } catch (_) {
    return null;
  }
}

async function restaurerBrouillon() {
  const texte  = localStorage.getItem(CLE_BROUILLON);
  const titre  = localStorage.getItem(CLE_TITRE);
  const chemin = localStorage.getItem(CLE_CHEMIN);
  if (texte !== null) {
    editeur.value = texte;
    titreFichier  = titre  || 'sans_titre.algo';
    cheminFichier = chemin || null;
    await chargerModule(getExtension(titreFichier));
  } else {
    const premier = await semerExemples();
    if (premier) {
      await ouvrirFichier(premier);
      if (window.innerWidth > 700 && !panneauFichOuvert) toggleFichiers();
    } else {
      await chargerModule('.algo');
    }
  }
}

setInterval(sauvegarderBrouillon, 3000);
window.addEventListener('beforeunload', sauvegarderBrouillon);

// ── MENU ⋯ ──
window.toggleMenu = function(e) {
  if (e) e.stopPropagation();
  const ouvert = menuPlus.classList.toggle('ouvert');
  if (ouvert) {
    menuPlus.style.top = (document.getElementById('toolbar').getBoundingClientRect().bottom + 4) + 'px';
  }
};
window.fermerMenu = function() { menuPlus.classList.remove('ouvert'); };
document.addEventListener('click', e => {
  if (!menuPlus.contains(e.target) && e.target.id !== 'btn-plus') fermerMenu();
});
menuPlus.addEventListener('click', e => {
  if (e.target.closest('button')) fermerMenu();
});

// ── VERROU (lecture seule, par fichier) ──
const CLE_VERROUS = 'jealgo_verrous';

function getVerrous() {
  try { return JSON.parse(localStorage.getItem(CLE_VERROUS) || '[]'); }
  catch (_) { return []; }
}
function setVerrous(l) {
  localStorage.setItem(CLE_VERROUS, JSON.stringify(l));
}
function nomVerrou() { return cheminFichier || titreFichier; }
function estVerrouille(nom) { return getVerrous().includes(nom || nomVerrou()); }

function avertirVerrou() {
  statut.textContent = '🔒 Fichier en lecture seule — clique sur le cadenas pour le déverrouiller';
  setTimeout(majStatut, 2200);
}

function appliquerVerrou() {
  const v = estVerrouille();
  editeur.readOnly = v;
  btnVerrou.textContent = v ? '🔒' : '🔓';
  btnVerrou.title = v
    ? 'Lecture seule — clic pour déverrouiller'
    : 'Modifiable — clic pour verrouiller';
  btnVerrou.classList.toggle('verrouille', v);
}

window.toggleVerrou = function() {
  const nom = nomVerrou();
  let l = getVerrous();
  l = l.includes(nom) ? l.filter(n => n !== nom) : [...l, nom];
  setVerrous(l);
  appliquerVerrou();
  majPanneauFichiers();
  majStatut();
};

// ── COLORATION ──
function compilRegle(r) {
  return new RegExp(r.re, r.flags || 'g');
}

function escHtml(t) {
  return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// Plages multi-lignes (commentaires de bloc) calculées sur le texte entier.
// Une plage ne compte que si le groupe 1 a capturé (le reste sert à éviter
// les faux départs dans les chaînes et les caractères).
function plagesBloc(txt) {
  const plages = [];
  for (const r of (moduleActif.regles_bloc || [])) {
    const re = new RegExp(r.re, r.flags || 'g');
    let m;
    while ((m = re.exec(txt)) !== null) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      if (m[1] === undefined) continue;
      plages.push({ d: m.index, f: m.index + m[0].length, cls: r.cls });
    }
  }
  return plages.sort((a, b) => a.d - b.d);
}

function colorier(txt) {
  const lignes  = txt.split('\n');
  const marquer = (i, html) =>
    (ligneErreur === i + 1) ? `<span class="ligne-err">${html}</span>` : html;

  if (!moduleActif || !moduleActif.regles_couleur.length) {
    return lignes.map((l, i) =>
      marquer(i, `<span class="c-default">${escHtml(l)}</span>`)
    ).join('\n');
  }
  const regles = moduleActif.regles_couleur.map(r => ({
    re: compilRegle(r), cls: r.cls
  }));
  const plages = plagesBloc(txt);
  let offset = 0;

  return lignes.map((ligne, i) => {
    const d0 = offset, f0 = offset + ligne.length;
    offset = f0 + 1;

    // départ : parties de la ligne déjà prises par un commentaire de bloc
    let segs = [], cur = 0;
    for (const p of plages) {
      if (p.f <= d0 || p.d >= f0) continue;
      const a = Math.max(p.d, d0) - d0, b = Math.min(p.f, f0) - d0;
      if (a > cur) segs.push({ t: ligne.slice(cur, a), ok: false });
      segs.push({ t: ligne.slice(a, b), ok: true, cls: p.cls });
      cur = b;
    }
    if (cur < ligne.length || !segs.length) segs.push({ t: ligne.slice(cur), ok: false });

    for (const { re, cls } of regles) {
      const next = [];
      for (const s of segs) {
        if (s.ok) { next.push(s); continue; }
        let last = 0; re.lastIndex = 0; let m;
        while ((m = re.exec(s.t)) !== null) {
          if (m[0].length === 0) { re.lastIndex++; continue; }
          if (m.index > last) next.push({ t: s.t.slice(last, m.index), ok: false });
          next.push({ t: m[0], ok: true, cls });
          last = re.lastIndex;
        }
        if (last < s.t.length) next.push({ t: s.t.slice(last), ok: false });
      }
      segs = next;
    }
    return marquer(i, segs.map(s =>
      s.ok ? `<span class="${s.cls}">${escHtml(s.t)}</span>`
           : `<span class="c-default">${escHtml(s.t)}</span>`
    ).join(''));
  }).join('\n');
}

function majColoreur() {
  coloreur.innerHTML = colorier(editeur.value) + '\n';
  coloreur.scrollTop  = editeur.scrollTop;
  coloreur.scrollLeft = editeur.scrollLeft;
}

editeur.addEventListener('scroll', () => {
  coloreur.scrollTop  = editeur.scrollTop;
  coloreur.scrollLeft = editeur.scrollLeft;
  numeros.scrollTop   = editeur.scrollTop;
});

// ── SYMBOLES ──
function construireSymboles() {
  symInner.innerHTML = '';
  if (!moduleActif) return;
  moduleActif.symboles.forEach(s => {
    const b = document.createElement('button');
    b.className   = 'sym-btn';
    b.textContent = s.label;
    b.addEventListener('click', () => inserer(s.val, s.paire));
    symInner.appendChild(b);
  });
}

// ── PANNEAUX ──
window.toggleFichiers = function() {
  panneauFichOuvert = !panneauFichOuvert;
  panneauFich.classList.toggle('ouvert', panneauFichOuvert);
  btnFich.classList.toggle('btn-actif', panneauFichOuvert);
};

window.toggleSymboles = function() {
  panneauSymOuvert = !panneauSymOuvert;
  panneau.classList.toggle('ouvert', panneauSymOuvert);
  btnSym.classList.toggle('btn-actif', panneauSymOuvert);
};

// ── ZOOM ──
window.zoom = function(dir) {
  zoomLevel = Math.min(Math.max(zoomLevel + dir * 0.15, 0.5), 3);
  document.documentElement.style.setProperty('--zoom', zoomLevel);
  majColoreur();
};

let touches = [], distInit = null;
document.addEventListener('touchstart', e => {
  touches = Array.from(e.touches);
  if (touches.length === 2) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    distInit = Math.sqrt(dx*dx + dy*dy);
  }
}, {passive:true});
document.addEventListener('touchmove', e => {
  if (e.touches.length === 2 && distInit) {
    const t = Array.from(e.touches);
    const dx = t[0].clientX - t[1].clientX;
    const dy = t[0].clientY - t[1].clientY;
    const d = Math.sqrt(dx*dx + dy*dy);
    if (d/distInit > 1.08)      { zoom(1);  distInit = d; }
    else if (d/distInit < 0.92) { zoom(-1); distInit = d; }
  }
}, {passive:true});
document.addEventListener('touchend', () => { distInit = null; }, {passive:true});

// ── INSERTION ──
window.inserer = function(texte, estPaire) {
  if (estVerrouille()) { avertirVerrou(); return; }
  const paires = moduleActif ? moduleActif.paires : {};
  const s   = editeur.selectionStart;
  const e2  = editeur.selectionEnd;
  const txt = editeur.value;
  let nouveau, curseur;
  if (estPaire && paires[texte]) {
    nouveau = txt.slice(0,s) + texte + paires[texte] + txt.slice(e2);
    curseur = s + 1;
  } else {
    nouveau = txt.slice(0,s) + texte + txt.slice(e2);
    curseur = s + texte.length;
  }
  editeur.value = nouveau;
  sauverHist();
  editeur.setSelectionRange(curseur, curseur);
  editeur.focus();
  majTout();
};

// ── CLAVIER ──
editeur.addEventListener('keydown', e => {
  if ((e.ctrlKey||e.metaKey) && e.key==='z') { e.preventDefault(); undo(); return; }
  if ((e.ctrlKey||e.metaKey) && e.key==='y') { e.preventDefault(); redo(); return; }
  if ((e.ctrlKey||e.metaKey) && e.key==='s') { e.preventDefault(); sauverFichierActuel(); return; }

  if (estVerrouille()) {
    // lecture seule : on laisse la navigation, on prévient si on tente d'écrire
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) avertirVerrou();
    if (e.key === 'Tab') e.preventDefault();
    return;
  }

  if (e.key === 'Tab') {
    e.preventDefault();
    if (suggActifs.length > 0) {
      const p = suggActifs[0];
      if (p.template) completerTemplate(p.texte, p.offset);
      else completer(p.mot);
    } else {
      inserer('\t', false);
    }
    return;
  }

  if (e.key === 'Escape') {
    suggInner.innerHTML = '';
    suggScroll.classList.remove('visible');
    suggActifs = [];
    return;
  }

  const paires = moduleActif ? moduleActif.paires : {};
  if (paires[e.key]) {
    e.preventDefault();
    inserer(e.key, true);
    return;
  }
});

// ── RETOUR À LA LIGNE : on garde la tabulation de la ligne courante ──
editeur.addEventListener('beforeinput', e => {
  if (e.inputType !== 'insertLineBreak' && e.inputType !== 'insertParagraph') return;
  if (estVerrouille()) return;
  e.preventDefault();
  const s   = editeur.selectionStart;
  const e2  = editeur.selectionEnd;
  const txt = editeur.value;
  const debutLigne = txt.lastIndexOf('\n', s - 1) + 1;
  const indent = (txt.slice(debutLigne, s).match(/^[ \t]*/) || [''])[0];
  const ins = '\n' + indent;
  editeur.value = txt.slice(0, s) + ins + txt.slice(e2);
  editeur.setSelectionRange(s + ins.length, s + ins.length);
  sauverHist();
  majTout();
  suggInner.innerHTML = '';
  suggScroll.classList.remove('visible');
  suggActifs = [];
});

// ── GESTION TEXTE ──
editeur.addEventListener('input', () => {
  if (ignoreChange) return;
  sauverHist();
  majTout();
  clearTimeout(suggEvent);
  suggEvent = setTimeout(majSuggestions, 200);
});

editeur.addEventListener('keyup', majStatut);
editeur.addEventListener('click', () => {
  majStatut();
  suggInner.innerHTML = '';
  suggScroll.classList.remove('visible');
  suggActifs = [];
});

function sauverHist() {
  const txt = editeur.value;
  if (!historique.length || historique[historique.length-1] !== txt) {
    historique.push(txt);
    if (historique.length > 100) historique.shift();
    futur = [];
  }
}

function majTout() {
  ligneErreur = null;           // toute modification efface le marquage rouge
  appliquerVerrou();
  majNumeros();
  majStatut();
  majColoreur();
  sauvegarderBrouillon();
  if (cheminFichier) sauverFichierSilencieux(cheminFichier);
}

function majNumeros() {
  const n = (editeur.value.match(/\n/g)||[]).length + 1;
  numeros.innerHTML = Array.from({length:n}, (_, i) =>
    (i + 1) === ligneErreur ? `<span class="num-err">${i + 1}</span>` : (i + 1)
  ).join('\n');
  numeros.scrollTop = editeur.scrollTop;
}

function majStatut() {
  const pos   = editeur.selectionStart;
  const avant = editeur.value.slice(0, pos);
  const ln    = (avant.match(/\n/g)||[]).length + 1;
  const col   = avant.length - (avant.lastIndexOf('\n') + 1) + 1;
  const lang  = moduleActif ? moduleActif.nom : 'Texte';
  const cad   = estVerrouille() ? ' 🔒 lecture seule' : '';
  statut.textContent = `${titreFichier}${cad}  |  ${lang}  |  Ln: ${ln}, Col: ${col}`;
}

// ── UNDO / REDO ──
// L'historique garde des instantanés du texte : le dernier est toujours l'état affiché.
// Le curseur est replacé juste après la zone modifiée.
function posApresChangement(avant, apres) {
  let fin = 0;
  const max = Math.min(avant.length, apres.length);
  while (fin < max && avant[avant.length - 1 - fin] === apres[apres.length - 1 - fin]) fin++;
  let deb = 0;
  while (deb < max - fin && avant[deb] === apres[deb]) deb++;
  return Math.max(deb, apres.length - fin);
}

function appliquerInstantane(texte) {
  const avant = editeur.value;
  ignoreChange = true;
  editeur.value = texte;
  ignoreChange = false;
  const p = posApresChangement(avant, texte);
  editeur.setSelectionRange(p, p);
  majTout();
}

window.undo = function() {
  if (estVerrouille()) { avertirVerrou(); return; }
  if (historique.length < 2) return;
  futur.push(historique.pop());
  appliquerInstantane(historique[historique.length - 1]);
};

window.redo = function() {
  if (estVerrouille()) { avertirVerrou(); return; }
  if (!futur.length) return;
  const t = futur.pop();
  historique.push(t);
  appliquerInstantane(t);
};

// ── EXÉCUTER ──
window.executer = async () => {
  ligneErreur = null;
  majColoreur(); majNumeros();
  afficherResultat('⏳ Exécution…');
  let t;
  try {
    t = await moduleActif.compilateur.executer(editeur.value);
  } catch (e) {
    t = '❌ ' + (e && e.message ? e.message : e);
  }
  afficherResultat(t);

  const n = moduleActif.ligneErreur ? moduleActif.ligneErreur(t) : null;
  if (n) {
    const total = editeur.value.split('\n').length;
    ligneErreur = Math.min(Math.max(n, 1), total);   // erreur « fin de fichier » : dernière ligne
    majColoreur(); majNumeros();
    editeur.scrollTop = Math.max(0, (ligneErreur - 3) * 14 * zoomLevel * 1.6);
  }
};

function afficherResultat(texte) {
  const panneau = document.getElementById('panneau-resultat');
  const contenu = document.getElementById('resultat-contenu');
  contenu.textContent = texte;
  panneau.classList.add('visible');
  majStatut();
}

window.fermerResultat = function() {
  document.getElementById('panneau-resultat').classList.remove('visible');
};

// ── SUGGESTIONS (insensibles à la casse et aux accents) ──
function majSuggestions() {
  if (!moduleActif) return;
  if (estVerrouille()) return;
  const pos     = editeur.selectionStart;
  const avant   = editeur.value.slice(0, pos);
  const m       = avant.match(/[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_]*$/);
  const prefixe = m ? m[0] : '';

  suggInner.innerHTML = '';
  suggScroll.classList.remove('visible');
  suggActifs = [];
  if (prefixe.length < 2) return;

  const plier = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const pl       = plier(prefixe);
  const templates = moduleActif.templates || {};
  const mots_cles = moduleActif.mots_cles || [];

  const hint = document.createElement('span');
  hint.className   = 'sugg-tab-hint';
  hint.textContent = 'TAB=OK';

  if (templates[pl]) {
    const { texte, offset } = templates[pl];
    const b = document.createElement('button');
    b.className       = 'sugg-btn';
    b.style.background = '#8a2a10';
    b.textContent     = '▶ ' + texte.replace(/\n/g,' ').slice(0,22);
    b.addEventListener('click', () => completerTemplate(texte, offset));
    suggActifs.push({ template:true, texte, offset });
    suggInner.appendChild(hint);
    suggInner.appendChild(b);
  }

  const cles = mots_cles.filter(mk =>
    plier(mk).startsWith(pl) && plier(mk) !== pl
  );
  const vus = new Set(cles.map(plier));
  const fichiermots = [];
  const re2 = /[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_]*/g;
  let mm;
  while ((mm = re2.exec(editeur.value)) !== null) {
    const mot = mm[0];
    const mp  = plier(mot);
    if (mp.startsWith(pl) && mp !== pl && !vus.has(mp)) {
      vus.add(mp);
      fichiermots.push(mot);
    }
  }

  const tous = [...cles.slice(0,5), ...fichiermots.slice(0,3)];
  if (!tous.length && !suggActifs.length) return;

  if (!suggActifs.length) {
    suggInner.appendChild(hint);
    if (tous.length) suggActifs.push({ template:false, mot:tous[0] });
  }

  tous.slice(0,7).forEach((mot, idx) => {
    const b = document.createElement('button');
    b.className = 'sugg-btn';
    b.style.background = mots_cles.includes(mot) ? '#1e4fa0' : '#1e6b35';
    b.textContent = mot;
    b.addEventListener('click', () => completer(mot));
    if (idx === 0 && !templates[pl]) suggActifs[0] = { template:false, mot };
    else suggActifs.push({ template:false, mot });
    suggInner.appendChild(b);
  });

  suggScroll.classList.add('visible');
}

// Relire le préfixe au moment du clic — correction bug remplacement
function completer(mot) {
  if (estVerrouille()) { avertirVerrou(); return; }
  const pos     = editeur.selectionStart;
  const avant   = editeur.value.slice(0, pos);
  const m       = avant.match(/[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_]*$/);
  const prefixe = m ? m[0] : '';
  const debut   = pos - prefixe.length;
  ignoreChange  = true;
  editeur.value = editeur.value.slice(0,debut) + mot + editeur.value.slice(pos);
  ignoreChange  = false;
  sauverHist();
  editeur.setSelectionRange(debut + mot.length, debut + mot.length);
  editeur.focus();
  suggInner.innerHTML = '';
  suggScroll.classList.remove('visible');
  suggActifs = [];
  majTout();
}

function completerTemplate(texte, offset) {
  if (estVerrouille()) { avertirVerrou(); return; }
  const pos     = editeur.selectionStart;
  const avant   = editeur.value.slice(0, pos);
  const m       = avant.match(/[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_]*$/);
  const prefixe = m ? m[0] : '';
  const debut   = pos - prefixe.length;
  ignoreChange  = true;
  editeur.value = editeur.value.slice(0,debut) + texte + editeur.value.slice(pos);
  ignoreChange  = false;
  sauverHist();
  const nc = debut + texte.length - offset;
  editeur.setSelectionRange(nc, nc);
  editeur.focus();
  suggInner.innerHTML = '';
  suggScroll.classList.remove('visible');
  suggActifs = [];
  majTout();
}

// ── FICHIERS ──
function getListe() {
  return JSON.parse(localStorage.getItem('jealgo_liste') || '[]');
}
function setListe(l) {
  localStorage.setItem('jealgo_liste', JSON.stringify(l));
}

// ── DOSSIERS ──
// Un dossier n'est qu'un préfixe de chemin (« exemples/c/salut.c »). Seuls les dossiers
// vides créés à la main sont mémorisés à part.
const CLE_DOSSIERS = 'jealgo_dossiers';
const CLE_FERMES   = 'jealgo_dossiers_fermes';
let renommerEstDossier = false;

function lireTab(cle) {
  try { const v = JSON.parse(localStorage.getItem(cle) || '[]'); return Array.isArray(v) ? v : []; }
  catch (_) { return []; }
}
const getDossiers = () => lireTab(CLE_DOSSIERS);
const setDossiers = l => localStorage.setItem(CLE_DOSSIERS, JSON.stringify(l));
const getFermes   = () => lireTab(CLE_FERMES);
const setFermes   = l => localStorage.setItem(CLE_FERMES, JSON.stringify(l));
const sousDossier = (nom, dossier) => nom.startsWith(dossier + '/');

function nettoyerChemin(s) {
  const c = String(s).trim().replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/^\/+|\/+$/g, '');
  if (!c || c.split('/').some(p => p === '.' || p === '..')) return '';
  return c;
}

function construireArbre() {
  const racine = { dossiers: new Map(), fichiers: [] };
  const noeud = chemin => {
    let n = racine;
    for (const p of chemin.split('/')) {
      if (!n.dossiers.has(p)) n.dossiers.set(p, { dossiers: new Map(), fichiers: [] });
      n = n.dossiers.get(p);
    }
    return n;
  };
  for (const d of getDossiers()) noeud(d);
  for (const nom of getListe()) {
    const i = nom.lastIndexOf('/');
    (i < 0 ? racine : noeud(nom.slice(0, i))).fichiers.push(nom);
  }
  return racine;
}

function basculerDossier(d) {
  const f = getFermes();
  setFermes(f.includes(d) ? f.filter(x => x !== d) : [...f, d]);
  majPanneauFichiers();
}

function majPanneauFichiers() {
  fichListe.innerHTML = '';
  if (!getListe().length && !getDossiers().length) {
    const vide = document.createElement('div');
    vide.style.cssText = 'color:#555;font-size:11px;padding:16px 10px;text-align:center;line-height:1.8;';
    vide.textContent = 'Aucun fichier\nUtilise + Fichier ou + Dossier';
    fichListe.appendChild(vide);
    return;
  }
  const verrous = getVerrous(), fermes = getFermes();

  const dessiner = (n, chemin, prof) => {
    [...n.dossiers.keys()].sort((x, y) => x.localeCompare(y)).forEach(nomD => {
      const cd    = chemin ? chemin + '/' + nomD : nomD;
      const ferme = fermes.includes(cd);
      const item  = document.createElement('div');
      item.className = 'fich-item fich-dossier';
      item.style.paddingLeft = (10 + prof * 14) + 'px';

      const fl = document.createElement('span');
      fl.className = 'fich-fleche';
      fl.textContent = ferme ? '▸' : '▾';
      const ic = document.createElement('span');
      ic.className = 'fich-icone';
      ic.textContent = '📁';
      const nomEl = document.createElement('span');
      nomEl.className = 'fich-nom';
      nomEl.textContent = nomD;
      nomEl.title = 'Clic: replier/déplier  |  Double-clic: renommer';
      item.addEventListener('click', () => basculerDossier(cd));
      nomEl.addEventListener('dblclick', e => { e.stopPropagation(); demanderRenommerDossier(cd); });

      const plus = document.createElement('button');
      plus.className = 'fich-sup fich-plus';
      plus.textContent = '＋';
      plus.title = 'Nouveau fichier dans ce dossier';
      plus.addEventListener('click', e => { e.stopPropagation(); ouvrirPopupNouveau(false, cd); });
      const sup = document.createElement('button');
      sup.className = 'fich-sup';
      sup.textContent = '🗑';
      sup.addEventListener('click', e => { e.stopPropagation(); supprimerDossier(cd); });

      [fl, ic, nomEl, plus, sup].forEach(x => item.appendChild(x));
      fichListe.appendChild(item);
      if (!ferme) dessiner(n.dossiers.get(nomD), cd, prof + 1);
    });

    n.fichiers.forEach(nom => {
      const info = REGISTRE[getExtension(nom)] || REGISTRE['*'];
      const item = document.createElement('div');
      item.className = 'fich-item' + (nom === cheminFichier ? ' actif' : '');
      item.style.paddingLeft = (10 + prof * 14) + 'px';

      const icone = document.createElement('span');
      icone.className   = 'fich-icone';
      icone.textContent = info.icone;
      const nomEl = document.createElement('span');
      nomEl.className   = 'fich-nom';
      nomEl.textContent = nom.slice(nom.lastIndexOf('/') + 1);
      nomEl.title       = nom + '\nClic: ouvrir  |  Double-clic: renommer / déplacer';
      nomEl.addEventListener('click',    () => ouvrirFichier(nom));
      nomEl.addEventListener('dblclick', () => demanderRenommer(nom));
      const sup = document.createElement('button');
      sup.className   = 'fich-sup';
      sup.textContent = '🗑';
      sup.addEventListener('click', e => { e.stopPropagation(); supprimerFichier(nom); });

      item.appendChild(icone);
      item.appendChild(nomEl);
      if (verrous.includes(nom)) {
        const cad = document.createElement('span');
        cad.className   = 'fich-verrou';
        cad.textContent = '🔒';
        cad.title       = 'Lecture seule';
        item.appendChild(cad);
      }
      item.appendChild(sup);
      fichListe.appendChild(item);
    });
  };
  dessiner(construireArbre(), '', 0);
}

window.nouveauDossier = function() { ouvrirPopupDossier(''); };

function ouvrirPopupDossier(prefixe) {
  const input = document.getElementById('nouveau-input');
  const ok    = document.getElementById('nouveau-ok');
  input.value = prefixe ? prefixe + '/' : '';
  document.getElementById('nouveau-titre').textContent = 'Nouveau dossier';
  input.placeholder = 'mon_dossier  (ou  parent/sous_dossier)';
  ok.textContent = 'Créer';
  ok.onclick = () => {
    const c = nettoyerChemin(input.value);
    if (!c) { alert('Nom de dossier invalide'); return; }
    const l = getDossiers();
    if (!l.includes(c)) { l.push(c); setDossiers(l); }
    setFermes(getFermes().filter(f => f !== c && !sousDossier(c, f)));   // le dossier reste visible
    fermerPopup('overlay-nouveau');
    majPanneauFichiers();
  };
  document.getElementById('overlay-nouveau').classList.add('visible');
  setTimeout(() => input.focus(), 100);
}

function reinitialiserEditeur() {
  editeur.readOnly = false;
  editeur.value = '';
  titreFichier  = 'sans_titre.algo';
  cheminFichier = null;
  localStorage.removeItem(CLE_BROUILLON);
  localStorage.removeItem(CLE_TITRE);
  localStorage.removeItem(CLE_CHEMIN);
  chargerModule('.algo');
  majTout();
}

function supprimerDossier(d) {
  const fichiers = getListe().filter(n => sousDossier(n, d));
  const lectureSeule = fichiers.filter(n => estVerrouille(n)).length;
  if (!confirm('Supprimer le dossier « ' + d + ' » et ses ' + fichiers.length + ' fichier(s) ?' +
      (lectureSeule ? '\n🔒 ' + lectureSeule + ' fichier(s) sont en lecture seule.' : ''))) return;
  fichiers.forEach(n => localStorage.removeItem('jealgo_' + n));
  setListe(getListe().filter(n => !sousDossier(n, d)));
  setVerrous(getVerrous().filter(n => !sousDossier(n, d)));
  const dedans = x => x === d || sousDossier(x, d);
  setDossiers(getDossiers().filter(x => !dedans(x)));
  setFermes(getFermes().filter(x => !dedans(x)));
  if (cheminFichier && sousDossier(cheminFichier, d)) reinitialiserEditeur();
  majPanneauFichiers();
}

function demanderRenommerDossier(d) {
  renommerAncien = d;
  renommerEstDossier = true;
  const input = document.getElementById('renommer-input');
  input.value = d;
  document.getElementById('overlay-renommer').classList.add('visible');
  setTimeout(() => input.focus(), 100);
}

function renommerDossierEffectif(ancien, brut) {
  const nouveau = nettoyerChemin(brut);
  if (!nouveau) { alert('Nom de dossier invalide'); return; }
  if (nouveau === ancien) { fermerPopup('overlay-renommer'); return; }
  if (sousDossier(nouveau, ancien)) { alert('Impossible de déplacer un dossier dans lui-même'); return; }
  const liste   = getListe();
  const deplace = n => nouveau + n.slice(ancien.length);
  const touches = liste.filter(n => sousDossier(n, ancien));
  const conflits = touches.filter(n => liste.includes(deplace(n)));
  if (conflits.length) { alert('Ces fichiers existent déjà :\n' + conflits.map(deplace).join('\n')); return; }
  touches.forEach(n => {
    localStorage.setItem('jealgo_' + deplace(n), localStorage.getItem('jealgo_' + n) || '');
    localStorage.removeItem('jealgo_' + n);
  });
  setListe(liste.map(n => sousDossier(n, ancien) ? deplace(n) : n));
  setVerrous(getVerrous().map(n => sousDossier(n, ancien) ? deplace(n) : n));
  const mv = x => (x === ancien || sousDossier(x, ancien)) ? nouveau + x.slice(ancien.length) : x;
  setDossiers(getDossiers().map(mv));
  setFermes(getFermes().map(mv));
  if (cheminFichier && sousDossier(cheminFichier, ancien)) {
    cheminFichier = deplace(cheminFichier);
    titreFichier  = cheminFichier;
    sauvegarderBrouillon();
    appliquerVerrou();
  }
  fermerPopup('overlay-renommer');
  majPanneauFichiers();
  majStatut();
}

// ── IMPORT D'UN DOSSIER ──
const importDossierInput = document.getElementById('import-dossier-input');
window.importerDossier = function() { importDossierInput.click(); };

importDossierInput.addEventListener('change', async e => {
  const choisis = Array.from(e.target.files || []);
  importDossierInput.value = '';
  if (!choisis.length) return;
  let lus = [], ignores = 0;
  for (const f of choisis) {
    // sans chemin relatif (téléphone) : tout va dans un dossier « import »
    const chemin = nettoyerChemin(f.webkitRelativePath || ('import/' + f.name));
    if (!chemin || chemin.split('/').some(p => p.startsWith('.')) || f.size > 1048576) { ignores++; continue; }
    const txt = await f.text();
    if (txt.includes('\u0000') || txt.includes('\uFFFD')) { ignores++; continue; }   // binaire
    lus.push([chemin, txt]);
  }
  const liste = getListe();
  const existants = lus.filter(([c]) => liste.includes(c)).length;
  if (existants && !confirm(existants + ' fichier(s) existent déjà. Les remplacer ?')) {
    lus = lus.filter(([c]) => !liste.includes(c));
  }
  let ecrits = 0;
  try {
    for (const [c, txt] of lus) {
      localStorage.setItem('jealgo_' + c, txt);
      if (!liste.includes(c)) liste.push(c);
      ecrits++;
    }
  } catch (_) {
    alert('Espace de stockage du navigateur plein : import interrompu.');
  }
  setListe(liste);
  if (!panneauFichOuvert) toggleFichiers();
  majPanneauFichiers();
  statut.textContent = '📁 ' + ecrits + ' fichier(s) importé(s)' + (ignores ? ' — ' + ignores + ' ignoré(s) (binaires, cachés ou trop gros)' : '');
  setTimeout(majStatut, 4000);
});

function sauverFichierSilencieux(nom) {
  if (!nom) return;
  localStorage.setItem('jealgo_' + nom, editeur.value);
  const liste = getListe();
  if (!liste.includes(nom)) { liste.push(nom); setListe(liste); majPanneauFichiers(); }
}

function sauverFichierActuel() {
  if (!cheminFichier) ouvrirPopupNouveau(true);
  else {
    sauverFichierSilencieux(cheminFichier);
    statut.textContent = '✓ Sauvegardé : ' + cheminFichier;
    setTimeout(majStatut, 1500);
  }
}

async function ouvrirFichier(nom) {
  const contenu = localStorage.getItem('jealgo_' + nom);
  if (contenu === null) { alert('Fichier introuvable : ' + nom); return; }
  editeur.value = contenu;
  titreFichier  = nom;
  cheminFichier = nom;
  historique = [editeur.value]; futur = [];
  await chargerModule(getExtension(nom));
  majTout();
  majPanneauFichiers();
}

function supprimerFichier(nom) {
  if (estVerrouille(nom) &&
      !confirm('🔒 ' + nom + ' est en lecture seule. Le supprimer quand même ?')) return;
  if (!confirm('Supprimer ' + nom + ' ?')) return;
  localStorage.removeItem('jealgo_' + nom);
  const liste = getListe().filter(n => n !== nom);
  setListe(liste);
  setVerrous(getVerrous().filter(n => n !== nom));
  if (cheminFichier === nom) {
    editeur.readOnly = false;
    editeur.value = '';
    titreFichier  = 'sans_titre.algo';
    cheminFichier = null;
    localStorage.removeItem(CLE_BROUILLON);
    localStorage.removeItem(CLE_TITRE);
    localStorage.removeItem(CLE_CHEMIN);
    chargerModule('.algo');
    majTout();
  }
  majPanneauFichiers();
}

function demanderRenommer(nom) {
  renommerAncien = nom;
  renommerEstDossier = false;
  const input = document.getElementById('renommer-input');
  input.value = nom;
  document.getElementById('overlay-renommer').classList.add('visible');
  setTimeout(() => input.focus(), 100);
}

document.getElementById('renommer-ok').addEventListener('click', async () => {
  let nouveau = document.getElementById('renommer-input').value.trim();
  if (!nouveau) return;
  if (renommerEstDossier) { renommerDossierEffectif(renommerAncien, nouveau); return; }
  nouveau = nettoyerChemin(nouveau);
  if (!nouveau) { alert('Nom invalide'); return; }
  if (nouveau === renommerAncien) { fermerPopup('overlay-renommer'); return; }
  const contenu = localStorage.getItem('jealgo_' + renommerAncien) || '';
  localStorage.setItem('jealgo_' + nouveau, contenu);
  localStorage.removeItem('jealgo_' + renommerAncien);
  const liste = getListe().map(n => n === renommerAncien ? nouveau : n);
  setListe(liste);
  // le verrou suit le fichier renommé
  setVerrous(getVerrous().map(n => n === renommerAncien ? nouveau : n));
  if (cheminFichier === renommerAncien) {
    titreFichier  = nouveau;
    cheminFichier = nouveau;
    await chargerModule(getExtension(nouveau));
    sauvegarderBrouillon();
    appliquerVerrou();
  }
  fermerPopup('overlay-renommer');
  majPanneauFichiers();
  majStatut();
});

window.nouveauFichier = function() { ouvrirPopupNouveau(false); };

function ouvrirPopupNouveau(estSauvegarde, prefixe = '') {
  const input = document.getElementById('nouveau-input');
  const ok    = document.getElementById('nouveau-ok');
  const titre = document.getElementById('nouveau-titre');
  input.value       = prefixe ? prefixe + '/' : '';
  titre.textContent = estSauvegarde ? 'Enregistrer sous' : 'Nouveau fichier';
  input.placeholder = estSauvegarde ? titreFichier : 'mon_fichier.algo';
  ok.textContent    = estSauvegarde ? 'Enregistrer' : 'Créer';
  ok.onclick = async () => {
    let nom = input.value.trim();
    if (nom.endsWith('/')) nom += 'sans_titre.algo';
    nom = nettoyerChemin(nom) || (estSauvegarde ? titreFichier : 'sans_titre.algo');
    if (!estSauvegarde) {
      if (editeur.value && !cheminFichier && !confirm('Créer un nouveau fichier ? Le travail actuel sera perdu.')) {
        fermerPopup('overlay-nouveau'); return;
      }
      editeur.readOnly = false;
      editeur.value = '';
      historique = [editeur.value]; futur = [];
    }
    localStorage.setItem('jealgo_' + nom, editeur.value);
    const liste = getListe();
    if (!liste.includes(nom)) { liste.push(nom); setListe(liste); }
    titreFichier  = nom;
    cheminFichier = nom;
    await chargerModule(getExtension(nom));
    sauvegarderBrouillon();
    fermerPopup('overlay-nouveau');
    majTout();
    majPanneauFichiers();
  };
  document.getElementById('overlay-nouveau').classList.add('visible');
  setTimeout(() => input.focus(), 100);
}

// ── IMPORT / EXPORT ──
window.importerFichier = function() { importInput.click(); };

importInput.addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async ev => {
    editeur.readOnly = false;
    editeur.value = ev.target.result;
    const nom = file.name;
    titreFichier  = nom;
    cheminFichier = nom;
    historique = [editeur.value]; futur = [];
    await chargerModule(getExtension(nom));
    sauverFichierSilencieux(nom);
    majTout();
    majPanneauFichiers();
  };
  reader.readAsText(file);
  importInput.value = '';
});

window.exporterFichier = function() {
  const nom  = cheminFichier || titreFichier || 'sans_titre.algo';
  const blob = new Blob([editeur.value], { type:'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = nom.slice(nom.lastIndexOf('/') + 1); a.click();
  URL.revokeObjectURL(url);
};

// ── SIGNALER UN BUG ──
// BUG_ENDPOINT : script Google qui reçoit les signalements (e-mail + copie GitHub).
// Vide = le bouton « Envoyer » ouvre simplement l'application e-mail.
const BUG_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzExZaf1tNxDc3M4SpOhYk63hMwoWod63VETHJtls2GjdWoAux7v8uSVVkwoizps-zdMQ/exec';
const BUG_EMAIL    = 'sasoricfa7@gmail.com';
const VERSION_APP  = '2026-12-31';

let derniereErreurJS = '';
window.addEventListener('error', e => { derniereErreurJS = (e.message || '') + (e.lineno ? ' (ligne ' + e.lineno + ')' : ''); });
window.addEventListener('unhandledrejection', e => { derniereErreurJS = 'Promesse rejetée : ' + ((e.reason && e.reason.message) || e.reason); });

function rapportBug(maxCode) {
  const desc    = document.getElementById('bug-texte').value.trim();
  const joindre = document.getElementById('bug-joindre').checked && maxCode > 0;
  const res     = document.getElementById('resultat-contenu').textContent || '';
  const l = ['### Description', desc || '(non précisée)', '', '### Contexte',
    '- JeAlgo : ' + VERSION_APP,
    '- Navigateur : ' + navigator.userAgent,
    '- Écran : ' + innerWidth + 'x' + innerHeight,
    '- Fichier : ' + titreFichier + ' (' + (moduleActif ? moduleActif.nom : '?') + ')',
    '- Ligne en erreur : ' + (ligneErreur || 'aucune')];
  if (derniereErreurJS) l.push('- Erreur du navigateur : ' + derniereErreurJS);
  if (document.getElementById('bug-joindre').checked && !joindre) l.push('- (code non joint : trop long)');
  if (joindre) {
    const code = editeur.value;
    l.push('', '### Code', '```', code.slice(0, maxCode) + (code.length > maxCode ? '\n[… tronqué]' : ''), '```');
    if (res.trim()) l.push('', '### Résultat affiché', '```', res.slice(0, Math.min(1500, maxCode)), '```');
  }
  return l.join('\n');
}

// ── File d'attente (hors connexion) ──
// Sans connexion, le signalement est gardé dans IndexedDB. Le service worker l'envoie dès que
// le navigateur est en ligne, même si JeAlgo est fermé (Chrome, Edge, Brave). Sinon, JeAlgo
// l'envoie à sa prochaine ouverture.
function baseFile() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('jealgo-signalements', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('file', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror   = () => ko(r.error);
  });
}

async function mettreEnFile(rapport) {
  const base = await baseFile();
  await new Promise((ok, ko) => {
    const t = base.transaction('file', 'readwrite');
    t.objectStore('file').put({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), url: BUG_ENDPOINT, rapport });
    t.oncomplete = ok;
    t.onerror = () => ko(t.error);
  });
  base.close();
  try {
    const reg = await navigator.serviceWorker.ready;
    if ('sync' in reg) await reg.sync.register('envoi-signalements');
  } catch (_) {}
}

async function viderFile() {
  let base;
  try { base = await baseFile(); } catch (_) { return; }
  const tous = await new Promise(ok => {
    const q = base.transaction('file').objectStore('file').getAll();
    q.onsuccess = () => ok(q.result);
    q.onerror   = () => ok([]);
  });
  for (const it of tous) {
    // on retire l'élément avant l'envoi : jamais d'envoi en double (page + service worker)
    const pris = await new Promise(ok => {
      const t = base.transaction('file', 'readwrite'), s = t.objectStore('file'), g = s.get(it.id);
      g.onsuccess = () => { if (g.result) s.delete(it.id); ok(!!g.result); };
      g.onerror   = () => ok(false);
    });
    if (!pris) continue;
    try {
      await fetch(it.url, { method: 'POST', mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ rapport: it.rapport }) });
    } catch (_) {
      await new Promise(ok => { const t = base.transaction('file', 'readwrite'); t.objectStore('file').put(it); t.oncomplete = ok; t.onerror = ok; });
    }
  }
  base.close();
}
window.addEventListener('online', viderFile);
setTimeout(viderFile, 4000);

window.ouvrirSignalement = function() {
  document.getElementById('overlay-bug').classList.add('visible');
  setTimeout(() => document.getElementById('bug-texte').focus(), 100);
};

// e-mail : premier rapport dont l'adresse reste assez courte
window.signalerEmail = function() {
  for (const max of [3000, 1200, 400, 0]) {
    const url = 'mailto:' + BUG_EMAIL + '?subject=' + encodeURIComponent('Bug JeAlgo') +
                '&body=' + encodeURIComponent(rapportBug(max));
    if (url.length <= 7000 || max === 0) { window.location.href = url; return; }
  }
};

// envoi direct, sans compte : le script Google envoie l'e-mail et classe une copie sur GitHub
window.envoyerSignalement = async function() {
  if (!BUG_ENDPOINT) { signalerEmail(); return; }
  const bouton = document.getElementById('bug-envoyer');
  bouton.disabled = true;
  bouton.textContent = '⏳ Envoi…';
  const rapport = rapportBug(6000);
  let message;
  try {
    try {
      if (!navigator.onLine) throw new Error('hors ligne');
      await fetch(BUG_ENDPOINT, { method: 'POST', mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ rapport }) });
      message = '✅ Signalement envoyé, merci !';
    } catch (_) {
      await mettreEnFile(rapport);
      message = '📨 Pas de connexion : signalement gardé, il partira dès que le navigateur sera en ligne';
    }
    document.getElementById('bug-texte').value = '';
    fermerPopup('overlay-bug');
    statut.textContent = message;
    setTimeout(majStatut, 6000);
  } catch (_) {
    alert('Envoi et sauvegarde impossibles. Utilise « Copier le rapport » et colle-le dans un message.');
  } finally {
    bouton.disabled = false;
    bouton.textContent = '📨 Envoyer le signalement';
  }
};

window.copierSignalement = async function() {
  const texte = rapportBug(100000);
  try { await navigator.clipboard.writeText(texte); }
  catch (_) {
    const t = document.createElement('textarea');
    t.value = texte; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (__) {}
    t.remove();
  }
  fermerPopup('overlay-bug');
  statut.textContent = '📋 Rapport copié : colle-le dans un message';
  setTimeout(majStatut, 3500);
};

// ── POPUPS ──
window.fermerPopup = function(id) {
  document.getElementById(id).classList.remove('visible');
};

document.getElementById('overlay-renommer').addEventListener('click', e => {
  if (e.target === e.currentTarget) fermerPopup('overlay-renommer');
});
document.getElementById('overlay-nouveau').addEventListener('click', e => {
  if (e.target === e.currentTarget) fermerPopup('overlay-nouveau');
});
document.getElementById('renommer-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('renommer-ok').click();
});
document.getElementById('nouveau-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('nouveau-ok').click();
});

// ── INIT ──
await restaurerBrouillon();
historique = [editeur.value]; futur = [];
majTout();
majPanneauFichiers();

// Arrivée depuis la documentation (bouton « ▶ Exécuter ») : le programme se lance tout seul
if (localStorage.getItem('jealgo_autoexec') === '1') {
  localStorage.removeItem('jealgo_autoexec');
  executer();
}
