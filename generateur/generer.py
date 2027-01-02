#!/usr/bin/env python3
# Générateur de la doc EVA (v0.0.0-PreAlpha). Exécute CHAQUE programme sur le vrai tag et copie la vraie sortie.
# Usage : python3 generer.py [--eva /tmp/v0] [--out doc]
import re, sys, os, json, html, hashlib, subprocess, tempfile, unicodedata, shutil
from pathlib import Path
ICI = Path(__file__).parent
EVA = Path(os.environ.get('EVA_DIR', '/tmp/v0'))
SORTIE = ICI / 'doc'
DATE_MAJ = '2 janvier 2027'
PLAYLIST_COURS = 'https://www.youtube.com/playlist?list=PLZpzLuUp9qXx-phfDlwd2dKFgooeg6nHM'
PLAYLIST_EXOS = 'https://www.youtube.com/playlist?list=PLZpzLuUp9qXxUmAReVaGJhz_DmTCZ5FVV'
ISSUES = 'https://github.com/sasoricfa7-coder/Jealgo/issues'
for i, a in enumerate(sys.argv):
    if a == '--eva': EVA = Path(sys.argv[i + 1])
    if a == '--out': SORTIE = Path(sys.argv[i + 1])

# (num, slug, titre, section, id_video, duree, titre_video)
S1, S2, S3, S4, S5, S6 = 'Les bases', 'Les expressions', 'Les choix', 'Les boucles', 'Tableaux et sous-programmes', 'Pour finir'
PLAN = [
 (1,'01_algorithme',"Qu'est-ce qu'un algorithme ?",S1,'noK6zZ6QMiM','5:16',"Algorithme #1 : Qu'est-ce qu'un algorithme ?"),
 (2,'02_variable_constante','Variable et constante',S1,'cEK4cPTP5qE','9:51','Algorithme #2 : Notion de variable et de constante'),
 (3,'03_declaration','Déclarer variables et constantes',S1,'Imjce0MKqYQ','7:51','Algorithme #3 : Déclaration des variables et des constantes'),
 (4,'04_affectation',"L'affectation",S1,'EnshO5W3tns','9:51',"Algorithme #4 : Affectation d'une valeur à une variable"),
 (5,'05_ecrire_lire','Écrire et Lire',S1,'Ai8TmJbU6eY','15:42','Algorithme #5 : Ecrire - Lire'),
 (6,'06_structure','Structure générale',S1,'s8WETAHqTuk','9:04',"Algorithme #6 : Structure générale d'un algorithme"),
 (7,'07_arithmetique','Les expressions arithmétiques',S2,'bT2iYWK-EG8','6:04','Algorithme #7 : Expressions arithmétiques'),
 (8,'08_comparaisons','Les comparaisons',S2,'AKI9pmKkUuA','5:52','Algorithme #8 : Expressions de comparaisons'),
 (9,'09_logiques','Les expressions logiques',S2,'jVyujw_P_Rg','9:01','Algorithme #9 : Expressions logiques'),
 (10,'10_commentaires','Les commentaires',S2,'aq-YhwDcV44','4:15','Algorithme #10 : Les commentaires'),
 (11,'11_si_simple','La structure Si simple',S3,'6-vJ8lI0A9M','8:42','Algorithme #11 : Structure conditionnelle simple : Si ... Alors ... Fin Si'),
 (12,'12_si_sinon','Si … Sinon',S3,'n5eN0YzJhrk','5:19','Algorithme #12 : Structure conditionnelle alternative : Si ... Alors ... Sinon ... Fin Si'),
 (13,'13_si_imbrique','Si imbriqué',S3,'tsyNZUf_avw','8:34','Algorithme #13 : Structure alternative SI imbriquée (plus de deux choix)'),
 (14,'14_cas','La structure Cas',S3,'_JAlZvvPkRw','7:38','Algorithme #14 : Structure à choix multiples : Cas'),
 (15,'15_pour','La boucle Pour',S4,'_l4wLQb5rnk','15:02','Algorithme #15 : La boucle Pour ... | Structures répétitives'),
 (16,'16_tant_que','La boucle Tant que',S4,'943sRoeloXs','13:13','Algorithme #16 : La boucle Tant que ... | Structures répétitives'),
 (17,'17_repeter','La boucle Répéter … Jusqu’à',S4,'SXDfvR7BXmE','15:36','Algorithme #17 : La boucle Répéter ... Jusqu’à ... | Structures répétitives'),
 (18,'18_tableaux_1d','Les tableaux (1 dimension)',S5,'WwY4GrwOcfM','32:10','Algorithme #18 : Tableaux'),
 (19,'19_fonctions','Les fonctions',S5,'2TkXfn2UOMc','28:43','Algorithme #19 : Fonctions et Procédures'),
 (20,'20_procedures','Les procédures',S5,'2TkXfn2UOMc','28:43','Algorithme #19 : Fonctions et Procédures'),
 (21,'21_tableaux_2d','Les tableaux à deux dimensions',S5,'3dGQLve08pk','31:14','Algorithme #20 : Tableaux à deux dimensions (Matrices)'),
 (22,'22_recursivite','La récursivité',S5,'alwjlc52Mbg','24:35','Algorithme 21 : Récursivité - Calcul récursif de factorielle et des termes de la suite de Fibonacci'),
 (23,'23_perimetre',"Le périmètre d'EVA",S6,'IHdf13wRhO0','','Algorithme 22 : Complexité d\'un algorithme O(1), O(log n), O(n), O(n log n), O(2^n), O(n!)'),
]
PAR_NUM = {p[0]: p for p in PLAN}
def lien_video(p): return f'https://www.youtube.com/watch?v={p[4]}&list=PLZpzLuUp9qXx-phfDlwd2dKFgooeg6nHM'

# ───────── coloration ─────────
def norm(s): return unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()
KW = set('algorithme algorithmes variables variable constantes constante debut fin si alors sinon pour pas faire tant que repeter cas vaut fonction procedure retourne tableau et ou non div mod'.split())
TYPES = set('entier entiers reel reels booleen booleens chaine chaines caractere caracteres'.split())
BOOL = {'vrai', 'faux'}
FN = {'ecrire', 'lire', 'racine'}
TOK = re.compile(r"""(?P<com>%[^%]*(?:%|$))|(?P<str>"[^"\n]*"?)|(?P<word>[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_0-9]*(?:'[A-Za-zÀ-ÿ])?)|(?P<chr>'[^'\n]*'?)|(?P<num>\d+(?:\.\d+)?)|(?P<arrow>←|<--)|(?P<op><>|<=|>=|[-+*/^=<>])|(?P<nl>\n)|(?P<other>.)""", re.S)
def colorer(code):
    out, pour = [], False
    for m in TOK.finditer(code):
        k, t = m.lastgroup, m.group()
        e = html.escape(t)
        if k == 'com': out.append(f'<span class="com">{e}</span>')
        elif k in ('str', 'chr'): out.append(f'<span class="str">{e}</span>')
        elif k == 'num': out.append(f'<span class="num">{e}</span>')
        elif k in ('op', 'arrow'): out.append(f'<span class="op">{e}</span>')
        elif k == 'nl': pour = False; out.append(e)
        elif k == 'word':
            n = norm(t)
            if n == 'pour': pour = True
            if n in BOOL: out.append(f'<span class="num">{e}</span>')
            elif n in KW or n.startswith("jusqu'") or (pour and n == 'a'): out.append(f'<span class="kw">{e}</span>')
            elif n in TYPES: out.append(f'<span class="type">{e}</span>')
            elif n in FN: out.append(f'<span class="fn">{e}</span>')
            else: out.append(e)
        else: out.append(e)
    return ''.join(out)

# ───────── exécution sur le vrai tag ─────────
CACHE_F = ICI / '.cache_exec.json'
CACHE = json.loads(CACHE_F.read_text()) if CACHE_F.exists() else {}
ANSI = re.compile(r'\x1b\[[0-9;]*m')
def executer(code, entree):
    cle = hashlib.sha1((code + '\x00' + entree).encode()).hexdigest()
    if cle in CACHE: return CACHE[cle]
    with tempfile.TemporaryDirectory() as d:
        p = Path(d) / 'prog.algo'; p.write_text(code, encoding='utf-8')
        r = subprocess.run([sys.executable, str(EVA / 'EVANA' / 'main.py'), str(p)], input=entree, capture_output=True, text=True, cwd=str(EVA), timeout=30)
    txt = ANSI.sub('', r.stdout + r.stderr)
    lignes = txt.lstrip('\n').split('\n')
    if lignes and lignes[0].startswith('==='): lignes = lignes[1:]
    txt = '\n'.join(lignes).strip('\n')
    res = {'texte': txt, 'erreur': 'Erreur grave' in txt}
    CACHE[cle] = res; CACHE_F.write_text(json.dumps(CACHE, ensure_ascii=False))
    return res

# ───────── markup → blocs ─────────
def inline(s):
    parts = s.split('`'); o = []
    for i, x in enumerate(parts):
        if i % 2: o.append(f'<code>{html.escape(x)}</code>')
        else: o.append(re.sub(r'(?<![*\w])\*(?!\*)([^*]+?)\*(?![*\w])', r'<em>\1</em>', re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', html.escape(x))))
    return ''.join(o)
def plain(s): return re.sub(r'[`*]', '', s)

class Page:
    def __init__(self, num, texte):
        self.p = PAR_NUM[num]; self.lignes = texte.split('\n'); self.i = 0
        self.titres = []; self.texte = []; self.nb_code = 0; self.nb_exo = 0; self.nb_libre = 0
    def erreur(self, msg): sys.exit(f'❌ {self.p[1]} : {msg}')
    def blocs(self, fin=None):
        h = []
        while self.i < len(self.lignes):
            l = self.lignes[self.i]; s = l.strip()
            if fin and s == fin:
                if fin != '@reponse': self.i += 1
                return ''.join(h)
            if not s: self.i += 1; continue
            if s.startswith('@code'): h.append(self.code(s))
            elif s.startswith('@probleme'): h.append(self.encadre('probleme', '😤 Le cas qui coince', fin_='@/probleme'))
            elif s.startswith('@miracle'): h.append(self.encadre('miracle', '🤩 La solution miracle', fin_='@/miracle'))
            elif s.startswith('@astuce'): h.append(self.encadre('astuce', '💡 À savoir', fin_='@/astuce'))
            elif s.startswith('@attention'): h.append(self.encadre('attention', '⚠️ Attention', fin_='@/attention'))
            elif s.startswith('@exo '): h.append(self.exo(s[5:].strip(), libre=False))
            elif s.startswith('@libre '): h.append(self.exo(s[7:].strip(), libre=True))
            elif s.startswith('## ') or s.startswith('### '):
                niv = 2 if s.startswith('## ') else 3; t = s[niv + 1:].strip(); self.i += 1
                idt = re.sub(r'[^a-z0-9]+', '-', norm(plain(t))).strip('-')
                if niv == 2: self.titres.append({'id': idt, 't': plain(t)})
                self.texte.append(plain(t)); h.append(f'<h{niv} id="{idt}">{inline(t)}<a class="ancre" href="#{idt}">#</a></h{niv}>')
            elif s.startswith('- '):
                it = []
                while self.i < len(self.lignes) and self.lignes[self.i].strip().startswith('- '):
                    t = self.lignes[self.i].strip()[2:]; self.texte.append(plain(t)); it.append(f'<li>{inline(t)}</li>'); self.i += 1
                h.append('<ul>' + ''.join(it) + '</ul>')
            elif s.startswith('|'):
                rows = []
                while self.i < len(self.lignes) and self.lignes[self.i].strip().startswith('|'):
                    rows.append([c.strip() for c in self.lignes[self.i].strip().strip('|').split('|')]); self.i += 1
                t = '<table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in rows[0]) + '</tr></thead><tbody>'
                for r in rows[2:]: t += '<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>'
                for r in rows: self.texte.append(' '.join(plain(c) for c in r))
                h.append(t + '</tbody></table>')
            else:
                par = []
                while self.i < len(self.lignes) and self.lignes[self.i].strip() and not self.lignes[self.i].strip().startswith(('@', '## ', '- ', '|')):
                    par.append(self.lignes[self.i].strip()); self.i += 1
                t = ' '.join(par); self.texte.append(plain(t)); h.append(f'<p>{inline(t)}</p>')
        if fin: self.erreur(f'{fin} manquant')
        return ''.join(h)
    def encadre(self, cls, titre, fin_):
        self.i += 1
        return f'<div class="encadre {cls}"><div class="titre">{titre}</div>{self.blocs(fin_)}</div>'
    def code(self, ligne):
        opts = ligne[5:].strip(); self.i += 1; corps = []
        while self.lignes[self.i].strip() != '@/code': corps.append(self.lignes[self.i]); self.i += 1
        self.i += 1
        code = '\n'.join(corps).strip('\n')
        fragment = 'fragment' in opts.split(); attend_err = 'erreur' in opts.split()
        titre = re.search(r'titre="([^"]*)"', opts); titre = titre.group(1) if titre else ''
        entrees = re.findall(r'entree=(\S*)', opts) or ([] if fragment else [''])
        self.nb_code += 1; fichier = f'{self.p[1]}_{self.nb_code:02d}.algo'
        sorties = ''
        if not fragment:
            for e in entrees:
                ent = e.replace('|', '\n') + ('\n' if e else '')
                r = executer(code, ent)
                if r['erreur'] != attend_err:
                    self.erreur(f'programme #{self.nb_code} : {"erreur attendue mais le programme marche" if attend_err else "erreur inattendue"}\n{code}\n--- sortie ---\n{r["texte"]}')
                cote = f'<div class="tape">⌨ Tu tapes : <code>{html.escape(e.replace("|", "   "))}</code></div>' if e else ''
                if r['erreur']:
                    sorties += f'<div class="sortie err"><div class="tete">🚫 Ce que EVA répond (vrai message)</div><pre>{html.escape(r["texte"])}</pre></div>'
                else:
                    sorties += f'<div class="sortie"><div class="tete">✅ Résultat</div>{cote}<pre>{html.escape(r["texte"])}</pre></div>'
        barre = f'<span>{html.escape(titre) or ("Exemple" if not fragment else "Forme à retenir")}</span><span class="sp"></span><button class="copier" type="button">Copier</button>'
        if not fragment and not attend_err: barre += '<button class="run" type="button" title="Ouvre le programme dans JeAlgo">▶ Exécuter</button>'
        return f'<div class="bloc" data-fichier="{fichier}"><div class="barre">{barre}</div><pre class="code">{colorer(code)}</pre>{sorties}</div>'
    def exo(self, titre, libre):
        self.i += 1
        if libre: self.nb_libre += 1; n = self.nb_libre
        else: self.nb_exo += 1; n = self.nb_exo
        self.texte.append(plain(titre))
        enonce = self.blocs('@/libre' if libre else '@reponse')
        if libre:
            return f'<div class="exo libre"><div class="titre"><span class="num">{n}</span>{inline(titre)}</div>{enonce}</div>'
        self.i += 1  # saute @reponse
        corr = self.blocs('@/exo')
        return f'<div class="exo"><div class="titre"><span class="num">{n}</span>{inline(titre)}</div>{enonce}<details class="correction"><summary>👀 Voir la correction</summary>{corr}</details></div>'

def chaine_nav(num):
    prev = PAR_NUM.get(num - 1); suiv = PAR_NUM.get(num + 1)
    def cellule(p, cls, sens):
        if not p: return '<span></span>'
        if not (SORTIE / (p[1] + '.html')).exists() and p[1] not in A_CONSTRUIRE: return f'<span class="{cls}"><small>{sens}</small>{html.escape(p[2])} (bientôt)</span>'
        return f'<a class="{cls}" href="{p[1]}.html"><small>{sens}</small>{html.escape(p[2])}</a>'
    return f'<div class="pn">{cellule(prev, "prec", "← Précédent")}{cellule(suiv, "suiv", "Suivant →")}</div>'

def menu(courant, existants):
    h = '<a class="accueil' + (' courant' if courant == 0 else '') + '" href="index.html">🏠 Accueil</a>'
    for sec in dict.fromkeys(p[3] for p in PLAN):
        h += f'<details open><summary>{html.escape(sec)}</summary>'
        for p in PLAN:
            if p[3] != sec: continue
            if p[1] in existants: h += f'<a href="{p[1]}.html"' + (' class="courant"' if p[0] == courant else '') + f'>{p[0]:02d} · {html.escape(p[2])}</a>'
            else: h += f'<span class="bientot">{p[0]:02d} · {html.escape(p[2])}</span>'
        h += '</details>'
    return h

def gabarit(titre, corps, courant, existants, toc=''):
    return f'''<!DOCTYPE html>
<html lang="fr" data-theme="sombre"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(titre)} — Doc EVA</title>
<script>try{{document.documentElement.setAttribute('data-theme',localStorage.getItem('jealgo_theme')==='clair'?'clair':'sombre')}}catch(e){{}}</script>
<link rel="icon" href="data:,"><link rel="stylesheet" href="style.css"><script src="recherche.js"></script><script src="doc.js"></script></head><body>
<div id="haut"><button id="burger" aria-label="Menu">☰</button><a class="logo" href="index.html" style="text-decoration:none">EVA <b>docs</b></a><span class="ver">v0.0.0-PreAlpha</span><span class="sp"></span>
<button class="bouton-haut" id="btn-search" type="button">🔎 <span>Rechercher…</span> <kbd>Ctrl K</kbd></button>
<button class="bouton-haut" id="btn-theme" type="button">☀ Clair</button><a class="bouton-haut" href="../index.html">← JeAlgo</a></div>
<nav id="menu">{menu(courant, existants)}</nav>
<div id="page"><article>{corps}</article>{toc}</div>
<div id="recherche"><div class="boite"><input id="champ" placeholder="Rechercher dans la documentation…" autocomplete="off"><div id="resultats"></div></div></div>
</body></html>'''

A_CONSTRUIRE = set()
def main():
    SORTIE.mkdir(parents=True, exist_ok=True)
    shutil.copy(ICI / 'assets/style.css', SORTIE / 'style.css'); shutil.copy(ICI / 'assets/doc.js', SORTIE / 'doc.js')
    pages = {}
    for f in sorted((ICI / 'pages').glob('*.txt')):
        num = int(f.name[:2]); pg = Page(num, f.read_text(encoding='utf-8')); pages[num] = (pg, pg.blocs())
    existants = {PAR_NUM[n][1] for n in pages}
    index = []
    for num, (pg, corps) in pages.items():
        p = pg.p
        if pg.nb_exo and pg.nb_exo < 4: sys.exit(f'❌ {p[1]} : seulement {pg.nb_exo} exercice(s) corrigé(s) (minimum 4)')
        if pg.nb_libre != 3: sys.exit(f'❌ {p[1]} : {pg.nb_libre} exercice(s) libre(s) (il en faut 3)')
        duree = f' · {p[5]}' if p[5] else ''
        video = f'<div class="video"><span class="ic">🎥</span><div><small>Le cours d\'Hassan EL BAHI sur ce sujet{duree}</small><a href="{lien_video(p)}" target="_blank" rel="noopener">{html.escape(p[6])}</a><small>Le cours complet est la référence : cette page te montre comment l\'écrire et l\'exécuter dans EVA.</small></div></div>'
        toc = '<aside id="toc"><b>Sur cette page</b>' + ''.join(f'<a href="#{h["id"]}">{html.escape(h["t"])}</a>' for h in pg.titres) + '</aside>'
        tete = f'<div class="fil">{html.escape(p[3])} › {p[0]:02d}</div><h1>{html.escape(p[2])}</h1>{video}'
        pied = f'{chaine_nav(num)}<div class="pied"><span>Dernière mise à jour : {DATE_MAJ} · EVA v0.0.0-PreAlpha</span><a href="{ISSUES}" target="_blank" rel="noopener">✏️ Signaler une erreur sur cette page</a></div>'
        (SORTIE / (p[1] + '.html')).write_text(gabarit(p[2], tete + corps + pied, num, existants, toc), encoding='utf-8')
        index.append({'slug': p[1], 'titre': p[2], 'section': p[3], 'titres': pg.titres, 'texte': ' '.join(pg.texte)})
    idx = SORTIE / 'index.html'
    accueil = (ICI / 'pages' / 'index.html.fragment').read_text(encoding='utf-8')
    lignes = ''
    for sec in dict.fromkeys(p[3] for p in PLAN):
        lignes += f'<h3>{html.escape(sec)}</h3><ul>'
        for p in PLAN:
            if p[3] == sec: lignes += f'<li>' + (f'<a href="{p[1]}.html">{p[0]:02d} · {html.escape(p[2])}</a>' if p[1] in existants else f'<span style="opacity:.5">{p[0]:02d} · {html.escape(p[2])} (bientôt)</span>') + '</li>'
        lignes += '</ul>'
    accueil = accueil.replace('{{PLAN}}', lignes).replace('{{PLAYLIST_COURS}}', PLAYLIST_COURS).replace('{{PLAYLIST_EXOS}}', PLAYLIST_EXOS)
    pied = f'<div class="pied"><span>Dernière mise à jour : {DATE_MAJ} · EVA v0.0.0-PreAlpha</span><a href="{ISSUES}" target="_blank" rel="noopener">✏️ Signaler une erreur</a></div>'
    idx.write_text(gabarit('Accueil', accueil + pied, 0, existants), encoding='utf-8')
    (SORTIE / 'recherche.js').write_text('window.DOC_INDEX=' + json.dumps(index, ensure_ascii=False) + ';', encoding='utf-8')
    fichiers = sorted(f.name for f in SORTIE.iterdir() if f.suffix in ('.html', '.css', '.js'))
    (ICI / 'liste_sw.txt').write_text(',\n'.join(f"  'doc/{n}'" for n in fichiers) + '\n', encoding='utf-8')
    print(f'✅ {len(pages)} page(s) générée(s) dans {SORTIE} — tous les programmes ont été exécutés sur {EVA}')
if __name__ == '__main__': main()
