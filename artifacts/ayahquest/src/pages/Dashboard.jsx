import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Headphones, Leaf, MoveRight } from 'lucide-react';
import { useChapters } from '@/hooks/useChapters';
import { useArabic } from '@/hooks/useArabic';
import { getPracticeLogs, getQuizLogs } from '@/lib/localData';
import { getVerses } from '@/lib/quranApi';
import { ErrorNotice, LoadingRows, OfflineNotice } from '@/components/Notice';

export default function Dashboard() {
  const arabic = useArabic();
  const { chapters, loading, error, offline, retry } = useChapters();
  const [logs, setLogs] = useState(getPracticeLogs);
  const [quizzes, setQuizzes] = useState(getQuizLogs);
  const [verse, setVerse] = useState('');
  const [verseKey, setVerseKey] = useState('');
  const [verseError, setVerseError] = useState('');
  const dateLabel = new Intl.DateTimeFormat(arabic ? 'ar' : 'en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  const quizTotals = quizzes.reduce((total, quiz) => {
    const count = Number(quiz.questionCount ?? quiz.total ?? 0);
    const correct = Number(quiz.correctCount ?? quiz.results?.filter((result) => result.correct).length ?? quiz.score ?? 0);
    return { questions: total.questions + count, correct: total.correct + correct, incorrect: total.incorrect + Number(quiz.incorrectCount ?? Math.max(0, count - correct)) };
  }, { questions: 0, correct: 0, incorrect: 0 });
  useEffect(() => {
    const update = () => { setLogs(getPracticeLogs()); setQuizzes(getQuizLogs()); };
    window.addEventListener('ayahquest:activity', update);
    return () => window.removeEventListener('ayahquest:activity', update);
  }, []);
  useEffect(() => {
    if (!chapters.length) return;
    let active = true;
    getVerses(chapters[0].id).then((result) => {
      if (!active) return;
      const rows = result.verses || [];
      if (!rows.length) return;
      const dateSeed = Math.floor(new Date().setHours(0, 0, 0, 0) / 86400000);
      const selected = rows[dateSeed % rows.length];
      setVerse(selected.text_uthmani || '');
      setVerseKey(selected.verse_key || '');
    }).catch((reason) => { if (active) setVerseError(reason.message); });
    return () => { active = false; };
  }, [chapters]);
  const latest = logs[0];
  return <div className="page-wrap page-enter">
    {offline && <OfflineNotice/>}
    <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div><p className="eyebrow mb-3">{arabic ? 'ممارستك الشخصية' : 'YOUR PERSONAL PRACTICE'}</p><h1 className="m-0 text-[32px] font-medium leading-tight tracking-[-.04em] md:text-[42px]">{arabic ? <>خطوة أقرب،<br className="md:hidden"/> كل يوم.</> : <>A little closer,<br className="md:hidden"/> each day.</>}</h1><p className="mb-0 mt-3 max-w-lg text-sm leading-6 text-[hsl(var(--muted-foreground))]">{arabic ? 'تدرّب على الاستماع والتكرار الهادئ. رحلتك ملكك.' : 'Build familiarity through listening and gentle repetition. Your progress belongs to you.'}</p></div>
      <div className="rounded-full border border-[hsl(var(--border))] px-4 py-2 text-xs text-[hsl(var(--muted-foreground))]"><span className="me-2 inline-block h-2 w-2 rounded-full bg-[#D7B66D]"/>{arabic ? 'مساحة هادئة للبداية' : 'A calm place to begin'}</div>
    </div>
    <section className="relative mb-7 overflow-hidden rounded-[22px] bg-[#123D32] px-6 py-8 text-[#F8F6EF] md:px-10 md:py-10">
      <div className="pointer-events-none absolute -end-4 -top-12 select-none font-serif text-[220px] leading-none text-white/[.035]" aria-hidden="true">۞</div>
      <div className="relative max-w-2xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><p className="eyebrow m-0 !text-[#D7B66D]">{arabic ? 'تحدّي الاستماع اليومي' : "TODAY'S LISTENING CHALLENGE"}</p><time className="text-[11px] text-white/65">{dateLabel}</time></div>
        {verse ? <p className="arabic mb-5 text-[27px] leading-[2.1] md:text-[34px]" dir="rtl">{verse}</p> : verseError ? <p className="text-sm text-white/70">{verseError}</p> : <div className="mb-5 h-16 animate-pulse rounded bg-white/10"/>}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4">
          <span className="text-xs text-white/65">{(arabic ? chapters[0]?.name_arabic : chapters[0]?.name_simple) || 'Quran'} · {verseKey || (arabic ? 'جارٍ التحميل' : 'Loading verse')}</span>
          <Link to="/listen" state={{ dailyChallenge: true }} className="inline-flex items-center gap-2 rounded-full bg-[#D7B66D] px-4 py-2.5 text-xs font-semibold text-[#202820] no-underline hover:bg-[#e4c77f]">{arabic ? 'ابدأ تحدّي اليوم' : "Start today's challenge"} <ArrowUpRight size={14}/></Link>
        </div>
      </div>
    </section>
    {loading ? <LoadingRows/> : error ? <ErrorNotice message={error} onRetry={retry}/> : null}
    <div className="grid gap-5 md:grid-cols-[1.35fr_.85fr]">
      <div className="panel p-6 md:p-7">
        <div className="mb-5 flex items-center justify-between"><div><p className="eyebrow mb-2">{arabic ? 'ابدأ من حيث أنت' : 'PICK UP WHERE YOU ARE'}</p><h2 className="m-0 text-xl font-medium tracking-tight">{arabic ? 'اختر تدريباً' : 'Choose a practice'}</h2></div><Leaf size={20} className="text-[#1C5948]"/></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link to="/listen" className="group flex min-h-[118px] items-start gap-4 rounded-2xl border border-[hsl(var(--border))] p-4 text-inherit no-underline transition-colors hover:bg-[hsl(var(--muted))]"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6eee8] text-[#1C5948]"><Headphones size={19}/></span><span><span className="block text-sm font-semibold">{arabic ? 'استمع وتعرّف' : 'Listen & identify'}</span><span className="mt-1 block text-xs leading-5 text-[hsl(var(--muted-foreground))]">{arabic ? 'تعرّف على السورة من تلاوة حقيقية.' : 'Recognize a Surah from real recitation.'}</span><span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-[#1C5948]">{arabic ? 'ابدأ' : 'Begin'} <MoveRight size={12}/></span></span></Link>
          <Link to="/memorize" className="group flex min-h-[118px] items-start gap-4 rounded-2xl border border-[hsl(var(--border))] p-4 text-inherit no-underline transition-colors hover:bg-[hsl(var(--muted))]"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f4ecd9] text-[#896b28]"><BookOpen size={19}/></span><span><span className="block text-sm font-semibold">{arabic ? 'تدرّب على مقطع' : 'Practice a passage'}</span><span className="mt-1 block text-xs leading-5 text-[hsl(var(--muted-foreground))]">{arabic ? 'أخفِ قليلاً، وتذكّر أكثر.' : 'Reveal a little less, remember a little more.'}</span><span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-[#1C5948]">{arabic ? 'ابدأ' : 'Begin'} <MoveRight size={12}/></span></span></Link>
        </div>
      </div>
      <div className="panel p-6 md:p-7">
        <p className="eyebrow mb-2">{arabic ? 'إيقاعك الأخير' : 'YOUR RECENT RHYTHM'}</p><h2 className="mb-5 mt-0 text-xl font-medium tracking-tight">{arabic ? 'تدرّب بلا ضغط' : 'Practice, not pressure'}</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[hsl(var(--muted))] p-4"><span className="text-[11px] text-[hsl(var(--muted-foreground))]">{arabic ? 'جلسات مكتملة' : 'Completed practices'}</span><strong className="mt-2 block text-2xl font-medium">{logs.length}</strong></div>
          <div className="rounded-xl bg-[hsl(var(--muted))] p-4"><span className="text-[11px] text-[hsl(var(--muted-foreground))]">{arabic ? 'الأسئلة' : 'Questions'}</span><strong className="mt-2 block text-2xl font-medium">{quizTotals.questions}</strong></div>
          <div className="rounded-xl bg-[hsl(var(--muted))] p-4"><span className="text-[11px] text-[hsl(var(--muted-foreground))]">{arabic ? 'صحيحة' : 'Correct'}</span><strong className="mt-2 block text-2xl font-medium">{quizTotals.correct}</strong></div>
          <div className="rounded-xl bg-[hsl(var(--muted))] p-4"><span className="text-[11px] text-[hsl(var(--muted-foreground))]">{arabic ? 'خاطئة' : 'Incorrect'}</span><strong className="mt-2 block text-2xl font-medium">{quizTotals.incorrect}</strong></div>
        </div>
        <p className="mb-0 mt-3 text-xs text-[hsl(var(--muted-foreground))]">{arabic ? 'الدقة' : 'Accuracy'}: {quizTotals.questions ? `${Math.round(quizTotals.correct / quizTotals.questions * 100)}%` : '—'}</p>
        <p className="mb-0 mt-4 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{latest ? `${arabic ? 'آخر مقطع مكتمل' : 'Last completed passage'}: ${arabic ? latest.surahArabicName || latest.surahName : latest.surahName}, ${latest.startVerse}–${latest.endVerse}.` : (arabic ? 'ستظهر الجلسات المكتملة هنا.' : 'Completed sessions will appear here. Only sessions you mark complete are recorded.')}</p>
        <Link to="/progress" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1C5948] no-underline">{arabic ? 'عرض نشاطك' : 'See your activity'} <MoveRight size={13}/></Link>
      </div>
    </div>
  </div>;
}
