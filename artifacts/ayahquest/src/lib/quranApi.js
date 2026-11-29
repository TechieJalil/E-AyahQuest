const API = 'https://api.quran.com/api/v4';
const AUDIO_BASE = 'https://verses.quran.com/';
import { FALLBACK_CHAPTERS, FALLBACK_VERSES } from '../data/quranFallback.js';

async function cachedJson(url, key) {
  const cacheKey = `ayahquest:cache:${key}`;
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    if (cached?.savedAt && Date.now() - cached.savedAt < 6 * 60 * 60 * 1000) {
      return { data: cached.data, offline: !navigator.onLine };
    }
  } catch { /* fetch fresh data if local cache is unreadable */ }
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Quran data request failed (${response.status})`);
    const data = await response.json();
    localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), data }));
    return { data, offline: false };
  } catch (error) {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try { return { data: JSON.parse(cached).data, offline: true }; } catch { /* discard corrupt cache */ }
    }
    throw error;
  }
}

function offlineVerses(chapterId) {
  const data = FALLBACK_VERSES;
  if (Array.isArray(data)) return data.filter((v) => Number(v.chapter_id || v.chapterId || String(v.verse_key).split(':')[0]) === Number(chapterId));
  return data[chapterId] || data[String(chapterId)] || [];
}
export function getFallbackChapterData() {
  return FALLBACK_CHAPTERS
    .map((chapter) => ({ chapter, verses: offlineVerses(chapter.id), fallback: true, offline: true }))
    .filter((item) => item.verses.length);
}

export async function getChapters() {
  try {
    const result = await cachedJson(`${API}/chapters?language=en`, 'chapters-en');
    return { chapters: result.data.chapters || [], offline: result.offline };
  } catch {
    return { chapters: FALLBACK_CHAPTERS, offline: true, fallback: true };
  }
}

async function getPaged(path, key) {
  const all = [];
  let offline = false;
  for (let page = 1; page <= 6; page += 1) {
    try {
      const result = await cachedJson(`${API}${path}${path.includes('?') ? '&' : '?'}page=${page}`, `${key}-p${page}`);
      offline ||= result.offline;
      const rows = result.data.verses || result.data.audio_files || [];
      all.push(...rows);
      const pagination = result.data.pagination;
      if (rows.length === 0) break;
      if (pagination && page >= Math.min(Number(pagination.total_pages) || 1, 6)) break;
      if (!pagination && rows.length < 50) break;
    } catch {
      if (all.length) break;
      throw new Error('Quran content is not available online or in the local cache.');
    }
  }
  return { all, offline };
}

export async function getVerses(chapterId) {
  try {
    const { all, offline } = await getPaged(`/verses/by_chapter/${chapterId}?fields=text_uthmani&per_page=50`, `verses-${chapterId}`);
    return { verses: all, offline };
  } catch {
    const verses = offlineVerses(chapterId);
    if (!verses.length) throw new Error('No verified offline verse data is available for this chapter.');
    return { verses, offline: true, fallback: true };
  }
}

export async function getAudio(chapterId) {
  try {
    const { all, offline } = await getPaged(`/recitations/7/by_chapter/${chapterId}?per_page=50`, `audio-${chapterId}`);
    return { audioFiles: all, offline };
  } catch {
    throw new Error('Recitation audio is unavailable while offline.');
  }
}

export async function getReciters() {
  try {
    const result = await cachedJson(`${API}/resources/recitations?language=en`, 'recitations-en');
    const reciters = result.data.recitations || result.data.reciters || [];
    return { reciters, offline: result.offline };
  } catch {
    return { reciters: [], offline: true };
  }
}

export function resolveAudioUrl(url) {
  return url ? new URL(url, AUDIO_BASE).toString() : '';
}
