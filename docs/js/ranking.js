import { filterYear } from './search.js';
import { songKey } from './archive.js';

const compare = new Intl.Collator('ja', { numeric: true }).compare;

function ranked(entries) {
  const rows = [...entries].sort((a, b) =>
    b.count - a.count || compare(a.song ?? '', b.song ?? '') || compare(a.artist, b.artist));
  let rank = 0;
  return rows.map((row, index) => {
    if (index === 0 || row.count !== rows[index - 1].count) rank = index + 1;
    return { ...row, rank };
  });
}

export function statistics(songs, year = '') {
  const records = filterYear(songs, year);
  const videos = new Set();
  const titles = new Map();
  const artists = new Map();
  const periods = new Map();
  if (year) {
    for (let month = 1; month <= 12; month++) periods.set(month, 0);
  }
  for (const item of records) {
    const { song, artist, date, videoId } = item;
    videos.add(videoId);
    const period = Number(year ? date.slice(5, 7) : date.slice(0, 4));
    periods.set(period, (periods.get(period) ?? 0) + 1);

    const key = songKey(item);
    if (!artists.has(artist)) artists.set(artist, { artist, count: 0, songCount: 0 });
    if (!titles.has(key)) {
      titles.set(key, { song, artist, count: 0 });
      artists.get(artist).songCount++;
    }
    titles.get(key).count++;
    artists.get(artist).count++;
  }
  return {
    total: records.length, streamCount: videos.size, songCount: titles.size, artistCount: artists.size,
    songs: ranked(titles.values()),
    artists: ranked(artists.values()),
    trend: [...periods].sort(([a], [b]) => a - b),
  };
}

export function singingHistory(songs, { year, artist, song }) {
  return filterYear(songs, year)
    .filter(item => item.artist === artist && (song == null || item.song === song))
    .sort((a, b) => b.date.localeCompare(a.date) || a.trackNo - b.trackNo);
}
