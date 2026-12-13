function validSong(item) {
  return item && [item.videoId, item.date, item.streamTitle, item.song, item.artist]
    .every(value => typeof value === 'string' && value.trim())
    && /^[\w-]{11}$/.test(item.videoId)
    && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    && Number.isFinite(Date.parse(item.date))
    && new Date(item.date).toISOString().startsWith(item.date)
    && Number.isSafeInteger(item.trackNo) && item.trackNo > 0
    && Number.isSafeInteger(item.start) && item.start >= 0
    && (item.end === null || (Number.isSafeInteger(item.end) && item.end > item.start));
}

export function summarize(songs) {
  const streams = new Map();
  const titles = new Set();
  const artists = new Set();
  for (const [index, song] of songs.entries()) {
    if (!validSong(song)) throw new Error(`${index + 1}件目の歌唱データが不正です`);
    const { videoId, date, streamTitle, trackNo, artist } = song;
    if (!streams.has(videoId)) {
      streams.set(videoId, { videoId, date, streamTitle, tracks: new Set() });
    }
    const stream = streams.get(videoId);
    if (stream.date !== date || stream.streamTitle !== streamTitle || stream.tracks.has(trackNo)) {
      throw new Error(videoId + ' の配信情報が一致しません');
    }
    stream.tracks.add(trackNo);
    titles.add(JSON.stringify([song.song, artist]));
    artists.add(artist);
  }
  return {
    streams: [...streams.values()].sort((a, b) => b.date.localeCompare(a.date)),
    total: songs.length, songCount: titles.size, artistCount: artists.size,
  };
}
