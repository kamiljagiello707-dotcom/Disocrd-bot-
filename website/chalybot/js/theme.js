/* ChalyBot: wczytuje zapisany motyw przed narysowaniem strony, żeby nie mignął zły kolor. */
(function () {
  try {
    var u = JSON.parse(localStorage.getItem('chaly.ui') || '{}'), h = document.documentElement, s = u.skin || 'dark';
    if (s === 'system') s = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    h.setAttribute('data-skin', s);
    if (u.density) h.setAttribute('data-density', u.density);
    if (u.font) h.setAttribute('data-font', u.font);
    if (u.accent && /^#[0-9A-Fa-f]{6}$/.test(u.accent)) {
      h.style.setProperty('--y', u.accent);
      h.style.setProperty('--yrgb', [1, 3, 5].map(function (i) { return parseInt(u.accent.slice(i, i + 2), 16); }).join(' '));
    }
  } catch (e) {}
})();
