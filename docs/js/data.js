export async function loadSongs() {
  const response = await fetch(new URL('../data/songs.json', import.meta.url));
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const songs = await response.json();
  if (!Array.isArray(songs)) throw new Error('配列ではありません');
  return songs;
}

export function formatGenerationDate(value) {
  if (typeof value !== 'string') return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toISOString() !== value) return null;
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date).replaceAll('/', '.');
}

export async function loadGenerationDate() {
  try {
    const response = await fetch(new URL('../data/metadata.json', import.meta.url));
    if (!response.ok) return null;
    const { generatedAt } = await response.json();
    const label = formatGenerationDate(generatedAt);
    return label ? { generatedAt, label } : null;
  } catch {
    // 更新日は任意。メタデータが読めない場合も楽曲データは利用できる。
    return null;
  }
}
