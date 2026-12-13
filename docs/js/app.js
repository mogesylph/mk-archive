import { setupStatistics } from './statistics-view.js';
import { loadSongs, loadGenerationDate } from './data.js';
import { summarize, setlist, youtubeUrl } from './archive.js';
import { filterYear, searchSongs, resultPage, PAGE_SIZE } from './search.js';

const select = selector => document.querySelector(selector);
const status = select('#status');

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function preview(videoId) {
  const box = element('div', undefined, 'preview');
  const image = element('img');
  image.loading = 'lazy';
  image.alt = '';
  image.onerror = () => image.remove();
  image.onload = () => {
    if (image.naturalWidth <= 120) image.remove();
  };
  image.src = 'https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg';
  box.append(image);
  return box;
}

function streamMeta({ date, tracks }) {
  const time = element('time', date.replaceAll('-', '.'));
  time.dateTime = date;
  const meta = element('div', undefined, 'meta');
  meta.append(time, element('span', '♫ ' + tracks.size + ' 曲'));
  return meta;
}

function createCard(stream, heading) {
  const item = element('li');
  const link = element('a');
  link.href = '#setlist/' + stream.videoId;
  link.append(preview(stream.videoId), streamMeta(stream), element(heading, stream.streamTitle, 'card-title'));
  link.setAttribute('aria-label', `${stream.date} ${stream.streamTitle} ${stream.tracks.size}曲のセットリスト`);
  item.append(link);
  return item;
}

function setupCards(cards, more, streams, yearSelect) {
  let visible = streams;
  function showNext() {
    const start = cards.childElementCount;
    const size = yearSelect ? 24 : start ? 8 : 4;
    const heading = yearSelect ? 'h2' : 'h3';
    cards.append(...visible.slice(start, start + size).map(stream => createCard(stream, heading)));
    more.hidden = cards.childElementCount >= visible.length;
    if (start) cards.children[start].querySelector('a').focus();
  }
  function refresh() {
    if (yearSelect) {
      visible = filterYear(streams, yearSelect.value);
      select('#archiveCount').textContent = visible.length + ' 配信';
    }
    cards.replaceChildren();
    showNext();
  }
  yearSelect?.addEventListener('change', refresh);
  more.addEventListener('click', showNext);
  refresh();
}

function playback(videoId, label, start) {
  const link = element('a', label, 'play');
  link.href = youtubeUrl(videoId, start);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function timestamp(seconds) {
  const pad = n => String(n).padStart(2, '0');
  return [Math.floor(seconds / 3600), pad(Math.floor(seconds / 60) % 60), pad(seconds % 60)].join(':');
}

function trackRow(song, inSetlist) {
  const row = element('li');
  const name = element('div', undefined, 'song');
  name.append(element('strong', song.song), element('span', song.artist));
  if (inSetlist) {
    row.append(element('span', String(song.trackNo).padStart(2, '0'), 'number'), name);
  } else {
    const source = element('a', undefined, 'source');
    source.href = '#setlist/' + song.videoId;
    source.append(element('span', song.date + '　セットリスト →'), element('div', song.streamTitle));
    row.append(name, source);
  }
  if (song.start === 0) {
    row.append(element('span', '----'));
    return row;
  }
  const time = timestamp(song.start);
  const link = playback(song.videoId, '▶ ' + time, song.start);
  link.setAttribute('aria-label', `${song.song}をYouTubeで${time}から再生（新しいタブ）`);
  row.append(link);
  return row;
}

function showDetail(stream) {
  const detail = select('#detail');
  if (!stream) {
    detail.textContent = '指定された配信が見つかりません。';
    return;
  }
  const summary = element('div', undefined, 'summary');
  const info = element('div');
  info.append(streamMeta(stream), element('h2', stream.streamTitle),
    playback(stream.videoId, '▶ 配信全体をYouTubeで開く ↗'));
  summary.append(preview(stream.videoId), info);
  const list = element('ol', undefined, 'tracks');
  list.append(...setlist(stream).map(song => trackRow(song, true)));
  detail.replaceChildren(summary, list);
}

function setupSearch(songs) {
  const form = select('#filters');
  const count = select('#resultCount');
  const prev = select('#prev');
  const next = select('#next');
  let matches;
  let page;
  function render(number) {
    page = number;
    const pages = Math.ceil(matches.length / PAGE_SIZE);
    const batch = resultPage(matches, page);
    const offset = (page - 1) * PAGE_SIZE;
    count.textContent = matches.length
      ? `全${matches.length}件中 ${offset + 1}〜${offset + batch.length}件`
      : '0件　該当する楽曲がありません。条件を変えてお試しください。';
    select('#results').replaceChildren(...batch.map(song => trackRow(song, false)));
    select('#pager').hidden = pages <= 1;
    select('#pageNumber').textContent = `${page} / ${pages}`;
    prev.disabled = page === 1;
    next.disabled = page >= pages;
  }
  function refresh() {
    matches = searchSongs(songs, Object.fromEntries(new FormData(form)));
    render(1);
  }
  function goTo(number) {
    render(number);
    count.focus({ preventScroll: true });
    count.scrollIntoView();
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', refresh);
  form.addEventListener('reset', () => queueMicrotask(refresh));
  prev.addEventListener('click', () => goTo(page - 1));
  next.addEventListener('click', () => goTo(page + 1));
  refresh();
}

function setupViews(songs, streams) {
  const archiveYear = select('#archiveYear');
  const years = new Set(streams.map(stream => stream.date.slice(0, 4)));
  for (const year of years) {
    archiveYear.add(new Option(year + '年', year));
    select('[name=year]').add(new Option(year + '年', year));
  }
  setupCards(select('#cards'), select('#more'), streams);
  const stats = setupStatistics(songs, years, trackRow);
  const initialized = new Set();
  const origins = new Map();
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link?.hash.startsWith('#setlist/') || link?.hash.startsWith('#history?')) {
      origins.set(link.closest('[data-view]').dataset.view, link);
    } else if (link?.closest('header')) origins.clear();
  });

  function route() {
    const hash = location.hash.slice(1);
    const period = /^numbers(?:\/(\d{4}))?$/.exec(hash);
    const view = period ? 'numbers' : hash.startsWith('history?') ? 'history'
      : hash.startsWith('setlist/') ? 'setlist'
      : ['search', 'streams'].includes(hash) ? hash : 'home';
    for (const section of document.querySelectorAll('[data-view]')) {
      section.hidden = section.dataset.view !== view;
    }
    const active = view === 'setlist' ? 'streams' : view === 'history' ? 'numbers' : hash === 'about' ? hash : view;
    for (const link of document.querySelectorAll('nav a')) {
      if (link.hash === '#' + active) {
        link.setAttribute('aria-current', 'page');
        const nav = link.parentElement;
        if (nav.scrollWidth > nav.clientWidth) {
          nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
        }
      } else link.removeAttribute('aria-current');
    }
    if (view === 'search' && !initialized.has(view)) {
      const artists = [...new Set(songs.map(song => song.artist))];
      const artistSelect = select('[name=artist]');
      artists.sort(new Intl.Collator('ja', { numeric: true }).compare);
      for (const artist of artists) artistSelect.add(new Option(artist, artist));
      setupSearch(songs);
    }
    if (view === 'streams' && !initialized.has(view)) {
      setupCards(select('#archiveCards'), select('#archiveMore'), streams, archiveYear);
    }
    if (view === 'numbers') stats.showNumbers(period[1] ?? '');
    if (view === 'history') stats.showHistory(hash.slice('history?'.length));
    initialized.add(view);
    if (view === 'setlist') showDetail(streams.find(stream => hash === 'setlist/' + stream.videoId));

    const origin = origins.get(view);
    if (origin && !origin.closest('[hidden]') && origin.isConnected) {
      origin.focus({ preventScroll: true });
      origin.scrollIntoView({ block: 'center' });
      origins.delete(view);
    } else if (['latest', 'about'].includes(hash)) {
      document.getElementById(hash).scrollIntoView();
    } else {
      window.scrollTo(0, 0);
      if (view !== 'home' && document.activeElement !== select('#statsYear')) {
        const heading = select('.page:not([hidden]) h1');
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
  }
  window.addEventListener('hashchange', route);
  route();
}

async function init() {
  const songs = await loadSongs();
  const { streams, total, songCount, artistCount } = summarize(songs);
  if (!streams.length) {
    status.textContent = '歌枠はまだ登録されていません。';
  } else {
    status.hidden = true;
  }
  select('#streamCount').textContent = streams.length;
  select('#total').textContent = total.toLocaleString('ja-JP');
  select('#songCount').textContent = songCount.toLocaleString('ja-JP');
  select('#artistCount').textContent = artistCount;
  select('#homeNumbers').hidden = false;
  setupViews(songs, streams);
}

loadGenerationDate().then(date => {
  if (!date) return;
  const time = select('#generatedAt');
  time.dateTime = date.generatedAt;
  time.textContent = date.label;
  select('footer').hidden = false;
});

init().catch(error => {
  console.error(error);
  status.hidden = false;
  status.textContent = '配信データを読み込めませんでした。時間をおいて再読み込みしてください。';
});
