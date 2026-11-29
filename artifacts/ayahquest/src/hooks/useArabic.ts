import { useEffect, useState } from 'react';
import { getPreferences } from '@/lib/localData';
export function useArabic() {
  const [arabic,setArabic]=useState(()=>getPreferences().language==='ar');
  useEffect(()=>{const sync=()=>setArabic(getPreferences().language==='ar');window.addEventListener('ayahquest:preferences',sync);return()=>window.removeEventListener('ayahquest:preferences',sync);},[]);
  return arabic;
}
