import { useEffect, useState } from 'react';
import { Check, Languages, Moon, Sun, Trash2 } from 'lucide-react';
import { clearActivity, getPreferences, savePreferences } from '@/lib/localData';

export default function Settings() {
  const [prefs,setPrefs]=useState(getPreferences);
  const [cleared,setCleared]=useState(false);
  useEffect(()=>{const sync=()=>setPrefs(getPreferences());window.addEventListener('ayahquest:preferences',sync);return()=>window.removeEventListener('ayahquest:preferences',sync);},[]);
  function update(next) { const value={...prefs,...next};setPrefs(value);savePreferences(value); }
  function clear() {
    const accepted=window.confirm(arabic?'هل تريد مسح كل نشاط التعلّم المحلي؟ سيؤدي ذلك إلى حذف جلسات التدريب المكتملة ونتائج الاستماع من هذا الجهاز، مع الاحتفاظ باللغة والمظهر.':'Clear all local learning activity? This removes completed practice sessions and listening-round results from this device. Your language and theme preferences will stay.');
    if(accepted){clearActivity();setCleared(true);window.setTimeout(()=>setCleared(false),3500);}
  }
  const arabic=prefs.language==='ar';
  return <div className="page-wrap page-enter">
    <div className="mb-8"><p className="eyebrow mb-3">{arabic?'مساحتك':'YOUR SPACE'}</p><h1 className="m-0 text-3xl font-medium tracking-[-.04em] md:text-[40px]">{arabic?'إعداداتك':'Settings'}</h1><p className="mb-0 mt-3 max-w-xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">{arabic?'اختر اللغة والمظهر، وأدر نشاطك المحفوظ على هذا الجهاز.':'Choose your language and appearance, and manage learning activity saved on this device.'}</p></div>
    <div className="max-w-3xl space-y-4">
      <section className="panel p-6 md:p-7">
        <div className="mb-5 flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eaf0e8] text-[#1C5948]"><Languages size={19}/></span><div><h2 className="m-0 text-base font-semibold">{arabic?'اللغة':'Language'}</h2><p className="mb-0 mt-1 text-xs text-[hsl(var(--muted-foreground))]">{arabic?'اختر لغة الواجهة واتجاه الكتابة.':'Choose the interface language and text direction.'}</p></div></div>
        <div className="grid gap-2 sm:grid-cols-2">
          {[{value:'en',name:'English',desc:arabic?'من اليسار إلى اليمين':'Left to right'},{value:'ar',name:'العربية',desc:arabic?'من اليمين إلى اليسار':'Right to left'}].map((language)=><button key={language.value} onClick={()=>update({language:language.value})} className={`flex items-center justify-between rounded-xl border p-4 text-start ${prefs.language===language.value?'border-[#1C5948] bg-[#eaf0e8] dark:bg-[#1b342b]':'border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]'}`}><span><strong className="block text-sm">{language.name}</strong><small className="mt-1 block text-[10px] text-[hsl(var(--muted-foreground))]">{language.desc}</small></span>{prefs.language===language.value&&<Check size={16} className="text-[#1C5948]"/>}</button>)}
        </div>
      </section>
      <section className="panel p-6 md:p-7">
        <div className="mb-5 flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f4ecd9] text-[#896b28]">{prefs.theme==='dark'?<Moon size={18}/>:<Sun size={18}/>}</span><div><h2 className="m-0 text-base font-semibold">{arabic?'المظهر':'Appearance'}</h2><p className="mb-0 mt-1 text-xs text-[hsl(var(--muted-foreground))]">{arabic?'اختر المظهر المناسب لك.':'Set the interface to light or dark.'}</p></div></div>
        <div className="grid gap-2 sm:grid-cols-2">
          {[{value:'light',name:arabic?'فاتح':'Light',icon:Sun},{value:'dark',name:arabic?'داكن':'Dark',icon:Moon}].map((theme)=>{const Icon=theme.icon;return <button key={theme.value} onClick={()=>update({theme:theme.value})} className={`flex items-center gap-3 rounded-xl border p-4 text-sm font-medium ${prefs.theme===theme.value?'border-[#1C5948] bg-[#eaf0e8] dark:bg-[#1b342b]':'border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]'}`}><Icon size={17}/>{theme.name}{prefs.theme===theme.value&&<Check size={15} className="ms-auto text-[#1C5948]"/>}</button>;})}
        </div>
      </section>
      <section className="panel border-[#bd786a]/40 p-6 md:p-7">
        <div className="mb-5 flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f7e9e5] text-[#a65d4f]"><Trash2 size={18}/></span><div><h2 className="m-0 text-base font-semibold">{arabic?'مسح النشاط':'Clear learning activity'}</h2><p className="mb-0 mt-1 max-w-md text-xs leading-5 text-[hsl(var(--muted-foreground))]">{arabic?'احذف جلسات التدريب المكتملة ونتائج الاستماع المحفوظة محلياً.':'Remove completed passage sessions and listening results stored on this device. Preferences are not changed.'}</p></div></div>
        <button onClick={clear} className="inline-flex items-center gap-2 rounded-lg border border-[#bd786a]/55 px-4 py-2.5 text-xs font-semibold text-[#a65d4f] hover:bg-[#fbefec]"><Trash2 size={14}/>{arabic?'مسح النشاط المحفوظ':'Clear saved activity'}</button>
        {cleared&&<p role="status" className="mb-0 mt-3 flex items-center gap-2 text-xs text-[#1C5948]"><Check size={14}/>{arabic?'مُسح النشاط من هذا الجهاز.':'Activity cleared from this device.'}</p>}
      </section>
      <div className="rounded-xl bg-[hsl(var(--muted))] p-4 text-xs leading-5 text-[hsl(var(--muted-foreground))]"><strong className="text-[hsl(var(--foreground))]">{arabic?'الخصوصية.':'Privacy note.'}</strong> {arabic?'يبقى سجل تدريبك وتفضيلاتك في هذا المتصفح. تُطلب بيانات القرآن والتلاوة من نقاط Quran.com API v4 العامة دون تسجيل دخول أو بيانات اعتماد.':'Your practice history and preferences stay in this browser. Quran text and recitation metadata are requested from public Quran.com API v4 endpoints; no login or API credential is sent.'}</div>
    </div>
  </div>;
}
