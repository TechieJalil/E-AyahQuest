import { useEffect, useState } from 'react';
import { getChapters } from '@/lib/quranApi';

export type Chapter = { id:number; name_simple:string; name_arabic:string; verses_count:number; translated_name?:{name?:string}|string };
export function useChapters() {
  const [chapters,setChapters]=useState<Chapter[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [offline,setOffline]=useState(false);
  const [fallback,setFallback]=useState(false);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{let alive=true;setLoading(true);setError(''); getChapters().then((r:any)=>{if(alive){setChapters(r.chapters);setOffline(r.offline);setFallback(!!r.fallback);setLoading(false);}}).catch((e:Error)=>{if(alive){setError(e.message);setLoading(false);}});return()=>{alive=false;};},[attempt]);
  return {chapters,loading,error,offline,fallback,retry:()=>setAttempt((value)=>value+1)};
}
