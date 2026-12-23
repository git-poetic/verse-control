'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const books = JSON.parse($('data').textContent);
  $('data').remove();
  const a = document.querySelector('audio'), media = window.matchMedia('(max-width:990px)');
  const pressed = (id, on) => $(id).setAttribute('aria-pressed', String(on));
  const on = id => $(id).getAttribute('aria-pressed') === 'true';
  const clock = t => Math.floor(t/60) + ':' + String(Math.floor(t%60)).padStart(2, '0');
  const letter = i => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i];
  const make = (tag, value, name='') => {
    const node = document.createElement(tag);
    node.className = name;
    node.textContent = value;
    return node;
  };
  const web = document.documentElement.dataset.mode === 'public';
  const query = new URLSearchParams(location.search);
  let lang = query.get('lang');
  try {
    if (lang === 'en' || lang === 'pt') localStorage.setItem('verse-control:lang',lang);
    else lang = localStorage.getItem('verse-control:lang');
  } catch (_) {}
  const english = lang === 'en';
  const words = english ? JSON.parse($('english').textContent) : {};
  $('english').remove();
  const tr = s => Object.prototype.hasOwnProperty.call(words,s) ? words[s] : s;
  if (english) {
    document.documentElement.lang = 'en';
    document.title = tr(document.title);
    const nodes = document.createTreeWalker($('layout'), NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
      const node = nodes.currentNode, value = node.data.trim();
      if (value) node.data = node.data.replace(value, () => node.parentNode.dataset.en || tr(value));
    }
    for (const attr of ['title','aria-label']) {
      for (const el of document.querySelectorAll('['+attr+']')) el.setAttribute(attr,tr(el.getAttribute(attr)));
    }
    $('language').textContent = 'PT';
    $('language').lang = $('language').hreflang = 'pt-BR';
    $('language').setAttribute('aria-label','PT · Português');
  }
  $('home').href += '?lang=' + (english ? 'en' : 'pt');
  const key = web ? 'verse-control:escuta:site:1' : 'verse-control:escuta:1';
  let prefs = {}, local = true;
  try { prefs = JSON.parse(localStorage.getItem(key)) || {}; } catch (_) { local=false; }
  if (web) {
    // A fresh public link must never resume a revealed round.
    prefs.blind=true;
    prefs.duel=false;
    for (const b of books) for (const suffix of ['', '/duo']) {
      const saved = prefs[b.slug+suffix];
      if (saved) { delete saved.order; delete saved.shown; delete saved.pick; }
    }
  }
  function save() {
    try { localStorage.setItem(key,JSON.stringify(prefs)); }
    catch (_) { local=false; }
  }
  function message(s, keep=false) {
    $('feedback').textContent = s;
    clearTimeout(message.timer);
    if (s && !keep) message.timer = setTimeout(()=> $('feedback').textContent='',4000);
  }
  function shuffle(n) {
    const arr = Array.from({length:n},(_,i)=>i);
    for (let j=n-1; j>0; j--) {
      const i = Math.floor(Math.random()*(j+1));
      [arr[j],arr[i]] = [arr[i],arr[j]];
    }
    return arr;
  }
  let book, ix, set, tracks, state, active, slot, blind, shown, aligned, url;
  let lo=0, hi=0, stanza=0, lines=[], current=-1, pending=null, moving=false;
  let sequence=web, rest=null; // null starts a new round. Zero means the last track is playing.
  const gap=550; // Milliseconds between readings.
  let frame, timer, generation=0, prevSecond=-1;
  const mediaKey = () => book.slug+(aligned ? '/duo':'');
  const masked = () => blind && !shown;
  const title = t => t.n ? 'V'+t.n : 'Original';
  const currentTime = () => pending === null ? a.currentTime : pending;
  const rate = () => { a.defaultPlaybackRate = a.playbackRate = Number($('speed').value); };
  const playing = () => !a.paused || moving;
  function memory() {
    if (stanza || blind || !active || pending!==null || !a.readyState) return;
    state.times[active.n] = a.ended || a.currentTime>=active.seconds-.05 ? 0 : a.currentTime;
    save();
  }
  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    moving=false;
    a.pause();
    icon();
  }
  function icon() {
    $('play').querySelector('path').setAttribute('d',playing() ? 'M6 4h4v16H6z M14 4h4v16h-4z' : 'M7 4L21 12 7 20Z');
    $('play').setAttribute('aria-label',playing()?tr('Pausar'):tr('Ouvir'));
    $('play').title = $('play').getAttribute('aria-label');
  }
  function jump(t) {
    t=Math.max(lo, Math.min(hi,t));
    if (a.readyState) { pending=null; a.currentTime=t; }
    else pending=t;
    draw();
  }
  function start(fresh=true) {
    clearTimeout(timer);
    moving=false;
    if (fresh) {
      message('');
      rest=on('sequence') ? tracks.length-1 : 0;
    }
    if (a.ended || currentTime()>=hi-.04 || currentTime()<lo) jump(lo);
    rate();
    if (web && (!a.hasAttribute('src') || a.error)) a.src=active.src;
    if ('mediaSession' in navigator && 'MediaMetadata' in window) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title:masked()?book.name+' · '+letter(slot):active.title, artist:book.author
      });
    }
    const id=generation;
    a.play().catch(e=>{
      if (id===generation && e.name!=='AbortError') {
        stop(); message(web?unavailable:tr('Não foi possível tocar. Abra o arquivo baixado no navegador e pressione Ouvir.'));
      }
    });
  }
  function finish() {
    if (moving) return;
    a.pause();
    cancelAnimationFrame(frame);
    if (!blind && !stanza) { state.times[active.n]=0; save(); }
    if (!on('loop') && !rest) {
      const complete=rest===0 && on('sequence');
      rest=null;
      if (stanza && hi<active.seconds) jump(hi);
      if (complete) message(tr('Sequência concluída.'),true);
      icon(); return;
    }
    moving=true; icon();
    timer=setTimeout(()=>{
      moving=false;
      if (on('loop')) jump(lo);
      else if (rest) { --rest; choose((slot+1)%tracks.length,true); }
      else { icon(); return; }
      start(false);
    },gap);
  }
  function tick() {
    if (a.paused) return;
    draw();
    if (stanza && a.currentTime>=hi-.012 && hi<active.seconds) { finish(); return; }
    frame=requestAnimationFrame(tick);
  }
  function follow() {
    if (!$('follow').checked || current<0 || $('verse').hidden || $('settings').open || !$('shade').hidden) return;
    const rect=lines[current].getBoundingClientRect();
    const edge=Math.max(0,$('dock').getBoundingClientRect().bottom);
    if (rect.top<edge+4 || rect.bottom>innerHeight-38) {
      window.scrollBy({top:rect.top-edge-Math.max(10,(innerHeight-edge)*.25),
        behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    }
  }
  function draw() {
    const t=currentTime();
    const end = Math.min(hi,Math.max(lo,t));
    const pct=(end-lo)/(hi-lo);
    // Keep the native range independent of the track's duration during blind tests.
    $('seek').value=pct*100;
    $('plot').querySelector('rect').setAttribute('width',450*pct);
    const elapsed=clock(end-lo), total=clock(Math.round(hi-lo));
    const stamp=masked()?elapsed:elapsed+' <span>'+total+'</span>';
    if ($('clock').innerHTML!==stamp) {
      $('clock').innerHTML=stamp;
      const seconds=n=>n+tr(n===1?' segundo':' segundos');
      $('seek').setAttribute('aria-valuetext',seconds(Math.floor(end-lo))+(masked()?'':tr(' de ')+seconds(Math.round(hi-lo))));
    }
    const cursor=stanza && hi<active.seconds ? Math.min(hi-.04, t) : t;
    let line=0;
    while (line+1<active.times.length && active.times[line+1]<=cursor+.015) line++;
    if (line!==current) {
      if (current>=0) {
        lines[current].classList.remove('active');
        lines[current].removeAttribute('aria-current');
      }
      current=line;
      lines[current].classList.add('active');
      lines[current].setAttribute('aria-current','true');
      if (!a.paused) follow();
    }
    if (!a.paused && Math.floor(t)!==prevSecond) { prevSecond=Math.floor(t); memory(); }
  }
  function plot() {
    let path='';
    const levels=active.wave;
    for(let i=0;i<150;i++){
      const value=masked()?13:levels[Math.min(levels.length-1,Math.floor(levels.length*(lo+(hi-lo)*i/150)/active.seconds))];
      const h=2+value*.27;
      path+='M'+(3*i+1)+' '+(30-h)+'v'+(2*h);
    }
    $('plot').innerHTML='<defs><clipPath id="progress"><rect width="0" height="60"/></clipPath></defs>'+
      '<path stroke="var(--hatch)" opacity=".72" stroke-width="1.8" d="'+path+'"/>'+
      '<path clip-path="url(#progress)" stroke="var(--accent)" stroke-width="2.2" d="'+path+'"/>';
  }
  const passageStart=t=>stanza ? t.times[book.first[stanza-1]] : 0;
  const passageEnd=t=>stanza && stanza<book.first.length ? t.times[book.first[stanza]] : t.seconds;
  function duration(){
    // The total is independent of the blind order. Keep individual lengths hidden.
    const hint=$('duration');
    hint.hidden=!masked() || !on('sequence');
    if (hint.hidden) {
      $('sequence').removeAttribute('aria-describedby');
      return;
    }
    const n=tracks.length;
    const total=tracks.reduce((sum,t)=>sum+passageEnd(t)-passageStart(t),0);
    const sec=Math.round(total/Number($('speed').value)+(n-1)*gap/1000);
    const time=sec<60 ? sec+tr(' segundos') : Math.floor(sec/60)+' min'+(sec%60?' '+(sec%60)+' s':'');
    const passage=stanza ? tr(' leituras da estrofe ')+book.roman[stanza-1] : tr(' leituras do poema inteiro');
    hint.textContent=n+passage+tr(' · cerca de ')+time;
    $('sequence').setAttribute('aria-describedby','duration');
  }
  function bounds(){
    lo=passageStart(active);
    hi=passageEnd(active);
    plot();
  }
  function renderText(){
    const text=$('verse');
    const focusedLine=lines.indexOf(document.activeElement);
    text.textContent=''; lines=[]; current=-1;
    text.hidden=!$('text').checked;
    $('game').hidden=!blind && !text.hidden;
    $('read').hidden=!masked() && !text.hidden;
    $('read').setAttribute('aria-expanded', String(!text.hidden));
    $('read').querySelector('span').textContent=tr(text.hidden?'Acompanhar o texto':'Ocultar o texto');
    $('quiet').hidden=masked() || !$('debate').hidden || (!blind && !text.hidden);
    $('tips').hidden=text.hidden;
    const parallel=$('native').checked && book.pt;
    text.classList.toggle('parallel',!!parallel);
    text.classList.toggle('large',$('larger').checked);
    active.verses.forEach((arr,i)=>{
      const row=make('div','','stanza');
      row.classList.toggle('faded',!!stanza && i!==stanza-1);
      row.append(make('i',book.roman[i]));
      const en=make('div',''); en.lang='en';
      arr.forEach((verse,j)=>{
        const n=lines.length;
        const b=make('button',verse,'verse');
        b.title=tr('Ouvir do verso ')+(n+1);
        if ($('ipa').checked) b.append(make('em','/'+active.ipa[i][j]+'/'));
        b.onclick=()=>{
          if (stanza && stanza!==i+1) { stanza=i+1; $('range').value=stanza; bounds(); mark(); }
          jump(active.times[n]); start();
        };
        lines.push(b); en.append(b);
      });
      row.append(en);
      if(parallel) {
        const pt=make('div','','pt'); pt.lang='pt-BR';
        for(const v of book.pt[i]) pt.append(make('span',v,'verse'));
        row.append(pt);
      }
      text.append(row);
    });
    if (lines[focusedLine] && !text.hidden) lines[focusedLine].focus({preventScroll:true});
  }
  function updateLink(){
    const place=code=>'?p='+book.slug+'&lang='+code+(stanza?'&stanza='+stanza:'');
    $('language').href=place(english?'pt':'en');
    if (web && location.protocol!=='file:') {
      history.replaceState(null,'',place(english?'en':'pt'));
    }
  }
  function mark(){
    updateLink();
    duration();
    links();
    Array.from($('verse').children).forEach((row,i)=>row.classList.toggle('faded',!!stanza && i!==stanza-1));
  }
  function edition(n){
    const root=web ? '../' : 'https://git-poetic.github.io/verse-control/';
    return root+book.slug+'/bilingual.html?lang='+(english?'en':'pt')+(n?'&v='+n:'');
  }
  function links(){
    $('links').hidden=!shown;
    const compare=$('compare'), debate=$('debate');
    compare.removeAttribute('href');
    compare.textContent='';
    debate.removeAttribute('href');
    debate.hidden=true;
    if (!shown) return;
    // Prefer this round's pick, never a favourite left over from a previous draw.
    const n=(tracks[state.pick] || active).n;
    const other=n!==book.edition ? book.edition :
      (book.duo || book.tracks).find(t=>t.n!==n).n;
    compare.textContent=tr('Comparar {a} com {b}').replace('{a}','V'+n).replace('{b}','V'+other);
    compare.href=edition(n)+'#versoes-'+n+'-'+other+'-'+stanza+'-s';
    if (book.slug==='julio-salusse/visao') {
      debate.hidden=false;
      debate.href=edition(n)+'#snapshot';
    }
  }
  function labels(){
    $('name').textContent=masked()?book.name:active.title;
    $('name').lang=masked()?'pt-BR':'en';
    $('original').textContent=masked()?tr('Escuta às cegas · ')+tracks.length+tr(' traduções com ChatGPT · Uma voz de IA da OpenAI'):book.pt?book.name:tr('Original em inglês');
    $('original').lang=!masked() && book.pt?'pt-BR':document.documentElement.lang;
    $('switch').hidden=tracks.length===1;
    const variant=masked()?tr('Leitura ')+letter(slot):aligned?tr('Pausas ajustadas'):tr(active.label);
    const chosen=blind ? state.pick : tracks.findIndex(t=>t.n===state.fav);
    if ($('variant').textContent!==variant) $('variant').textContent=variant;
    const focusedVersion=Array.from($('versions').children).indexOf(document.activeElement);
    $('versions').textContent='';
    tracks.forEach((t,i)=>{
      const b=make('button',blind?letter(i):title(t));
      b.title=masked()?tr('Leitura ')+letter(i):title(t)+' · '+tr(t.label);
      if (chosen===i) {
        b.classList.add('chosen');
        b.title+=tr(' · Favorita');
      }
      b.setAttribute('aria-label',(blind && shown?letter(i)+' · ':'')+b.title);
      b.setAttribute('aria-pressed',String(slot===i));
      b.onclick=()=>{
        if(i===slot) return;
        const resume=playing();
        if(resume) memory();
        choose(i,false,resume);
        if(resume) start();
        $('versions').children[i].focus({preventScroll:true});
        if(stanza) follow();
      };
      $('versions').append(b);
    });
    if ($('versions').children[focusedVersion]) $('versions').children[focusedVersion].focus({preventScroll:true});
    $('blind').hidden=$('sequence').hidden=$('like').hidden=tracks.length<2;
    $('blind').querySelector('span').textContent=blind?tr('Ver edições'):tr('Às cegas');
    $('blind').classList.toggle('browse',blind);
    $('round').hidden=$('key').hidden=!blind;
    $('game').classList.toggle('revealed',shown);
    $('reveal').hidden=shown;
    $('adjust').hidden=!book.duo || !(shown || aligned);
    $('adjust').textContent=$('adjust').hidden?'':aligned?tr('Voltar a todas as leituras'):
      book.duo.map(title).join(' × ')+' · '+tr('Pausas ajustadas');
    duration();
    links();
    $('key').textContent=shown?tracks.map((t,i)=>letter(i)+' = '+title(t)+(chosen===i?' ♥':'')).join('　·　'):tr('Escolha pelo ouvido. O coração marca a sua favorita.');
    $('notes').hidden=$('site').hidden=masked();
    $('credits').textContent='';
    if(!masked()) {
      $('site').textContent=tr('Edição no site')+(active.n?' · '+title(active):'');
      $('site').href=edition(active.n);
      for (const s of [active.credit,book.source]) if(s) $('credits').append(make('p',tr(s)));
    } else { $('site').removeAttribute('href'); $('site').textContent=''; }
    pressed('like',chosen===slot);
    $('like').title=on('like')?tr('Desmarcar favorita'):tr('Marcar favorita');
    $('like').setAttribute('aria-label',$('like').title);
    $('lesson').textContent='';
    if (!masked()) {
      if (!$('debate').hidden) $('lesson').append(make('p',tr(book.question)));
      for(const p of [book.note,active.note,aligned?book.duoNote:'']) if(p) $('lesson').append(make('p',tr(p)));
    }
  }
  function choose(i,series=false,reset=false){
    if (!series) rest=null;
    if (!series && !reset && !blind && !stanza) memory();
    stop(); generation++;
    slot=i; active=tracks[i];
    if(!blind) state.n=active.n;
    else state.slot=slot;
    state.shown=shown; save();
    $('notes').open=$('about').open=false;
    message('');
    labels(); bounds(); renderText();
    pending=(!series && !stanza && !blind && !reset)?Number(state.times[active.n])||0:lo;
    if(pending>=hi-.1 || pending<lo) pending=lo;
    if (web) {
      a.removeAttribute('src');
    } else {
      const raw=atob(active.audio), bytes=new Uint8Array(raw.length);
      for(let j=0;j<raw.length;j++) bytes[j]=raw.charCodeAt(j);
      if(url) URL.revokeObjectURL(url);
      url=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));
      a.src=url;
    }
    a.load(); rate(); draw();
  }
  function enter(test,reshuffle=false){
    blind=test;
    state=prefs[mediaKey()] || (prefs[mediaKey()]={times:{}});
    if (!state.times) state.times={};
    set=aligned?book.duo:book.tracks;
    shown=blind && !!state.shown;
    if (blind) {
      if(reshuffle || !Array.isArray(state.order) || state.order.length!==set.length ||
         set.some((_,i)=>!state.order.includes(i))) {
        const old=JSON.stringify(state.order);
        do { state.order=shuffle(set.length); } while(JSON.stringify(state.order)===old);
        state.pick=null; state.slot=0; shown=false;
      }
      tracks=state.order.map(i=>set[i]);
    } else tracks=set;
    $('text').checked=blind?shown:prefs.text!==false;
    const pos=blind?state.slot:set.findIndex(t=>t.n===(state.n || book.edition));
    choose(pos>=0 && pos<tracks.length?pos:0,false,blind);
  }
  function openBook(index, initial=0){
    if(active && !blind && !stanza) memory();
    active=null; ix=index; book=books[ix]; prefs.last=book.slug;
    stanza=initial; aligned=!!(book.duo && prefs.duel);
    $('range').options.length=0; $('range').add(new Option(innerWidth<370?tr('Inteiro'):tr('Poema inteiro'),0));
    book.first.forEach((_,i)=>$('range').add(new Option(tr('Estrofe ')+book.roman[i],i+1)));
    $('range').value=String(stanza);
    $('by').textContent=book.author;
    $('question').textContent=tr(book.question);
    updateLink();
    $('duelLab').hidden=$('duelHint').hidden=!book.duo;
    $('nativeLab').hidden=!book.pt;
    $('duel').checked=aligned;
    $('settings').open=false;
    pressed('loop',false); pressed('sequence',sequence && book.tracks.length>1);
    Array.from($('books').children).forEach((b,i)=>b.setAttribute('aria-current',String(ix===i)));
    $('prev').disabled=ix===0; $('next').disabled=ix===books.length-1;
    enter(book.tracks.length>1 && !!prefs.blind);
    window.scrollTo(0,0); message('');
  }
  function navigate(index){
    openBook(index);
    $('name').focus({preventScroll:true});
  }
  function drawer(open){
    $('library').classList.toggle('open',open);
    $('library').setAttribute('role',open?'dialog':'complementary');
    if (open) $('library').setAttribute('aria-modal','true');
    else $('library').removeAttribute('aria-modal');
    $('menu').setAttribute('aria-expanded',String(open));
    $('skip').hidden=open;
    $('shade').hidden=!open;
    document.querySelector('main').inert=open;
    document.body.style.overflow=open?'hidden':'';
    if(open) $('books').children[ix].focus();
    else if(media.matches) $('menu').focus({preventScroll:true});
  }
  $('count').textContent=books.length+tr(' poemas · ')+
    books.reduce((s,b)=>s+b.tracks.length,0)+tr(' leituras');
  books.forEach((b,i)=>{
    const nav=make('button',''),name=make('span',b.name);
    name.lang=b.pt?'pt-BR':'en';
    name.append(make('small',b.author));
    nav.append(make('i',b.id),name);
    nav.onclick=()=>{drawer(false);navigate(i);};
    $('books').append(nav);
  });
  $('menu').onclick=()=>drawer(true);
  $('close').onclick=$('shade').onclick=()=>drawer(false);
  media.addListener(()=>drawer(false));
  $('prev').onclick=()=>navigate(ix-1);
  $('next').onclick=()=>navigate(ix+1);
  $('back').onclick=()=>jump(currentTime()-5);
  $('play').onclick=()=>playing()?stop():start(rest===null);
  $('seek').oninput=()=>jump(lo+(hi-lo)*Number($('seek').value)/100);
  $('seek').onkeydown=e=>{
    const step={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];
    if(step){ e.preventDefault(); jump(currentTime()+step); }
  };
  $('speed').onchange=()=>{rate(); duration(); prefs.speed=$('speed').value; save();};
  $('range').onchange=()=>{
    stop(); rest=null; message(''); stanza=Number($('range').value);
    bounds(); mark(); jump(lo); follow();
  };
  $('loop').onclick=()=>{
    pressed('loop',!on('loop'));
    if (on('loop')) { pressed('sequence',false); rest=0; message(tr('Repetição do trecho ativada')); }
    duration();
  };
  $('sequence').onclick=()=>{
    sequence=!on('sequence');
    pressed('sequence',sequence);
    rest=on('sequence')?tracks.length-1:0;
    if(rest){pressed('loop',false);message(tr('Ouvir todas a partir desta leitura, uma vez cada'));}
    else message(tr('Ouvir apenas esta leitura'));
    duration();
  };
  $('blind').onclick=()=>{
    if(!blind && !stanza) memory();
    active=null; prefs.blind=!blind; enter(!blind,true);
  };
  $('again').onclick=()=>{enter(true,true); message(tr('Novo sorteio'));};
  $('reveal').onclick=()=>{
    message('');
    shown=state.shown=true;
    if(Number.isInteger(state.pick)) {
      state.fav=tracks[state.pick].n;
      if(!playing() && state.pick!==slot) choose(state.pick);
    }
    save(); labels(); plot(); $('text').checked=true; renderText(); draw();
    $('key').focus();
  };
  $('like').onclick=()=>{
    if(blind) state.pick=on('like')?null:slot;
    if(!masked()) state.fav=on('like')?null:active.n;
    save(); labels();
    message((on('like')?tr('Favorita marcada'):tr('Marca retirada'))+(local?tr(' neste navegador.'):tr(' nesta sessão.')));
  };
  function switchPauses(restore){
    if(!blind&&!stanza) memory();
    aligned=prefs.duel=$('duel').checked;
    $('settings').open=false;
    active=null; enter(blind,!restore);
    message(aligned?tr('Pausas ajustadas'):tr('Quatro tomadas originais'));
  }
  $('duel').onchange=()=>{
    switchPauses(false);
    $('settings').querySelector('summary').focus();
  };
  $('adjust').onclick=()=>{
    // A second draw for the pair must not destroy the original round.
    $('duel').checked=!aligned;
    switchPauses(aligned);
    $('play').focus();
  };
  for(const id of ['text','native','larger','ipa','follow']){
    if (prefs[id]!==undefined) $(id).checked=prefs[id];
    $(id).onchange=()=>{
      if ((id==='native' || id==='ipa') && $(id).checked) $('text').checked=true;
      if (id!=='text' || !blind) { prefs[id]=$(id).checked; save(); }
      renderText(); draw();
    };
  }
  $('read').onclick=()=>{
    $('text').click();
    if ($('read').hidden) lines[current].focus();
    follow();
  };
  if(prefs.speed) $('speed').value=prefs.speed;
  $('settings').ontoggle=()=>{
    if ($('settings').open) $('settings').querySelector('div').scrollIntoView({block:'nearest'});
  };
  document.addEventListener('click',e=>{
    if(!$('settings').contains(e.target)) $('settings').open=false;
  });
  document.addEventListener('focusin',e=>{
    if(!$('settings').contains(e.target)) $('settings').open=false;
    // Tabbing backwards must not leave the focused line under the sticky player.
    if(e.target.closest('#game, #verse, footer')){
      const delta=e.target.getBoundingClientRect().top-$('dock').getBoundingClientRect().bottom-6;
      if(delta<0) window.scrollBy(0,delta);
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(!$('shade').hidden) drawer(false);
      if($('settings').open) {
        $('settings').open=false;
        $('settings').querySelector('summary').focus();
      }
    }
    if(e.key==='Tab' && !$('shade').hidden){
      const first=$('close'),last=$('books').lastElementChild;
      if(e.target===(e.shiftKey?first:last)){
        e.preventDefault();
        (e.shiftKey?last:first).focus();
      }
    }
    if(e.code==='Space' && e.target===document.body){ e.preventDefault(); $('play').click(); }
  });
  window.addEventListener('pagehide',()=>{if(!blind&&!stanza)memory();stop();});
  a.onloadedmetadata=()=>{if(pending!==null)jump(pending);rate();};
  a.onplay=()=>{icon();};
  a.onplaying=()=>{cancelAnimationFrame(frame);follow();tick();};
  a.onpause=()=>{cancelAnimationFrame(frame);icon();};
  a.ontimeupdate=()=>{
    if (document.hidden && !a.paused && stanza && a.currentTime>=hi && hi<active.seconds) finish();
  };
  a.onended=finish;
  const unavailable=english?'Audio unavailable. Press Play to try again.':'Áudio indisponível. Toque em Ouvir para tentar de novo.';
  a.onerror=()=>{
    if (!a.hasAttribute('src')) return;
    stop(); message(web?unavailable:tr('Áudio indisponível. Abra a página baixada no Firefox ou Safari.'));
  };
  const firstBook=books.findIndex(b=>b.slug===(query.get('p') || (!web && prefs.last)));
  const passage=query.get('stanza');
  const sample=web && firstBook>=0 && /^[1-9]\d*$/.test(passage) && Number(passage)<=books[firstBook].first.length;
  if(sample) $('speed').value='1';
  openBook(Math.max(0,firstBook),sample?Number(passage):0);
})();
