// The MP3 link also works without JavaScript. Attach a source only on Play.
(function () {
  const en = document.documentElement.dataset.lang === 'en';
  const players = Array.from(document.querySelectorAll('main .recital audio'));
  const room = document.querySelector('main .recital-room');
  if (room && en) {
    room.lang = 'en';
    room.textContent = room.dataset.en;
    room.href += '&lang=en';
  }
  // The Builders has nine stanzas. Keep the link near its sound on narrow screens.
  if (room && document.querySelector('main .recital[data-reading="original"]')) {
    const [first, second] = document.querySelectorAll('main .recital-slot');
    const narrow = matchMedia('(max-width:850px)');
    const place = () => (narrow.matches ? first : second).append(room);
    place();
    narrow.addListener(place);
  }
  const clock = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  for (const audio of players) {
    const row = audio.closest('.recital');
    const link = row.querySelector('a');
    const version = row.dataset.reading === 'original' ? 'Original' : 'V' + row.dataset.reading;
    const label = en ? 'AI voice' : 'Voz de IA';
    const name = label + ' · ' + version;
    row.lang = en ? 'en' : 'pt-BR';
    row.querySelector('small').textContent = label;
    audio.setAttribute('aria-label', name);
    const play = document.createElement('button');
    play.type = 'button';
    const seek = document.createElement('input');
    seek.type = 'range';
    seek.min = 0;
    seek.max = row.dataset.seconds;
    seek.value = 0;
    seek.step = .1;
    seek.disabled = true;
    seek.setAttribute('aria-label', (en ? 'Position' : 'Posição') + ' · ' + version);
    const time = document.createElement('time');
    const speed = document.createElement('select');
    speed.setAttribute('aria-label', (en ? 'Speed' : 'Velocidade') + ' · ' + version);
    for (const rate of [.75, 1, 1.25]) {
      const value = String(rate);
      speed.add(new Option((en ? value : value.replace('.', ',')) + '×', value, rate === 1, rate === 1));
    }
    speed.addEventListener('change', () => {
      audio.defaultPlaybackRate = audio.playbackRate = Number(speed.value);
    });
    function position() {
      const t = audio.currentTime;
      seek.value = t;
      seek.setAttribute('aria-valuetext', clock(t) + (en ? ' of ' : ' de ') + clock(Number(seek.max)));
      const s = t > 0 ? t : Number(row.dataset.seconds);
      time.dateTime = 'PT' + Math.floor(s) + 'S';
      time.textContent = clock(s);
    }
    function state() {
      const playing = !audio.paused && !audio.ended;
      const verb = playing ? (en ? 'Pause' : 'Pausar') : (en ? 'Play' : 'Ouvir');
      play.classList.toggle('playing', playing);
      play.title = verb + ' · ' + name;
      play.setAttribute('aria-label', play.title);
    }
    function fallback() {
      if (!link.hidden) return;
      const focused = row.contains(document.activeElement);
      link.hidden = false;
      link.textContent = en ? 'Open MP3' : 'Abrir MP3';
      link.setAttribute('aria-label', link.textContent + ' · ' + version);
      row.querySelector('small').textContent = name + (en ? ' · Audio unavailable' : ' · Áudio indisponível');
      for (const el of [play, seek, time, speed]) el.hidden = true;
      audio.hidden = false;
      audio.controls = true;
      row.classList.remove('ready');
      if (focused) link.focus();
    }
    audio.addEventListener('error', fallback);
    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        seek.max = audio.duration;
        seek.disabled = false;
        position();
      }
    });
    seek.addEventListener('input', () => {
      audio.currentTime = Number(seek.value);
      position();
    });
    audio.addEventListener('timeupdate', position);
    audio.addEventListener('play', () => {
      if (row.hidden || audio.paused) return audio.pause();
      players.forEach(other => { if (other !== audio) other.pause(); });
      state();
    });
    audio.addEventListener('pause', state);
    audio.addEventListener('ended', state);
    play.addEventListener('click', () => {
      if (!audio.paused) audio.pause();
      else {
        if (!audio.hasAttribute('src')) audio.src = link.href;
        audio.play().catch(error => { if (error.name !== 'AbortError') fallback(); });
      }
      state();
    });
    row.prepend(play);
    row.append(seek, time, speed);
    position();
    state();
    link.hidden = true;
    row.classList.add('ready');
  }
})();
