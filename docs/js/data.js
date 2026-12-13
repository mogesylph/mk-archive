export async function loadSongs() {
  const response = await fetch(new URL('../data/songs.json', import.meta.url));
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const songs = await response.json();
  if (!Array.isArray(songs)) throw new Error('配列ではありません');
  return songs;
}
