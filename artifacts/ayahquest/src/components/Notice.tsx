import { CloudOff, RefreshCw } from 'lucide-react';
import { useArabic } from '@/hooks/useArabic';

export function OfflineNotice({label}:{label?:string}) {
  const arabic = useArabic();
  return <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#d7b66d]/60 bg-[#d7b66d]/10 px-4 py-3 text-xs text-[hsl(var(--foreground))]"><CloudOff size={15}/><span>{label || (arabic ? 'تُستخدم بيانات مخزنة محلياً.' : 'Using locally cached data.')}</span></div>;
}
export function ErrorNotice({message,onRetry}:{message:string;onRetry?:()=>void}) {
  const arabic = useArabic();
  const translations: Record<string,string> = {
    'Quran content is not available online or in the local cache.':'محتوى القرآن غير متاح عبر الإنترنت أو في الذاكرة المحلية.',
    'No verified offline verse data is available for this chapter.':'لا تتوفر بيانات آيات محلية موثّقة لهذه السورة.',
    'Recitation audio is unavailable while offline.':'التلاوة الصوتية غير متاحة دون اتصال.',
  };
  return <div className="rounded-2xl border border-[#bd786a]/40 bg-[#bd786a]/10 p-5 text-sm"><p className="m-0">{arabic ? (translations[message] || message) : message}</p>{onRetry&&<button onClick={onRetry} className="btn-outline mt-4 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs"><RefreshCw size={14}/>{arabic?'حاول مجدداً':'Try again'}</button>}</div>;
}
export function LoadingRows() {
  const arabic = useArabic();
  return <div className="space-y-3" aria-label={arabic?'جارٍ التحميل':'Loading'}><div className="h-12 animate-pulse rounded-xl bg-[hsl(var(--muted))]"/><div className="h-28 animate-pulse rounded-xl bg-[hsl(var(--muted))]"/><div className="h-20 animate-pulse rounded-xl bg-[hsl(var(--muted))]"/></div>;
}
