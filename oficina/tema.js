// Read before first paint. Keep the key used by the original two-theme switch.
(function () {
  const key = 'verse-control:theme';
  const root = document.documentElement;
  const themes = ['dark', 'light', 'tinta', 'aurora', 'poente-claro', 'poente'];
  const sleepKey = 'verse-control:sleep';
  let menu, moon;

  function sleep(on) {
    root.classList.toggle('sleep', on);
    if (moon) moon.setAttribute('aria-pressed', String(on));
  }

  function apply(value) {
    const theme = themes.includes(value) ? value : 'dark';
    root.dataset.theme = theme;
    if (menu) menu.value = theme;
  }
  function restore() {
    try {
      apply(localStorage.getItem(key));
      sleep(localStorage.getItem(sleepKey) === 'on');
    }
    catch (_) { apply(root.dataset.theme); }
  }

  restore();
  document.addEventListener('DOMContentLoaded', function () {
    menu = document.getElementById('theme');
    if (!menu) return;
    moon = document.getElementById('sleep');
    moon.hidden = false;
    sleep(root.classList.contains('sleep'));
    moon.addEventListener('click', function () {
      const on = !root.classList.contains('sleep');
      sleep(on);
      try { localStorage.setItem(sleepKey, on ? 'on' : 'off'); } catch (_) {}
    });
    menu.value = root.dataset.theme;
    menu.parentElement.hidden = false;
    menu.addEventListener('change', function () {
      apply(menu.value);
      try { localStorage.setItem(key, menu.value); } catch (_) {}
    });
  });
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) restore();
  });
  window.addEventListener('storage', function (event) {
    if (event.key === key || event.key === sleepKey || event.key === null) restore();
  });
})();
