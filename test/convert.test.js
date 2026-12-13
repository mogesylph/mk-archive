import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, convert } from '../scripts/convert-csv.js';
import { formatGenerationDate } from '../docs/js/data.js';
import { summarize } from '../docs/js/archive.js';

const row = ['2024/02/29', '歌枠', 'https://www.youtube.com/watch?v=BfftC3jWX5w', '1', '0:08:18', '12:13', ' うた ', 'みきとP'];
const expected = {
  date: '2024-02-29', streamTitle: '歌枠', videoId: 'BfftC3jWX5w',
  trackNo: 1, start: 498, end: 733, song: ' うた ', artist: 'みきとP',
};
const csv = fields => convert(fields.join(','), 'songs.csv');

test('ヘッダーなしのCSVとTSV、BOM、空行、原表記', () => {
  assert.deepEqual(csv(row), [expected]);
  assert.deepEqual(convert('\uFEFF\r\n' + row.join('\t'), 'songs.tsv'), [expected]);
});

test('列の並べ替え、セル内改行、区切り文字、引用符', () => {
  const header = '曲名,配信タイトル,YouTube URL,曲順,開始時刻,終了時刻,配信日,アーティスト名';
  const text = header + '\r\n"曲,""名""","歌\r\n枠",https://youtu.be/BfftC3jWX5w?t=3,1,08:18,,2024-02-29,みきとP';
  assert.deepEqual(convert(text, 'a.csv'), [{ ...expected, song: '曲,"名"', streamTitle: '歌\r\n枠', end: null }]);
  const tsv = 'date\tstreamTitle\turl\ttrackNo\tstart\tend\tsong\tartist\n' + row.join('\t');
  assert.deepEqual(convert(tsv, 'a.tsv'), [expected]);
});

test('YouTubeの配信URLと0秒', () => {
  const fields = row.with(2, 'https://youtube.com/live/BfftC3jWX5w?si=abc').with(4, '00:00');
  assert.deepEqual(csv(fields), [{ ...expected, start: 0 }]);
});

test('開始時刻の空欄は0秒と同じ整数で保存し、終了時刻の検証を維持する', () => {
  const blank = row.with(4, '').with(5, '');
  assert.deepEqual(csv(blank), [{ ...expected, start: 0, end: null }]);
  assert.deepEqual(convert(blank.join('\t'), 'songs.tsv'), csv(blank.with(4, '00:00')));
  assert.throws(() => csv(blank.with(5, '00:00')), /1行目.*終了時刻/);
});

test('不正な値は行番号付きで拒否', () => {
  for (const [column, values] of [
    [0, ['2023/02/29', '2024/13/01', '2024/02-01']],
    [1, [' ']], [6, ['']], [7, ['']],
    [2, ['https://youtube.com.evil/watch?v=BfftC3jWX5w', 'https://youtu.be/short', 'https://youtu.be/BfftC3jWX5!', 'javascript:alert(1)']],
    [3, ['0', '-1', '1.1', '1e2']], [4, ['00:60', '0:60:00', '1:2:3', ' ', '----']],
    [5, ['08:18', '08:17', '12:61']],
  ]) {
    for (const value of values) assert.throws(() => csv(row.with(column, value)), /1行目/);
  }
});

test('空入力、列数、ヘッダー、引用符、拡張子', () => {
  for (const text of ['', 'a,b', 'date,date,url,trackNo,start,end,song,artist', 'date,unknown,url,trackNo,start,end,song,artist', '"未完']) {
    assert.throws(() => convert(text, 'a.csv'), /1行目/);
  }
  assert.throws(() => convert(row.join(','), 'a.tsv'), /8列/);
  assert.throws(() => convert('', 'a.txt'), /csv/);
});

test('複数行のセルと空行の後も元ファイルの行番号を示す', () => {
  const text = '\n' + row.with(6, '"曲\n名"').join(',') + '\n\n';
  assert.throws(() => convert(text + row.join(','), 'a.csv'), /5行目.*重複/);
  for (const other of [row.with(0, '2024/03/01'), row.with(1, '別の配信')]) {
    assert.throws(() => convert(text + other.join(','), 'a.csv'), /5行目.*一致/);
  }
});

test('変換成功時にUTCの生成日時を記録し、失敗時は両方のJSONを保持', t => {
  const dir = mkdtempSync(join(tmpdir(), 'songs-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const input = join(dir, 'songs.csv');
  const output = join(dir, 'data/songs.json');
  writeFileSync(input, row.join(','));
  const metadata = join(dir, 'data/metadata.json');
  const before = Date.now();
  assert.equal(build(input, output), 1);
  const { generatedAt } = JSON.parse(readFileSync(metadata));
  assert.equal(new Date(generatedAt).toISOString(), generatedAt);
  assert.ok(Date.parse(generatedAt) >= before && Date.parse(generatedAt) <= Date.now());
  writeFileSync(input, 'invalid');
  assert.throws(() => build(input, output), /1行目/);
  assert.deepEqual(JSON.parse(readFileSync(output)), [expected]);
  assert.deepEqual(JSON.parse(readFileSync(metadata)), { generatedAt });
});

test('8,000件を配信ごとに集約し、日付降順、同日は入力順で表示', () => {
  const data = Array.from({ length: 8000 }, (_, i) => ({ ...expected, trackNo: i + 1 }));
  const recent = { ...expected, date: '2025-01-01', videoId: 'RtEzameQoCY', artist: '別名' };
  const result = summarize([...data, recent, { ...recent, videoId: 'Hhtnc3TpfVo' }]);
  assert.deepEqual(result.streams.map(s => s.videoId), [recent.videoId, 'Hhtnc3TpfVo', expected.videoId]);
  assert.equal(result.streams[2].tracks.size, 8000);
  assert.equal(result.songCount, 2);
  assert.equal(result.artistCount, 2);
  assert.equal(summarize([]).total, 0);
  assert.throws(() => summarize([{ ...expected, videoId: '../invalid' }]));
});

test('引用符内のCRLFを1改行として数える', () => {
  const prefix = '\r\n' + row.with(6, '"曲\r\n名"').join(',') + '\r\n\r\n';
  assert.throws(() => convert(prefix + 'x', 'a.csv'), /5行目.*8列/);
  assert.throws(() => convert(prefix + '"未完', 'a.csv'), /5行目.*引用符/);
});

test('CSV・TSVのミニファイ出力は整形版と件数・順序・文字列を含む全値が一致する', t => {
  const dir = mkdtempSync(join(tmpdir(), 'songs-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const output = join(dir, 'songs.json');
  const records = [expected, { ...expected, trackNo: 2, song: '雪, 月\n花　♪', end: null }];
  const pretty = JSON.stringify(records, null, 2) + '\n';
  for (const [extension, delimiter] of [['csv', ','], ['tsv', '\t']]) {
    const input = join(dir, 'songs.' + extension);
    const second = row.with(3, '2').with(5, '').with(6, '"雪, 月\n花　♪"');
    writeFileSync(input, [row, second].map(fields => fields.join(delimiter)).join('\n'));
    assert.equal(build(input, output), records.length);
    const compact = readFileSync(output, 'utf8');
    assert.equal(compact, JSON.stringify(records));
    assert.equal(JSON.parse(compact).length, JSON.parse(pretty).length);
    assert.deepEqual(JSON.parse(compact), JSON.parse(pretty));
  }
});

test('生成日時を日本時間の年月日に変換し、欠損・不正な日時は表示しない', () => {
  assert.equal(formatGenerationDate('2026-12-31T14:59:59.999Z'), '2026.12.31');
  assert.equal(formatGenerationDate('2026-12-31T15:00:00.000Z'), '2027.01.01');
  for (const value of [undefined, null, '', 0, 'invalid', '2026-02-30T00:00:00.000Z']) {
    assert.equal(formatGenerationDate(value), null);
  }
});
