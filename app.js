const master = document.querySelector('#master');
const search = document.querySelector('#search');
const tabs = [...document.querySelectorAll('[data-cat]')];
const services = [...document.querySelectorAll('.service')];
let category = '';
const normalize = text => text.toLowerCase().replaceAll('ё', 'е').trim();
function filter() {
  let total = 0;
  const query = normalize(search.value);
  for (const row of services) {
    const prices = JSON.parse(row.dataset.masters);
    const available = !master.value || Object.hasOwn(prices, master.value);
    const matches = normalize(row.dataset.name + ' ' + row.querySelector('.service-body p').textContent).includes(query);
    row.hidden = !available || !matches || Boolean(category && row.dataset.category !== category);
    row.open = false;
    for (const link of row.querySelectorAll('[data-rate]')) {
      link.hidden = Boolean(master.value && link.dataset.rate !== master.value);
    }
    if (!row.hidden) total++;
    const price = prices[master.value];
    row.querySelector('.amount').textContent = price === undefined ? row.dataset.default : price === 0 ? 'Бесплатно' : (row.dataset.from === 'true' ? 'от ' : '') + price.toLocaleString('ru-RU') + ' ₽';
  }
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(category === tab.dataset.cat));
  document.querySelector('#count').textContent = 'Услуг в списке: ' + total;
  document.querySelector('#empty').hidden = total > 0;
}
function chooseMaster(name) {
  master.value = name;
  search.value = category = '';
  filter();
}
master.addEventListener('change', filter);
search.addEventListener('input', () => { category = ''; filter(); });
for (const tab of tabs) tab.addEventListener('click', () => { category = tab.dataset.cat; search.value = ''; filter(); });
for (const link of document.querySelectorAll('[data-person]')) link.addEventListener('click', () => chooseMaster(link.dataset.person));
document.querySelector('#reset').addEventListener('click', () => chooseMaster(''));
filter();
const film = document.querySelector('.film');
const frames = [...film.children];
function updateArrows() {
  document.querySelector('#back').disabled = film.scrollLeft <= 1;
  document.querySelector('#next').disabled = film.scrollLeft >= film.scrollWidth - film.clientWidth - 2;
}
for (const [id, direction] of [['back', -1], ['next', 1]]) {
  document.getElementById(id).addEventListener('click', () => {
    const step = frames[1].offsetLeft - frames[0].offsetLeft;
    film.scrollTo({left: (Math.round(film.scrollLeft / step) + direction) * step, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });
}
film.addEventListener('scroll', updateArrows, {passive:true});
window.addEventListener('resize', updateArrows);
updateArrows();
