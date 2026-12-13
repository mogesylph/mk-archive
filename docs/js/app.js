import { loadSongs } from './data.js';
import { summarize } from './archive.js';

const cards = document.querySelector('#cards');
const more = document.querySelector('#more');
const status = document.querySelector('#status');

function createCard({ videoId, date, streamTitle, tracks }) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = 'https://www.youtube.com/watch?v=' + videoId;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  const preview = document.createElement('div');
  preview.className = 'preview';
  const image = document.createElement('img');
  image.loading = 'lazy';
  image.alt = '';
  image.onerror = () => image.remove();
  image.onload = () => {
    // YouTubeが未登録画像の代わりに小さい画像を返す場合もある。
    if (image.naturalWidth <= 120) image.remove();
  };
  image.src = 'https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg';
  preview.append(image);

  const time = document.createElement('time');
  time.dateTime = date;
  time.textContent = date.replaceAll('-', '.');
  const count = document.createElement('span');
  count.textContent = '♫ ' + tracks.size + ' 曲';
  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.append(time, count);
  const title = document.createElement('h3');
  title.textContent = streamTitle;
  link.setAttribute('aria-label', `${date} ${streamTitle} ${tracks.size}曲 YouTubeで開く（新しいタブ）`);
  link.append(preview, meta, title);
  item.append(link);
  return item;
}

async function init() {
  const { streams, total, songCount, artistCount } = summarize(await loadSongs());
  if (!streams.length) {
    status.textContent = '歌枠はまだ登録されていません。';
    return;
  }
  status.hidden = true;
  document.querySelector('#streamCount').textContent = streams.length;
  document.querySelector('#total').textContent = total.toLocaleString('ja-JP');
  document.querySelector('#songCount').textContent = songCount.toLocaleString('ja-JP');
  document.querySelector('#artistCount').textContent = artistCount;
  document.querySelector('#numbers').hidden = false;

  function showNext() {
    const start = cards.childElementCount;
    const batch = streams.slice(start, start + (start ? 8 : 4));
    cards.append(...batch.map(createCard));
    more.hidden = cards.childElementCount === streams.length;
    if (start) cards.children[start].querySelector('a').focus();
  }
  showNext();
  more.addEventListener('click', showNext);
}

init().catch(error => {
  console.error(error);
  status.hidden = false;
  status.textContent = '配信データを読み込めませんでした。時間をおいて再読み込みしてください。';
});
