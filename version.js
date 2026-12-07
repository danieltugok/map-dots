/* The site's version: the one place it is set. Bump it with `node tools/bump-version.mjs patch|minor|major`,
   which also commits this file and tags the commit (like `npm version`). */
window.APP_VERSION = '1.0.0';

console.info('%cMap Dots v' + window.APP_VERSION, 'color:#5B3AD0;font-weight:600');
document.addEventListener('DOMContentLoaded', () => {
  const f = document.createElement('footer');
  f.className = 'version'; f.textContent = 'v' + window.APP_VERSION;
  document.body.append(f);
});
/* installable app + offline (service workers need https or localhost) */
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
