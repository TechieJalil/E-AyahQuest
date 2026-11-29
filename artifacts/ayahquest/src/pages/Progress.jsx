import { useEffect, useMemo, useState } from 'react';
import { Activity, BookOpenCheck, Headphones, History, TrendingUp, Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getPracticeLogs, getQuizLogs } from '@/lib/localData';
import { useArabic } from '@/hooks/useArabic';

function dayId(date) { const day = new Date(date); day.setHours(0, 0, 0, 0); return day.toISOString().slice(0, 10); }
function dayLabel(date, locale) { return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date); }
function statsForQuiz(round) {
  const questionCount = Number(round.questionCount ?? round.total ?? 0);
  const correctCount = Number(round.correctCount ?? round.results?.filter((result) => result.correct).length ?? round.score ?? 0);
  const incorrectCount = Number(round.incorrectCount ?? Math.max(0, questionCount - correctCount));
  const points = Number(round.points ?? correctCount * 10);
  return { questionCount, correctCount, incorrectCount, points };
}

export default function Progress() {
  const arabic = useArabic();
  const locale = arabic ? 'ar' : 'en';
  const [practice, setPractice] = useState(getPracticeLogs);
  const [quizzes, setQuizzes] = useState(getQuizLogs);
  useEffect(() => {
    const update = () => { setPractice(getPracticeLogs()); setQuizzes(getQuizLogs()); };
    window.addEventListener('ayahquest:activity', update);
    return () => window.removeEventListener('ayahquest:activity', update);
  }, []);

  const totals = useMemo(() => quizzes.reduce((sum, quiz) => {
    const row = statsForQuiz(quiz);
    return { questions: sum.questions + row.questionCount, correct: sum.correct + row.correctCount, incorrect: sum.incorrect + row.incorrectCount, points: sum.points + row.points };
  }, { questions: 0, correct: 0, incorrect: 0, points: 0 }), [quizzes]);
  const accuracy = totals.questions ? Math.round(totals.correct / totals.questions * 100) : null;
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - index));
    const id = dayId(date);
    return { date, id, practices: practice.filter((item) => dayId(item.completedAt) === id).length, rounds: quizzes.filter((item) => dayId(item.completedAt) === id).length };
  }), [practice, quizzes]);
  const maxCount = Math.max(1, ...days.map((day) => day.practices + day.rounds));

  const recentSurahs = useMemo(() => {
    const items = practice.map((log) => ({
      key: `practice-${log.completedAt}-${log.surahId}-${log.startVerse}`,
      at: log.completedAt,
      surah: arabic ? (log.surahArabicName || log.surahName) : log.surahName,
      reference: `${log.startVerse}–${log.endVerse}`,
      kind: 'practice',
    }));
    for (const round of quizzes) {
      for (const result of round.results || []) {
        const chapter = result.chapter;
        const surah = typeof chapter === 'object' ? (arabic ? chapter?.name_arabic || chapter?.name_simple : chapter?.name_simple) : chapter;
        if (!surah) continue;
        items.push({
          key: `quiz-${round.completedAt}-${result.verse_key}`,
          at: round.completedAt,
          surah,
          reference: result.verse_key,
          kind: 'quiz',
        });
      }
    }
    return items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 6);
  }, [practice, quizzes, arabic]);
  const hasActivity = practice.length + quizzes.length > 0;
  const cards = [
    { title: arabic ? 'جلسات تدريب مكتملة' : 'Completed practice sessions', value: practice.length, icon: BookOpenCheck },
    { title: arabic ? 'الأسئلة' : 'Questions', value: totals.questions, icon: Headphones },
    { title: arabic ? 'الإجابات الصحيحة' : 'Correct', value: totals.correct, icon: Check },
    { title: arabic ? 'الإجابات الخاطئة' : 'Incorrect', value: totals.incorrect, icon: X },
    { title: arabic ? 'الدقة' : 'Accuracy', value: accuracy === null ? '—' : `${accuracy}%`, icon: TrendingUp },
  ];
  return <div className="page-wrap page-enter">
    <div className="mb-8"><p className="eyebrow mb-3">{arabic ? 'نشاطك على جهازك' : 'YOUR ACTIVITY, YOUR DEVICE'}</p><h1 className="m-0 text-3xl font-medium tracking-[-.04em] md:text-[40px]">{arabic ? 'سجلّ حضورك.' : 'A record of showing up.'}</h1><p className="mb-0 mt-3 max-w-xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">{arabic ? 'تُحتسب الجلسات المكتملة وجولات الاستماع المنتهية فقط. هذا سجلّ للتدريب وليس مقياساً للحفظ.' : 'Only completed practice sessions and finished listening rounds are counted. This is practice activity, not a measure of memorization.'}</p></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map(({ title, value, icon: Icon }, index) => <div key={title} className="panel p-4 md:p-5">
        <span className={`grid h-9 w-9 place-items-center rounded-xl ${index % 2 ? 'bg-[#f4ecd9] text-[#896b28]' : 'bg-[#eaf0e8] text-[#1C5948]'}`}><Icon size={17}/></span>
        <p className="mb-1 mt-4 text-xs text-[hsl(var(--muted-foreground))]">{title}</p><strong className="text-3xl font-medium">{value}</strong>
      </div>)}
    </div>
    <div className="grid gap-5 lg:grid-cols-[1.25fr_.9fr]">
      <section className="panel p-6 md:p-7">
        <div className="mb-6 flex items-center justify-between"><div><p className="eyebrow mb-1">{arabic ? 'آخر سبعة أيام' : 'LAST SEVEN DAYS'}</p><h2 className="m-0 text-lg font-medium">{arabic ? 'إيقاعك' : 'Your rhythm'}</h2></div><Activity size={18} className="text-[#1C5948]"/></div>
        <div className="flex h-44 items-end justify-between gap-2 border-b border-[hsl(var(--border))] pb-2">
          {days.map((day) => <div key={day.id} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <div className="flex h-[130px] w-full max-w-12 items-end justify-center gap-1">
              <div title={`${day.practices} ${arabic ? 'جلسات' : 'practice sessions'}`} className="w-[42%] rounded-t-md bg-[#1C5948]" style={{ height: `${day.practices ? Math.max(8, day.practices / maxCount * 100) : 0}%` }}/>
              <div title={`${day.rounds} ${arabic ? 'جولات' : 'listening rounds'}`} className="w-[42%] rounded-t-md bg-[#D7B66D]" style={{ height: `${day.rounds ? Math.max(8, day.rounds / maxCount * 100) : 0}%` }}/>
            </div><span className="text-[10px] text-[hsl(var(--muted-foreground))]">{dayLabel(day.date, locale)}</span>
          </div>)}
        </div>
        <div className="mt-4 flex flex-wrap gap-5 text-[10px] text-[hsl(var(--muted-foreground))]"><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#1C5948]"/>{arabic ? 'تدريب مقطع' : 'Passage practice'}</span><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#D7B66D]"/>{arabic ? 'جولة استماع' : 'Listening round'}</span></div>
      </section>
      <section className="panel p-6 md:p-7">
        <div className="mb-5 flex items-center justify-between"><div><p className="eyebrow mb-1">{arabic ? 'من كلا التدريبين' : 'FROM BOTH PRACTICES'}</p><h2 className="m-0 text-lg font-medium">{arabic ? 'السور التي تدربت عليها مؤخراً' : 'Recently practiced Surahs'}</h2></div><History size={18} className="text-[#1C5948]"/></div>
        {!hasActivity ? <div className="rounded-xl border border-dashed border-[hsl(var(--border))] px-4 py-7 text-center"><p className="mb-2 text-sm font-medium">{arabic ? 'ابدأ بأول جلسة.' : 'Your page starts with a session.'}</p><p className="mb-4 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{arabic ? 'أكمل جولة استماع أو سجّل جلسة تدريب.' : 'Finish a listening round or mark a passage practice complete.'}</p><Link to="/memorize" className="text-xs font-semibold text-[#1C5948] no-underline">{arabic ? 'ابدأ التدريب' : 'Start passage practice'}</Link></div> : <div className="space-y-2">
          {recentSurahs.map((item) => <div key={item.key} className="flex items-center justify-between gap-3 rounded-xl bg-[hsl(var(--muted))] px-3.5 py-3"><span><strong className="block text-xs font-semibold">{item.surah}</strong><small className="text-[10px] text-[hsl(var(--muted-foreground))]">{item.reference} · {item.kind === 'practice' ? (arabic ? 'تدريب مقطع' : 'passage practice') : (arabic ? 'تعرّف بالاستماع' : 'listening quiz')}</small></span><time className="text-[10px] text-[hsl(var(--muted-foreground))]">{new Date(item.at).toLocaleDateString(locale)}</time></div>)}
        </div>}
        <p className="mb-0 mt-5 border-t border-[hsl(var(--border))] pt-4 text-xs text-[hsl(var(--muted-foreground))]">{arabic ? `إجمالي النقاط: ${totals.points}` : `Total quiz points: ${totals.points}`}</p>
      </section>
    </div>
  </div>;
}
