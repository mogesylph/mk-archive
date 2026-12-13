import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'csv-parse/sync';

const fields = {
  date: ['配信日', '日付'],
  streamTitle: ['配信タイトル', 'タイトル'],
  url: ['YouTube URL', 'YouTubeURL', 'youtubeUrl', '動画URL'],
  trackNo: ['曲順'],
  start: ['開始時刻', '開始時間'],
  end: ['終了時刻', '終了時間'],
  song: ['曲名'],
  artist: ['アーティスト名', 'アーティスト'],
};
const keys = Object.keys(fields);
const aliases = new Map();
for (const key of keys) {
  for (const name of [key, ...fields[key]]) aliases.set(name.toLowerCase(), key);
}

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function parseDate(value) {
  const match = /^(\d{4})([/-])(\d{1,2})\2(\d{1,2})$/.exec(value);
  check(match, '配信日の形式が不正です');
  const [, year, , month, day] = match;
  const date = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
  const parsed = new Date(date);
  check(+year > 0 && !isNaN(parsed) && parsed.toISOString().startsWith(date), '存在しない配信日です');
  return date;
}

function seconds(value, label) {
  const match = /^(?:(\d+):)?([0-5]\d):([0-5]\d)$/.exec(value);
  check(match, label + 'は H:MM:SS または MM:SS で指定してください');
  const total = Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
  check(Number.isSafeInteger(total), label + 'が大きすぎます');
  return total;
}

function videoIdFrom(value) {
  const error = 'YouTube URL が不正です';
  check(/^https?:\/\/[^\s\\]+$/i.test(value) && URL.canParse(value), error);
  const url = new URL(value);
  check(!url.username && !url.password && !url.port, error);
  let id;
  if (url.hostname === 'youtu.be') {
    id = url.pathname.slice(1);
  } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
    if (url.pathname === '/watch' && url.searchParams.getAll('v').length === 1) {
      id = url.searchParams.get('v');
    } else {
      id = /^\/(?:live|embed|shorts)\/([^/]+)$/.exec(url.pathname)?.[1];
    }
  }
  check(id && /^[\w-]{11}$/.test(id), error);
  return id;
}

function convertRow(row) {
  const { streamTitle, song, artist } = row;
  check(streamTitle.trim() && song.trim() && artist.trim(), '配信タイトル・曲名・アーティスト名は必須です');
  const trackNo = Number(row.trackNo);
  check(/^\d+$/.test(row.trackNo) && Number.isSafeInteger(trackNo) && trackNo > 0, '曲順は正の整数です');
  const start = row.start === '' ? 0 : seconds(row.start, '開始時刻');
  const end = row.end === '' ? null : seconds(row.end, '終了時刻');
  check(end === null || end > start, '終了時刻は開始時刻より後にしてください');
  return {
    date: parseDate(row.date), streamTitle, videoId: videoIdFrom(row.url),
    trackNo, start, end, song, artist,
  };
}

function countBreaks(text) {
  return text.match(/\r\n|\n|\r/g)?.length ?? 0;
}

export function convert(text, filename) {
  const extension = extname(filename).toLowerCase();
  check(['.csv', '.tsv'].includes(extension), '入力は .csv または .tsv を指定してください');
  let records;
  try {
    records = parse(text, {
      delimiter: extension === '.csv' ? ',' : '\t',
      bom: true, info: true, skip_empty_lines: true,
      relax_column_count: true, // 列数は行番号とともに下で検証する
    });
  } catch (error) {
    const bytes = Buffer.from(text);
    const prefix = bytes.subarray(0, error.bytes_records).toString();
    const blankLines = bytes.subarray(error.bytes_records).toString().match(/^[\r\n]*/)[0];
    const line = countBreaks(prefix) + countBreaks(blankLines) + 1;
    throw new Error(`${line}行目: 引用符または区切りが不正です（${error.code}）`);
  }

  let columns = keys;
  let embeddedBreaks = 0;
  const songs = [];
  const streams = new Map();
  for (const [index, { record, info }] of records.entries()) {
    // パーサーは引用符内の CRLF を2行と数えるため、物理行を別に数える。
    const line = index + 1 + info.empty_lines + embeddedBreaks;
    embeddedBreaks += countBreaks(record.join(' '));
    try {
      check(record.length === keys.length, '8列必要です');
      if (index === 0) {
        const header = record.map(name => aliases.get(name.trim().toLowerCase()));
        if (header.every(Boolean)) {
          check(new Set(header).size === keys.length, 'ヘッダーに重複した列があります');
          columns = header;
          continue;
        }
      }
      const item = convertRow(Object.fromEntries(columns.map((key, i) => [key, record[i]])));
      const { videoId, date, streamTitle, trackNo } = item;
      if (!streams.has(videoId)) streams.set(videoId, { date, streamTitle, tracks: new Set() });
      const stream = streams.get(videoId);
      check(stream.date === date && stream.streamTitle === streamTitle, '同一動画の配信日または配信タイトルが一致しません');
      check(!stream.tracks.has(trackNo), '同一動画の曲順が重複しています');
      stream.tracks.add(trackNo);
      songs.push(item);
    } catch (error) {
      throw new Error(`${line}行目: ${error.message}`);
    }
  }
  check(songs.length, '1行目以降に歌唱データがありません');
  return songs;
}

export function build(input, output) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(input));
  const songs = convert(text, input);
  mkdirSync(dirname(output), { recursive: true });
  const metadata = join(dirname(output), 'metadata.json');
  const suffix = '.' + process.pid + '.tmp';
  try {
    writeFileSync(output + suffix, JSON.stringify(songs));
    writeFileSync(metadata + suffix, JSON.stringify({ generatedAt: new Date().toISOString() }));
    renameSync(output + suffix, output);
    renameSync(metadata + suffix, metadata);
  } finally {
    rmSync(output + suffix, { force: true });
    rmSync(metadata + suffix, { force: true });
  }
  return songs.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = process.argv[2] ?? 'source/songs.tsv';
  const output = 'docs/data/songs.json';
  try {
    console.log(`${input} → ${output}（${build(input, output)}件）`);
  } catch (error) {
    console.error(input, error.message);
    process.exitCode = 1;
  }
}
