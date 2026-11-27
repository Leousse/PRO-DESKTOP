// Applique le theme avant l'affichage pour eviter un flash de la mauvaise couleur
(function () {
  var t = null;
  try { t = localStorage.getItem('bureau-theme'); } catch (e) {}
  if (!t) t = window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
})();
