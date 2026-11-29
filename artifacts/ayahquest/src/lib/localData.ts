export type PracticeLog = { surahId: number; surahName: string; surahArabicName?: string; startVerse: number; endVerse: number; completedAt: string };
export type QuizLog = {
  completedAt: string;
  questionCount: number;
  correctCount: number;
  incorrectCount: number;
  points: number;
  results?: Array<{ question:string; answer:string; selected:string; correct:boolean; points:number; verse_key:string; chapter:unknown }>;
  /** Legacy fields are read only when displaying activity created by older builds. */
  score?: number;
  total?: number;
};
export type Preferences = { language: 'en' | 'ar'; theme: 'light' | 'dark' };
export const DEFAULT_PREFS: Preferences = { language: 'en', theme: 'light' };

function read<T>(key: string, fallback: T): T {
  try { const item = localStorage.getItem(`ayahquest:${key}`); return item ? JSON.parse(item) as T : fallback; } catch { return fallback; }
}
export function getPreferences(): Preferences { return read('preferences', DEFAULT_PREFS); }
export function savePreferences(value: Preferences) {
  localStorage.setItem('ayahquest:preferences', JSON.stringify(value));
  window.dispatchEvent(new CustomEvent('ayahquest:preferences'));
}
export function getPracticeLogs(): PracticeLog[] { return read('practice', []); }
export function addPracticeLog(entry: PracticeLog) {
  const logs = getPracticeLogs();
  localStorage.setItem('ayahquest:practice', JSON.stringify([entry, ...logs]));
  window.dispatchEvent(new CustomEvent('ayahquest:activity'));
}
export function getQuizLogs(): QuizLog[] { return read('quiz', []); }
export function addQuizLog(entry: QuizLog) {
  localStorage.setItem('ayahquest:quiz', JSON.stringify([entry, ...getQuizLogs()]));
  window.dispatchEvent(new CustomEvent('ayahquest:activity'));
}
export function clearActivity() {
  localStorage.removeItem('ayahquest:practice');
  localStorage.removeItem('ayahquest:quiz');
  window.dispatchEvent(new CustomEvent('ayahquest:activity'));
}
