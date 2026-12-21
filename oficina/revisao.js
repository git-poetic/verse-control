// A newer push can reach main before its Pages build reaches this reader.
(async function () {
  const link = document.getElementById('site-build');
  if (location.hostname !== 'git-poetic.github.io') return;

  const published = Date.parse(document.lastModified);
  if (!Number.isFinite(published)) return;
  const key = 'verse-control:pages:' + published;
  function show(sha) {
    if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(sha)) return false;
    link.href = 'https://github.com/git-poetic/verse-control/commit/' + sha;
    link.textContent = 'main · ' + sha.slice(0, 8);
    link.title = 'GitHub Pages · main · ' + sha;
    return true;
  }

  try { if (show(sessionStorage.getItem(key))) return; } catch (_) {}
  try {
    const url = 'https://api.github.com/repos/git-poetic/verse-control/deployments' +
      '?environment=github-pages&per_page=10';
    const response = await fetch(url, { credentials:'omit', cache:'no-cache' });
    if (!response.ok) return;
    const builds = await response.json();
    const build = builds.find(item => item.ref === 'main' &&
      item.environment === 'github-pages' && Date.parse(item.created_at) <= published &&
      published <= Date.parse(item.updated_at));
    if (build && show(build.sha)) sessionStorage.setItem(key, build.sha);
  } catch (_) {
    // Offline or rate limited: keep the link to main rather than guessing a SHA.
  }
})();
