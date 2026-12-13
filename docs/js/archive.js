function validVideoId(id) {
  return typeof id === 'string' && /^[\w-]{11}$/.test(id);
}

function validStart(start) {
  return Number.isSafeInteger(start) && start >= 0;
}

export function youtubeUrl(videoId, start) {
  if (!validVideoId(videoId) || (start !== undefined && !validStart(start))) {
    throw new Error('動画IDまたは開始時刻が不正です');
  }
  const url = new URL('https://www.youtube.com/watch');
  url.searchParams.set('v', videoId);
  if (start !== undefined) url.searchParams.set('t', start + 's');
  return url.href;
}

export function setlist(stream) {
  return [...stream.tracks.values()].sort((a, b) => a.trackNo - b.trackNo);
}

function validSong(item) {
  return item && [item.videoId, item.date, item.streamTitle, item.song, item.artist]
    .every(value => typeof value === 'string' && value.trim())
    && validVideoId(item.videoId)
    && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    && Number.isFinite(Date.parse(item.date))
    && new Date(item.date).toISOString().startsWith(item.date)
    && Number.isSafeInteger(item.trackNo) && item.trackNo > 0
    && validStart(item.start)
    && (item.end === null || (Number.isSafeInteger(item.end) && item.end > item.start));
}

export function songKey({ song, artist }) {
  return JSON.stringify([song, artist]);
}

export function summarize(songs) {
  const streams = new Map();
  const titles = new Set();
  const artists = new Set();
  for (const [index, song] of songs.entries()) {
    if (!validSong(song)) throw new Error(`${index + 1}件目の歌唱データが不正です`);
    const { videoId, date, streamTitle, trackNo, artist } = song;
    if (!streams.has(videoId)) {
      streams.set(videoId, { videoId, date, streamTitle, tracks: new Map() });
    }
    const stream = streams.get(videoId);
    if (stream.date !== date || stream.streamTitle !== streamTitle || stream.tracks.has(trackNo)) {
      throw new Error(videoId + ' の配信情報が一致しません');
    }
    stream.tracks.set(trackNo, song);
    titles.add(songKey(song));
    artists.add(artist);
  }
  return {
    streams: [...streams.values()].sort((a, b) => b.date.localeCompare(a.date)),
    total: songs.length, songCount: titles.size, artistCount: artists.size,
  };
}
