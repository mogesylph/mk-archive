import test from 'node:test';
import assert from 'node:assert/strict';
import { statistics, singingHistory } from '../docs/js/ranking.js';
import { summarize, youtubeUrl } from '../docs/js/archive.js';

const record = {
  date: '2026-02-01', videoId: 'BfftC3jWX5w', streamTitle: '歌枠',
  trackNo: 1, start: 123, end: null, artist: 'B', song: '月 & 星',
};
const songs = [
  record,
  { ...record, trackNo: 2, artist: 'A' },
  { ...record, trackNo: 3, artist: 'A' },
  { ...record, trackNo: 4 },
  { ...record, trackNo: 5, song: 'あさ' },
  { ...record, trackNo: 6, song: 'あめ', artist: 'C' },
  { ...record, date: '2025-02-02', videoId: 'qknw09LJf38' },
  { ...record, date: '2026-12-10', videoId: 'RtEzameQoCY', song: '空', artist: 'D' },
];

test('同名の曲をアーティスト別に集計し、同数は曲名・アーティスト順で競技順位を付ける', () => {
  const stats = statistics(songs, '2026');
  assert.deepEqual(stats.songs.map(r => [r.rank, r.song, r.artist, r.count]), [
    [1, '月 & 星', 'A', 2], [1, '月 & 星', 'B', 2],
    [3, 'あさ', 'B', 1], [3, 'あめ', 'C', 1], [3, '空', 'D', 1],
  ]);
  assert.equal(stats.total, 7);
  assert.equal(stats.streamCount, 2);
  assert.equal(stats.songCount, 5);
  assert.equal(stats.artistCount, 4);
});

test('アーティストごとに複数曲の歌唱を合算し、同じ曲は1曲と数える', () => {
  assert.deepEqual(statistics(songs, '2026').artists, [
    { rank: 1, artist: 'B', count: 3, songCount: 2 },
    { rank: 2, artist: 'A', count: 2, songCount: 1 },
    { rank: 3, artist: 'C', count: 1, songCount: 1 },
    { rank: 3, artist: 'D', count: 1, songCount: 1 },
  ]);
});

test('全期間は年ごとの推移とホームと同じサマリーを返す', () => {
  const all = statistics(songs);
  const home = summarize(songs);
  assert.deepEqual(all.trend, [[2025, 1], [2026, 7]]);
  assert.equal(all.songs[0].count, 3);
  assert.equal(all.streamCount, home.streams.length);
  for (const key of ['total', 'songCount', 'artistCount']) assert.equal(all[key], home[key]);
});

test('年指定は空の月も含めて1月から12月を返す', () => {
  assert.deepEqual(statistics(songs, '2026').trend.map(([, n]) => n), [0,6,0,0,0,0,0,0,0,0,0,1]);
  const empty = statistics(songs, '2024');
  assert.equal(empty.total, 0);
  assert.deepEqual(empty.trend, Array.from({ length: 12 }, (_, i) => [i + 1, 0]));
  assert.deepEqual(empty.artists, []);
  assert.deepEqual(empty.songs, []);
  assert.deepEqual(statistics([]).trend, []);
});

test('曲とアーティストの履歴は完全一致・期間内・日付降順・同日曲順', () => {
  const filter = { song: record.song, artist: 'B' };
  const history = singingHistory(songs, filter);
  assert.deepEqual(history, [songs[0], songs[3], songs[6]]);
  assert.deepEqual(singingHistory(songs, { ...filter, year: '2025' }), [songs[6]]);
  assert.deepEqual(singingHistory(songs, { year: '2026', artist: 'B' }), [songs[0], songs[3], songs[4]]);
  assert.equal(youtubeUrl(history[0].videoId, history[0].start), 'https://www.youtube.com/watch?v=BfftC3jWX5w&t=123s');
});

test('2万件の歌唱を元データの順序を変えず集計する', () => {
  const data = Array.from({ length: 20000 }, (_, i) => ({ ...record, trackNo: i + 1, song: '曲' + (i % 5000) }));
  const result = statistics(data);
  assert.equal(result.songs.length, 5000);
  assert.equal(result.songs[4999].rank, 1);
  assert.equal(result.artists[0].count, 20000);
  assert.equal(data[1].song, '曲1');
});
