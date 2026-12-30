// SPDX-License-Identifier: AGPL-3.0-or-later
// JeAlgo — Copyright (C) 2026 Sasori
// Logiciel libre : redistribuable et modifiable selon la GNU Affero General
// Public License version 3, ou (à votre choix) toute version ultérieure. Voir LICENSE.

(function () {
  const CLE = 'jealgo_theme';
  const racine = document.documentElement;

  const lire = () => { try { return localStorage.getItem(CLE); } catch (_) { return null; } };
  const ecrire = v => { try { localStorage.setItem(CLE, v); } catch (_) {} };

  let theme = lire() === 'clair' ? 'clair' : 'sombre';

  function appliquer(t) {
    theme = t;
    racine.setAttribute('data-theme', t);
    document.querySelectorAll('meta[name="theme-color"]').forEach(m =>
      m.setAttribute('content', t === 'sombre' ? '#1f1e1d' : '#1a1a1a')
    );
    const b = document.getElementById('btn-theme');
    if (b) {
      b.textContent = t === 'sombre' ? '☀ Thème clair' : '🌙 Thème sombre';
      b.title = t === 'sombre' ? 'Passer en thème clair' : 'Passer en thème sombre';
    }
  }

  appliquer(theme);   // dès le chargement : pas d'éclair blanc

  document.addEventListener('DOMContentLoaded', () => {
    const cible = document.getElementById('menu-plus') || document.getElementById('toolbar');
    if (!cible) return;
    const b = document.createElement('button');
    b.className = 'btn';
    b.id = 'btn-theme';
    b.addEventListener('click', () => {
      const t = theme === 'sombre' ? 'clair' : 'sombre';
      ecrire(t);
      appliquer(t);
    });
    cible.appendChild(b);
    appliquer(theme);
  });
})();
