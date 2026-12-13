import test from 'node:test';
import assert from 'node:assert/strict';
import { filterYear, searchSongs, resultPage } from '../docs/js/search.js';
import { summarize, setlist, youtubeUrl } from '../docs/js/archive.js';

const first = {
  videoId: 'BfftC3jWX5w', streamTitle: '【秋の歌枠】Karaoke',
  date: '2025-10-01', trackNo: 1, start: 498, end: null,
  song: 'いーある☆[Live]！', artist: 'みきとP',
};
const second = { ...first, trackNo: 2, start: 810, song: 'あい', artist: 'DECO*27' };
const latest = { ...first, date: '2026-05-02', streamTitle: '春', videoId: 'qknw09LJf38' };
const songs = [second, latest, first];

test('日本語・記号をそのまま検索し、英字の大小と前後の空白を無視する', () => {
  assert.deepEqual(searchSongs(songs, { query: ' ある☆[liVE]！ ' }), [latest, first]);
  assert.deepEqual(searchSongs(songs, { query: 'deco*2' }), [second]);
  assert.deepEqual(searchSongs(songs, { query: '枠】kara' }), [first, second]);
  assert.deepEqual(searchSongs(songs, { query: '見つからない' }), []);
  assert.deepEqual(searchSongs([], {}), []);
});

test('アーティストと年を完全一致で絞り込み、キーワードとANDで組み合わせる', () => {
  assert.deepEqual(searchSongs(songs, { artist: 'みきとP' }), [latest, first]);
  assert.deepEqual(searchSongs(songs, { artist: 'みきと' }), []);
  assert.deepEqual(searchSongs(songs, { year: '2025' }), [first, second]);
  const filters = { query: '秋', artist: 'みきとP', year: '2025' };
  assert.deepEqual(searchSongs(songs, filters), [first]);
  assert.deepEqual(searchSongs(songs, { ...filters, year: '2026' }), []);
});

test('4種類の並び順と同日曲順を維持し、元の配列を変更しない', () => {
  const a = { ...first, song: 'A', artist: 'B' };
  const b = { ...second, song: 'B', artist: 'A' };
  assert.deepEqual(searchSongs(songs), [latest, first, second]);
  assert.deepEqual(searchSongs(songs, { sort: 'oldest' }), [first, second, latest]);
  assert.deepEqual(searchSongs([b, a], { sort: 'song' }), [a, b]);
  assert.deepEqual(searchSongs([a, b], { sort: 'artist' }), [b, a]);
  assert.deepEqual(songs, [second, latest, first]);
});

test('8,001件を50件ずつ表示し最後の1件まで取得できる', () => {
  const data = Array.from({ length: 8001 }, (_, i) => ({ ...first, trackNo: i + 1 }));
  const matches = searchSongs(data, { query: 'みきと' });
  assert.equal(matches.length, 8001);
  assert.equal(resultPage(matches, 1).length, 50);
  assert.equal(resultPage(matches, 2)[0].trackNo, 51);
  assert.deepEqual(resultPage(matches, 161), [data.at(-1)]);
  assert.deepEqual(resultPage([], 1), []);
});

test('動画IDで集約し、配信年と曲順でセットリストを取得する', () => {
  const { streams } = summarize(songs);
  assert.equal(streams.length, 2);
  assert.deepEqual(filterYear(streams, '2025'), [streams[1]]);
  assert.deepEqual(setlist(streams[1]), [first, second]);
  assert.throws(() => summarize([first, first]));
});

test('配信全体、曲の開始秒、0秒、無効な動画IDと秒数', () => {
  const url = 'https://www.youtube.com/watch?v=BfftC3jWX5w';
  assert.equal(youtubeUrl(first.videoId), url);
  assert.equal(youtubeUrl(first.videoId, 0), url + '&t=0s');
  assert.equal(youtubeUrl(first.videoId, first.start), url + '&t=498s');
  for (const time of [-1, 1.1, '45', null, NaN, Infinity]) {
    assert.throws(() => youtubeUrl(first.videoId, time));
  }
  for (const id of ['short', 'AAA/AAAAAAA', '1234567890&', null]) {
    assert.throws(() => youtubeUrl(id, 0));
  }
});
