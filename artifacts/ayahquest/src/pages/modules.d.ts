declare module '@/pages/Listen' {
  const Page: import('react').ComponentType;
  export default Page;
}
declare module '@/pages/Dashboard' {
  const Page: import('react').ComponentType;
  export default Page;
}
declare module '@/pages/Memorize' {
  const Page: import('react').ComponentType;
  export default Page;
}
declare module '@/pages/Progress' {
  const Page: import('react').ComponentType;
  export default Page;
}
declare module '@/pages/Settings' {
  const Page: import('react').ComponentType;
  export default Page;
}
declare module '@/pages/NotFound' {
  const Page: import('react').ComponentType;
  export default Page;
}
declare module '@/lib/quranApi' {
  export function getChapters(): Promise<any>;
  export function getVerses(chapterId: number | string): Promise<any>;
  export function getAudio(chapterId: number | string): Promise<any>;
  export function getReciters(): Promise<any>;
  export function resolveAudioUrl(url: string): string;
  export function getFallbackChapterData(): any[];
}
