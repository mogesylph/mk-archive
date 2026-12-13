export const PAGE_SIZE = 50;

const collator = new Intl.Collator('ja', { numeric: true });

export function filterYear(items, year) {
  return year ? items.filter(item => item.date.slice(0, 4) === year) : items;
}

export function searchSongs(songs, { query = '', artist, year, sort } = {}) {
  const keyword = query.trim().toLowerCase();
  const matches = filterYear(songs, year).filter(item => {
    if (artist && item.artist !== artist) return false;
    return !keyword || [item.song, item.artist, item.streamTitle]
      .some(text => text.toLowerCase().includes(keyword));
  });

  return matches.sort((a, b) => {
    if (sort === 'song' || sort === 'artist') {
      const order = collator.compare(a[sort], b[sort]);
      if (order) return order;
    }
    const dateOrder = sort === 'oldest' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
    return dateOrder || a.trackNo - b.trackNo;
  });
}

export function resultPage(results, page) {
  const start = (page - 1) * PAGE_SIZE;
  return results.slice(start, start + PAGE_SIZE);
}
