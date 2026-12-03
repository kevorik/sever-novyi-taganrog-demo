'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function setUpBarbers() {
  const tabs = $$('.barber-tab');
  const panels = $$('.barber-panel');
  const index = $('.team-index');
  const wide = matchMedia('(min-width:1121px)');

  function select(key, focus = false) {
    for (const tab of tabs) {
      const active = tab.dataset.barber === key;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      if (active && focus) tab.focus({preventScroll:true});
    }
    for (const panel of panels) {
      const active = panel.dataset.panel === key;
      panel.hidden = !active;
      panel.classList.toggle('enter', active);
    }
  }

  index.setAttribute('role','tablist');
  const orient = () => index.setAttribute('aria-orientation',wide.matches ? 'vertical' : 'horizontal');
  orient();
  wide.addEventListener('change',orient);
  tabs.forEach((tab, i) => {
    const key = tab.dataset.barber;
    const panel = document.getElementById('barber-' + key);
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls',panel.id);
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby',tab.id);
    tab.addEventListener('click', event => {
      event.preventDefault();
      select(key);
    });
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowRight:(i+1)%tabs.length, ArrowDown:(i+1)%tabs.length,
        ArrowLeft:(i+tabs.length-1)%tabs.length, ArrowUp:(i+tabs.length-1)%tabs.length,
        Home:0, End:tabs.length-1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(tabs[next].dataset.barber,true);
    });
  });
  const fromHash = () => {
    const key = location.hash.replace('#barber-','');
    if (tabs.some(tab => tab.dataset.barber === key)) select(key);
  };
  select('artur');
  fromHash();
  window.addEventListener('hashchange',fromHash);
  for (const link of $$('[data-show]')) {
    link.href = '#team';
    link.addEventListener('click',() => select(link.dataset.show));
  }
}

function setUpCatalog() {
  const master = $('#choose-master');
  const search = $('#find-service');
  const more = $('#show-all');
  const categories = $$('[data-category]');
  const extraWords = {
    '22838934':'ребенок дети детский',
    '22838636':'фейд fade',
    '23460502':'биозавивка завивка кудри биокерл',
    '23838505':'биозавивка кудри',
    '22838466':'комплекс стрижка и борода'
  };
  const normalize = text => text.toLowerCase().replaceAll('ё','е')
    .replace(/бород[а-я]*/g,'бород').replace(/стриж[а-я]*/g,'стриж')
    .replace(/завив[а-я]*/g,'завив').replace(/брить[а-я]*/g,'брит').trim();
  const items = $$('.service').map(el => ({
    el,
    words: normalize([el.dataset.title,extraWords[el.dataset.id],el.querySelector('.service-inner > p')?.textContent].join(' ')),
    rates: [...el.querySelectorAll('.rate')],
    price: el.querySelector('.cost')
  }));
  let category = '';
  let expanded = false;
  const previewSize = 5;

  function apply() {
    const query = normalize(search.value).split(/\s+/).filter(Boolean);
    const matches = items.filter(item =>
      (!category || category === item.el.dataset.cat) &&
      (!master.value || item.rates.some(a => a.dataset.rate === master.value)) &&
      query.every(word => item.words.includes(word))
    );
    const limit = !expanded && !query.length && !master.value && !category ? previewSize : matches.length;
    const shown = new Set(matches.slice(0,limit));
    for (const item of items) {
      item.el.hidden = !shown.has(item);
      item.el.open = false;
      const selectedRate = item.rates.find(link => link.dataset.rate === master.value);
      item.price.textContent = selectedRate?.dataset.value ?? item.price.dataset.range;
      for (const link of item.rates) link.hidden = Boolean(selectedRate && link !== selectedRate);
    }
    for (const tab of categories) tab.setAttribute('aria-pressed',String(tab.dataset.category === category));
    $('#result-count').textContent = shown.size < matches.length
      ? 'Показано ' + shown.size + ' из ' + matches.length
      : 'Найдено услуг: ' + matches.length;
    more.hidden = shown.size >= matches.length;
    more.textContent = 'Показать весь прайс (' + matches.length + ')';
    $('#empty').hidden = matches.length > 0;
  }
  function selectMaster(name) {
    master.value = name;
    category = search.value = '';
    expanded = false;
    apply();
  }
  for (const link of $$('[data-prices]')) link.addEventListener('click',() => selectMaster(link.dataset.prices));
  master.addEventListener('change',() => { expanded = false; apply(); });
  search.addEventListener('input',() => { category = ''; expanded = false; apply(); });
  for (const button of categories) button.addEventListener('click',() => {
    category = button.dataset.category;
    search.value = '';
    expanded = category === '';
    apply();
  });
  more.addEventListener('click',() => {
    expanded = true;
    apply();
    items[previewSize].el.querySelector('summary').focus({preventScroll:true});
  });
  $('#reset').addEventListener('click',() => { selectMaster(''); search.focus({preventScroll:true}); });
  apply();
}

function setUpStory() {
  const dialog = $('#story');
  const slide = $('#slide');
  const scenes = JSON.parse($('#photos').textContent);
  const bars = $$('.reel > span');
  const play = $('#play-story');
  const previous = $('#previous');
  const next = $('#next');
  const duration = 5200;
  let index = 0;
  let generation = 0;
  let ready = false;
  let playing = false;
  let timer = 0;
  let elapsed = 0;
  let started = 0;
  let progress;
  let camera;

  function reflectPlaying() {
    play.setAttribute('aria-label', playing ? 'Приостановить показ' : 'Включить показ');
    $('[data-playing-icon]').hidden = !playing;
    $('[data-paused-icon]').hidden = playing;
  }
  function pause() {
    clearTimeout(timer);
    if (started) elapsed = Math.min(duration,elapsed + performance.now() - started);
    started = 0;
    progress?.pause();
    camera?.pause();
    playing = false;
    reflectPlaying();
  }
  function advance() {
    if (index + 1 < scenes.length) {
      show(index+1,true);
    } else {
      pause();
      bars[index].classList.add('seen');
    }
  }
  function start() {
    if (!playing || !ready || !dialog.open) return;
    if (!reducedMotion.matches) {
      progress ??= bars[index].firstElementChild.animate(
        [{transform:'scaleX(0)'},{transform:'scaleX(1)'}], {duration,fill:'forwards'}
      );
      progress.currentTime = elapsed;
      progress.play();
      camera ??= slide.querySelector('.shot-current').animate(
        [{scale:'1'}, {scale:'1.045'}], {duration,fill:'forwards',easing:'ease-in-out'}
      );
      camera.currentTime = elapsed;
      camera.play();
    }
    started = performance.now();
    timer = setTimeout(advance,Math.max(0,duration-elapsed));
  }
  async function show(target, auto = false) {
    const ticket = ++generation;
    pause();
    progress?.cancel();
    camera?.cancel();
    progress = null;
    camera = null;
    elapsed = 0;
    ready = false;
    playing = auto;
    reflectPlaying();
    index = target;
    previous.disabled = target === 0;
    next.disabled = target === scenes.length-1;
    bars.forEach((bar,i) => bar.classList.toggle('seen', i < target));
    const scene = scenes[target];
    const image = new Image();
    image.className = 'shot-current';
    image.alt = scene.alt;
    image.src = scene.src;
    try { await image.decode(); } catch { /* The image's alternative text remains available. */ }
    if (ticket !== generation || !dialog.open) return;
    slide.querySelector('.shot-out')?.remove();
    const last = slide.firstElementChild;
    if (last?.getAttribute('src') && !reducedMotion.matches) {
      last.className = 'shot-out';
      last.setAttribute('aria-hidden','true');
      last.removeAttribute('id');
      image.addEventListener('animationend',() => last.remove(),{once:true});
    } else {
      last?.remove();
    }
    image.id = 'slide-image';
    slide.append(image);
    slide.style.setProperty('--scene','url("' + scene.src + '")');
    slide.classList.remove('change');
    requestAnimationFrame(() => { if (ticket === generation) slide.classList.add('change'); });
    $('#slide-title').textContent = scene.title;
    $('#slide-count').textContent = 'Кадр ' + String(target+1).padStart(2,'0') + ' / ' + String(scenes.length).padStart(2,'0');
    ready = true;
    start();
  }
  for (const link of $$('[data-story]')) link.addEventListener('click',event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    show(Number(link.dataset.story), link.hasAttribute('data-play') && !reducedMotion.matches);
  });
  play.addEventListener('click',() => {
    if (playing) return pause();
    if (index === scenes.length-1) return show(0,true);
    playing = true;
    reflectPlaying();
    start();
  });
  const move = direction => {
    const to = index + direction;
    if (to >= 0 && to < scenes.length) show(to);
  };
  previous.addEventListener('click',() => move(-1));
  next.addEventListener('click',() => move(1));
  dialog.addEventListener('keydown',event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  let touch;
  slide.addEventListener('touchstart',e => { touch = e.touches.length === 1 ? e.touches[0] : null; },{passive:true});
  slide.addEventListener('touchend',e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.3) move(dx < 0 ? 1 : -1);
  },{passive:true});
  dialog.addEventListener('close',() => { ++generation; pause(); ready = false; });
  reducedMotion.addEventListener('change',() => { if (reducedMotion.matches) pause(); });
  document.addEventListener('visibilitychange',() => { if (document.hidden && dialog.open) pause(); });
}

function setUpDialogs() {
  for (const dialog of $$('dialog')) {
    dialog.querySelector('[data-close]').addEventListener('click',() => dialog.close());
    dialog.addEventListener('click',event => {
      if (event.target !== dialog) return;
      const {top,left,right,bottom} = dialog.getBoundingClientRect();
      if (event.clientX<left || event.clientX>right || event.clientY<top || event.clientY>bottom) dialog.close();
    });
  }
  const menu = $('#menu-dialog');
  $('[data-menu]').addEventListener('click',event => { event.preventDefault(); menu.showModal(); });
  for (const link of menu.querySelectorAll('nav a')) link.addEventListener('click',() => menu.close());
  const map = $('#map-dialog');
  const mount = $('#map-frame');
  const status = $('#map-status');
  let atlas;
  for (const link of $$('[data-map]')) link.addEventListener('click',async event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    map.showModal();
    try {
      atlas ??= import('./map.js').then(module => module.createAtlas(mount));
      const view = await atlas;
      status.hidden = true;
      $('#center-map').hidden = false;
      if (map.open) view.home();
    } catch {
      atlas = undefined;
      status.textContent = 'Не удалось загрузить карту. Маршрут доступен по ссылке ниже.';
    }
  });
}

function setUpScroll() {
  const hero = $('.hero');
  const dock = $('.mobile-dock');
  const header = $('.masthead');
  new IntersectionObserver(([entry]) => {
    const past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    header.classList.toggle('solid',past);
    dock.hidden = !past;
  },{rootMargin:'-65px 0px 0px 0px'}).observe(hero);

  const links = $$('.main-nav a');
  const sections = links.map(a=>document.querySelector(a.hash));
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of links) {
        if (link.hash === '#' + entry.target.id) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }
  },{rootMargin:'-15% 0px -64% 0px'});
  for (const section of sections) observer.observe(section);
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      reveal.unobserve(entry.target);
    }
  },{threshold:.12});
  for (const el of $$('.room-grid,.reviews-layout,.atlas')) reveal.observe(el);
}

// A small change of viewpoint follows a mouse only while it is over the cover.
// Touch and reduced-motion users get the still composition with no pointer work.
function setUpCamera() {
  const hero = $('.hero');
  const picture = $('.cover-picture');
  const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let frame = 0;
  let x = 0;
  let y = 0;
  function move(event) {
    x = (event.clientX / window.innerWidth - .5) * 9;
    y = (event.clientY / window.innerHeight - .5) * 5;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      picture.style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
      frame = 0;
    });
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    picture.style.removeProperty('translate');
  }
  function update() {
    hero.removeEventListener('pointermove',move);
    if (enabled.matches) hero.addEventListener('pointermove',move,{passive:true});
    else reset();
  }
  hero.addEventListener('pointerleave',reset);
  enabled.addEventListener('change',update);
  update();
}

setUpBarbers();
setUpCatalog();
setUpDialogs();
setUpStory();
setUpScroll();
setUpCamera();
document.documentElement.classList.add('enhanced');
