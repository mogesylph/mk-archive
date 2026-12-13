import { statistics, singingHistory } from './ranking.js';

function text(label, className) {
  const span = document.createElement('span');
  span.textContent = label;
  span.className = className;
  return span;
}

function bar(count, max) {
  const track = document.createElement('span');
  track.className = 'bar-track';
  track.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('span');
  fill.style.width = (max ? count / max * 100 : 0) + '%';
  track.append(fill);
  return track;
}

function rankRow(entry, year, max) {
  const { rank, artist, song, count, songCount } = entry;
  const params = new URLSearchParams({ artist });
  if (year) params.set('year', year);
  if (song !== undefined) params.set('song', song);
  const row = document.createElement('li');
  if (rank <= 3) row.dataset.rank = rank;
  const link = document.createElement('a');
  link.href = '#history?' + params;
  const label = text(song ?? artist, 'rank-name');
  label.append(text(song === undefined ? songCount + '曲' : artist, 'rank-sub'));
  link.append(text(rank + '位', 'rank-position'), label, text(count + '回', 'rank-count'));
  if (max) link.append(bar(count, max));
  row.append(link);
  return row;
}

function renderRanking(section, entries, year) {
  const list = section.querySelector('ol');
  const more = section.querySelector('button');
  list.replaceChildren();
  section.querySelector('h2').textContent = section.id === 'songRanking'
    ? `曲ランキング（全${entries.length}曲）` : `アーティストランキング（全${entries.length}組）`;
  function append() {
    const start = list.childElementCount;
    const batch = entries.slice(start, start + (start ? 20 : 10));
    for (const entry of batch) list.append(rankRow(entry, year, start ? 0 : entries[0].count));
    more.hidden = list.childElementCount >= entries.length;
    if (start) list.children[start].firstElementChild.focus();
  }
  more.onclick = append;
  append();
}

function renderTrend(trend, year) {
  document.querySelector('.trend h2').textContent = year ? year + '年の月別歌唱回数' : '年別歌唱回数';
  const list = document.querySelector('.trend ul');
  const max = Math.max(0, ...trend.map(([, count]) => count));
  list.replaceChildren();
  for (const [period, count] of trend) {
    const row = document.createElement('li');
    row.append(text(period + (year ? '月' : '年'), 'period'), bar(count, max), text(count + '回', 'rank-count'));
    list.append(row);
  }
}

function statsHash(year) {
  return year ? '#numbers/' + year : '#numbers';
}

export function setupStatistics(songs, years, trackRow) {
  const picker = document.querySelector('#statsYear');
  for (const year of years) picker.add(new Option(year + '年', year));
  picker.addEventListener('change', () => { location.hash = statsHash(picker.value); });

  // 同じ期間に戻ったときは追加表示した行とリンクのフォーカスを維持する。
  let shownYear;
  let shownHistory;
  function showNumbers(year) {
    if (shownYear === year) {
      picker.value = year;
      return;
    }
    if (year && !years.has(year) && ![...picker.options].some(option => option.value === year)) {
      picker.add(new Option(year + '年（記録なし）', year));
    }
    picker.value = year;
    const stats = statistics(songs, year);
    const values = [stats.total, stats.streamCount, stats.songCount, stats.artistCount];
    document.querySelectorAll('#statsSummary b').forEach((node, i) => {
      node.textContent = values[i].toLocaleString('ja-JP');
    });
    renderRanking(document.querySelector('#songRanking'), stats.songs, year);
    renderRanking(document.querySelector('#artistRanking'), stats.artists, year);
    renderTrend(stats.trend, year);
    shownYear = year;
  }

  function showHistory(query) {
    if (shownHistory === query) return;
    const params = new URLSearchParams(query);
    const year = params.get('year') ?? '';
    const artist = params.get('artist');
    const song = params.get('song');
    const matches = singingHistory(songs, { year, artist, song });
    document.querySelector('#backToStats').href = statsHash(/^\d{4}$/.test(year) ? year : '');
    document.querySelector('#historyTitle').textContent = song ? song + ' ／ ' + artist : artist;
    document.querySelector('#historyCount').textContent =
      (year ? year + '年' : '全期間') + ' ・ ' + (matches.length ? matches.length + '回' : '歌唱記録がありません。');
    const list = document.querySelector('#historyTracks');
    const more = document.querySelector('#historyMore');
    list.replaceChildren();
    function append() {
      const start = list.childElementCount;
      for (const item of matches.slice(start, start + 50)) list.append(trackRow(item, false));
      more.hidden = list.childElementCount >= matches.length;
      if (start) list.children[start].querySelector('a').focus();
    }
    more.onclick = append;
    append();
    shownHistory = query;
  }
  return { showNumbers, showHistory };
}
