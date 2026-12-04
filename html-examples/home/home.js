
import { language, searchableCopy, text } from '../common/riffs-language.js';

const grid = document.querySelector('#entries');
const search = document.querySelector('.search');
const input = search.elements.q;
const empty = document.querySelector('#empty');
const categoryButtons = [...document.querySelectorAll('button[data-category]')];
const densityButtons = [...document.querySelectorAll('button[data-density]')];
const normalize = value => value.normalize('NFKC').trim().toLowerCase();
const previews = new Map();
let category = 'all';
const records = [...grid.querySelectorAll('.entry')].map(entry => {
  const video = entry.querySelector('video');
  const button = entry.querySelector('.preview');
  const record = {entry, video, keywords: normalize(searchableCopy(entry)),
    categories: entry.dataset.categories.split(' '), inView: false, userPaused: matchMedia('(prefers-reduced-motion: reduce)').matches};
  previews.set(video, record);
  function label() {
    const name = video.paused ? text('Play preview', '播放预览') : text('Pause preview', '暂停预览');
    button.setAttribute('aria-label', name);
    button.title = name;
    button.dataset.playing = String(!video.paused);
  }
  button.hidden = false;
  label();
  for (const event of ['play','pause']) video.addEventListener(event, label);
  language.addEventListener('change', label);
  button.addEventListener('click', () => {
    record.userPaused = !video.paused;
    syncPreview(record);
  });
  return record;
});

document.querySelector('#count').textContent = String(records.length);

function syncPreview(record) {
  const {video} = record;
  video.autoplay = false;
  if (record.entry.hidden || !record.inView || document.hidden || record.userPaused) {
    video.pause();
    return;
  }
  if (!video.hasAttribute('src')) video.src = video.dataset.src;
  if (video.paused) video.play().catch(() => {});
}
const observer = new IntersectionObserver(changes => {
  for (const change of changes) {
    const record = previews.get(change.target);
    record.inView = change.isIntersecting;
    syncPreview(record);
  }
});
for (const record of records) observer.observe(record.video);
document.addEventListener('visibilitychange', () => records.forEach(syncPreview));

function filter(updateUrl = true) {
  const words = normalize(input.value).split(/\s+/).filter(Boolean);
  let count = 0;
  for (const record of records) {
    const match = (category === 'all' || record.categories.includes(category)) && words.every(word => record.keywords.includes(word));
    if (record.entry.hidden === match) {
      record.entry.hidden = !match;
      syncPreview(record);
    }
    if (match) count++;
  }
  for (const button of categoryButtons) button.setAttribute('aria-pressed', String(button.dataset.category === category));
  empty.hidden = count !== 0;
  document.querySelector('#results-status').textContent = text(count + (count === 1 ? ' project' : ' projects'), count + ' 个作品');
  if (updateUrl) {
    const url = new URL(location.href);
    if (input.value.trim()) url.searchParams.set('q', input.value.trim()); else url.searchParams.delete('q');
    if (category !== 'all') url.searchParams.set('category', category); else url.searchParams.delete('category');
    history.replaceState(history.state, '', url);
  }
}
function restore() {
  const params = new URL(location.href).searchParams;
  category = categoryButtons.find(button => button.dataset.category === params.get('category'))?.dataset.category || 'all';
  input.value = params.get('q') || '';
  filter(false);
}
function setDensity(value) {
  grid.dataset.density = value === 'compact' ? 'compact' : 'standard';
  for (const button of densityButtons) button.setAttribute('aria-pressed', String(button.dataset.density === grid.dataset.density));
}
const densityKey = 'flamo.riffs.gallery.density';
try { setDensity(localStorage.getItem(densityKey)); } catch { setDensity('standard'); }
for (const button of densityButtons) button.addEventListener('click', () => {
  setDensity(button.dataset.density);
  try { localStorage.setItem(densityKey, grid.dataset.density); } catch {}
});
for (const button of categoryButtons) button.addEventListener('click', () => { category = button.dataset.category; filter(); });
search.addEventListener('submit', event => { event.preventDefault(); filter(); });
input.addEventListener('input', () => filter());
empty.querySelector('button').addEventListener('click', () => { category = 'all'; input.value = ''; filter(); input.focus(); });
document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.altKey && !event.ctrlKey && !event.metaKey &&
      !document.querySelector('dialog[open]') && !event.target.closest('input,textarea,[contenteditable="true"]')) {
    event.preventDefault();
    input.focus();
  }
});
language.addEventListener('change', () => filter(false));
window.addEventListener('popstate', restore);
window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
restore();
