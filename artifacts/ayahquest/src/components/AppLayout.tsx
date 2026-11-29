import { NavLink, Outlet } from 'react-router-dom';
import { BookOpen, ChartNoAxesColumn, Compass, Headphones, Settings2, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getPreferences } from '@/lib/localData';

const links = [
  { to: '/', label: 'Home', ar: 'الرئيسية', icon: Compass, end: true },
  { to: '/listen', label: 'Listen', ar: 'استمع', icon: Headphones },
  { to: '/memorize', label: 'Memorize', ar: 'تدرّب', icon: BookOpen },
  { to: '/progress', label: 'Progress', ar: 'التقدّم', icon: ChartNoAxesColumn },
  { to: '/settings', label: 'Settings', ar: 'الإعدادات', icon: Settings2 },
];

export default function AppLayout() {
  const [prefs, setPrefs] = useState(getPreferences);
  useEffect(() => {
    const sync = () => setPrefs(getPreferences());
    window.addEventListener('ayahquest:preferences', sync);
    return () => window.removeEventListener('ayahquest:preferences', sync);
  }, []);
  useEffect(() => {
    document.documentElement.lang = prefs.language;
    document.documentElement.dir = prefs.language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.classList.toggle('dark', prefs.theme === 'dark');
  }, [prefs]);
  const arabic = prefs.language === 'ar';
  return <div className={`app-shell flex ${arabic ? 'app-rtl' : ''}`}>
    <aside className="sidebar desktop-only fixed inset-y-0 start-0 z-20 flex w-[244px] flex-col px-6 py-7">
      <NavLink to="/" className="mb-12 flex items-center gap-3 text-inherit no-underline">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#D7B66D] text-[#123D32]"><BookOpen size={20}/></span>
        <span><span className="block text-[17px] font-semibold tracking-tight">AyahQuest</span><span className="block text-[10px] tracking-[.16em] text-[#d3dacd]">{arabic?'تدريب بهدوء':'A QUIETER PRACTICE'}</span></span>
      </NavLink>
      <div className="eyebrow mb-3 !text-[#a8b9ae]">{arabic?'تدريبك':'Your practice'}</div>
      <nav className="flex flex-col gap-1.5">
        {links.map(({to,label,ar:arLabel,icon:Icon,end}) => <NavLink key={to} to={to} end={end} className={({isActive}) => `flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] no-underline transition-colors ${isActive ? 'bg-[#1C5948] text-[#F8F6EF]' : 'text-[#c7d2ca] hover:bg-white/5 hover:text-white'}`}>
          <Icon size={17} strokeWidth={1.8}/><span>{arabic ? arLabel : label}</span>
        </NavLink>)}
      </nav>
      <div className="mt-auto rounded-2xl border border-white/10 bg-white/[.04] p-4">
        <Sparkles size={17} className="mb-3 text-[#D7B66D]"/>
        <p className="m-0 text-[12px] leading-5 text-[#e2e8e2]">{arabic ? 'خطوة صغيرة، وحضور كامل.' : 'A small step, fully present.'}</p>
        <p className="mb-0 mt-2 text-[10px] text-[#a8b9ae]">{arabic ? 'يبقى نشاطك على هذا الجهاز.' : 'Your activity stays on this device.'}</p>
      </div>
      <div className="mt-5 text-[10px] tracking-wide text-[#a8b9ae]">{arabic ? 'تعلّم على وتيرتك' : 'MADE FOR A PERSONAL PACE'}</div>
    </aside>
    <main className="min-w-0 flex-1 md:ms-[244px]">
      <header className="flex h-[70px] items-center justify-between border-b border-[hsl(var(--border))] px-5 md:px-10">
        <span className="text-xs font-medium text-[hsl(var(--muted-foreground))]">{arabic ? 'مساحة هادئة للتعلّم' : 'A quiet space to learn'}</span>
        <span className="flex items-center gap-2 rounded-full border border-[hsl(var(--border))] px-3 py-1.5 text-[11px] text-[hsl(var(--muted-foreground))]"><span className="h-1.5 w-1.5 rounded-full bg-[#1C5948]"/>{arabic ? 'محفوظ محلياً' : 'Saved locally'}</span>
      </header>
      <Outlet/>
    </main>
    <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-[hsl(var(--border))] bg-[hsl(var(--card))] px-2 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 md:hidden">
      {links.map(({to,label,ar:arLabel,icon:Icon,end})=><NavLink key={to} to={to} end={end} aria-label={arabic?arLabel:label} className={({isActive})=>`flex min-w-0 flex-col items-center gap-1 rounded-lg px-2 py-1 text-[9px] no-underline ${isActive?'text-[#1C5948]':'text-[hsl(var(--muted-foreground))]'}`}><Icon size={18}/><span>{arabic?arLabel:label}</span></NavLink>)}
    </nav>
  </div>;
}
