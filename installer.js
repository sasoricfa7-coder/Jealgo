// SPDX-License-Identifier: AGPL-3.0-or-later
// JeAlgo — Copyright (C) 2026 Sasori
// Logiciel libre : redistribuable et modifiable selon la GNU Affero General
// Public License version 3, ou (à votre choix) toute version ultérieure. Voir LICENSE.

// ── BOUTON INSTALLER (PWA) — rangé dans le menu ⋯ ──
(function () {
  let evt = null;
  let bt = null;
  const installee = () =>
    matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  function etat(actif, texte) {
    if (!bt) return;
    bt.textContent = texte;
    bt.style.opacity = actif ? '1' : '.45';
  }

  // ── Bandeau d'installation proposé une seule fois, à la 1re visite ──
  const CLE_PROPOSE = 'jealgo_install_propose';
  let bandeau = null;

  function fermerBandeau() {
    if (bandeau) { bandeau.remove(); bandeau = null; }
  }

  function proposer() {
    try { if (localStorage.getItem(CLE_PROPOSE) === '1') return; } catch (_) {}
    if (installee() || bandeau || !evt) return;

    const montrer = () => {
      if (bandeau || !evt) return;
      try { localStorage.setItem(CLE_PROPOSE, '1'); } catch (_) {}
      bandeau = document.createElement('div');
      bandeau.style.cssText =
        'position:fixed;left:8px;right:8px;bottom:34px;z-index:99999;' +
        'background:#262624;color:#f0eee6;border:1px solid #444;border-radius:12px;' +
        'padding:12px 14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;' +
        'box-shadow:0 4px 16px rgba(0,0,0,.45);font:14px system-ui,sans-serif;';
      bandeau.innerHTML =
        '<span style="flex:1;min-width:180px">📲 Installe JeAlgo pour l\'utiliser comme une application, même sans connexion.</span>' +
        '<button id="ja-inst-ok" style="background:#2e9e4f;color:#fff;border:0;border-radius:8px;padding:8px 16px;font-weight:700;cursor:pointer">Installer</button>' +
        '<button id="ja-inst-non" style="background:#444;color:#ddd;border:0;border-radius:8px;padding:8px 12px;cursor:pointer">Plus tard</button>';
      document.body.appendChild(bandeau);
      document.getElementById('ja-inst-non').onclick = fermerBandeau;
      document.getElementById('ja-inst-ok').onclick = async () => {
        fermerBandeau();
        if (!evt) return;
        evt.prompt();
        await evt.userChoice;
        evt = null;
      };
    };

    if (document.body) montrer();
    else document.addEventListener('DOMContentLoaded', montrer);
  }

  // Les événements sont écoutés tout de suite : le navigateur peut les envoyer très tôt
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    evt = e;
    etat(true, '⬇ Installer');
    proposer();
  });
  window.addEventListener('appinstalled', () => {
    evt = null;
    fermerBandeau();
    etat(false, '✓ Installée');
  });

  document.addEventListener('DOMContentLoaded', () => {
    const cible = document.getElementById('menu-plus') || document.getElementById('toolbar');
    if (!cible) return;
    bt = document.createElement('button');
    bt.className = 'btn';
    bt.id = 'btnInstaller';
    cible.appendChild(bt);

    if (installee()) etat(false, '✓ Installée');
    else etat(!!evt, '⬇ Installer');

    bt.addEventListener('click', async () => {
      if (installee()) return;
      if (evt) {
        evt.prompt();
        await evt.userChoice;
        evt = null;
        return;
      }
      alert(
        "Installer JeAlgo :\n\n" +
        "• Android (Chrome, Brave) : menu ⋮ puis « Installer l'application » ou « Ajouter à l'écran d'accueil »\n" +
        "• iPhone (Safari) : bouton Partager puis « Sur l'écran d'accueil »\n\n" +
        "Si tu vois « Ouvrir JeAlgo » dans le menu, elle est déjà installée."
      );
    });
  });
})();
