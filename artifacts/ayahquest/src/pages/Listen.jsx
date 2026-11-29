import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, CircleHelp, Headphones, LoaderCircle, Pause, Play, RotateCcw, Volume2, X } from 'lucide-react';
import { useChapters } from '@/hooks/useChapters';
import { useArabic } from '@/hooks/useArabic';
import { getAudio, getReciters, getVerses, getFallbackChapterData, resolveAudioUrl } from '@/lib/quranApi';
import { addQuizLog } from '@/lib/localData';
import { ErrorNotice, LoadingRows, OfflineNotice } from '@/components/Notice';

const roundsByLevel = { easy: 5, medium: 7, hard: 9 };
const levelNames = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const prompts = {
  en: { easy: 'Which Surah is being recited?', medium: 'Which verse reference matches this recitation?', hard: 'Choose the next verse.' },
  ar: { easy: 'ما السورة التي تُتلى؟', medium: 'ما مرجع الآية المطابق لهذه التلاوة؟', hard: 'اختر الآية التالية.' },
};
const shuffle = (items) => [...items].sort(() => Math.random() - 0.5);
const keyOf = (verse) => verse?.verse_key || '';
const describeVerse = (verse, chapter) => `${chapter?.name_simple || ''} ${verse?.verse_key || ''}`.trim();
const formatTime = (seconds) => {
  if (!Number.isFinite(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  return `${mins}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
};

export default function Listen() {
  const arabic = useArabic();
  const location = useLocation();
  const dailyChallenge = Boolean(location.state?.dailyChallenge);
  const { chapters, loading: chaptersLoading, error: chapterError, offline: chaptersOffline, fallback: chaptersFallback, retry: retryChapters } = useChapters();
  const audioRef = useRef(null);
  const usedRef = useRef(new Set());
  const contentRef = useRef(null);
  const [level, setLevel] = useState(dailyChallenge ? 'medium' : 'easy');
  const [stage, setStage] = useState('setup');
  const [question, setQuestion] = useState(null);
  const [options, setOptions] = useState([]);
  const [choice, setChoice] = useState(null);
  const [points, setPoints] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(chaptersOffline);
  const [audioNotice, setAudioNotice] = useState('');
  const [reciter, setReciter] = useState('');
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioRevealed, setAudioRevealed] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const questionLimit = dailyChallenge ? 3 : roundsByLevel[level];
  const chapterById = useMemo(() => new Map(chapters.map((chapter) => [Number(chapter.id), chapter])), [chapters]);

  useEffect(() => {
    getReciters().then(({ reciters }) => {
      const item = reciters.find((entry) => Number(entry.id) === 7);
      if (item?.reciter_name) setReciter(item.reciter_name);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setLevel(dailyChallenge ? 'medium' : 'easy');
    setStage('setup');
    setQuestion(null);
    setError('');
  }, [dailyChallenge]);

  useEffect(() => {
    setAudioLoading(Boolean(question?.audioUrl));
    setAudioError('');
    setAudioRevealed(false);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  }, [question?.audioUrl]);

  async function loadQuestion() {
    if (chapters.length < 4) {
      setError(arabic ? 'تحتاج هذه الجولة إلى أربع سور على الأقل.' : 'Four Surahs are needed for this round.');
      return;
    }
    setLoading(true);
    setError('');
    setChoice(null);
    setQuestion(null);
    try {
      if (!contentRef.current) {
        if (chaptersFallback) {
          contentRef.current = getFallbackChapterData();
        } else {
          const chapterCandidates = shuffle(chapters).slice(0, 4);
          const loaded = await Promise.all(chapterCandidates.map(async (chapter) => {
            try {
              const result = await getVerses(chapter.id);
              return { chapter, verses: result.verses || [], fallback: Boolean(result.fallback), offline: Boolean(result.offline) };
            } catch {
              return null;
            }
          }));
          let available = loaded.filter((item) => item?.verses.length);
          if (available.length < 4) available = getFallbackChapterData();
          contentRef.current = available;
        }
      }
      const content = contentRef.current || [];
      if (content.length < 4) throw new Error(arabic ? 'لا يتوفر نص موثّق كافٍ لهذه الجولة.' : 'There is not enough verified verse text available for this round.');
      const textOnly = chaptersFallback || content.some((item) => item.fallback);
      let candidate;
      for (const item of shuffle(content)) {
        const ordered = [...item.verses].sort((a, b) => Number(a.verse_number) - Number(b.verse_number));
        const eligible = ordered.filter((verse) => !usedRef.current.has(keyOf(verse)) && (level !== 'hard' || ordered.some((next) => Number(next.verse_number) === Number(verse.verse_number) + 1)));
        if (eligible.length) {
          const sourceVerse = eligible[Math.floor(Math.random() * eligible.length)];
          const nextVerse = ordered.find((verse) => Number(verse.verse_number) === Number(sourceVerse.verse_number) + 1) || null;
          candidate = { ...item, sourceVerse, nextVerse };
          break;
        }
      }
      if (!candidate) throw new Error(arabic ? 'لا توجد أسئلة جديدة ضمن النص المتاح. ابدأ جولة جديدة.' : 'No unused questions remain in the available text. Start a new round.');

      let audioFile = null;
      if (!textOnly) {
        try {
          const audioResult = await getAudio(candidate.chapter.id);
          audioFile = audioResult.audioFiles.find((file) => keyOf(file) === keyOf(candidate.sourceVerse) && file.url) || null;
        } catch { audioFile = null; }
      }
      const textMode = textOnly || !audioFile;
      const alternateVerses = content.flatMap((item) => item.verses
        .filter((verse) => keyOf(verse) !== keyOf(candidate.sourceVerse) && keyOf(verse) !== keyOf(candidate.nextVerse))
        .map((verse) => ({ verse, chapter: item.chapter })));

      let answers;
      let expected;
      if (level === 'easy') {
        expected = candidate.chapter;
        answers = shuffle([candidate.chapter, ...shuffle(chapters.filter((chapter) => Number(chapter.id) !== Number(candidate.chapter.id))).slice(0, 3)]);
      } else if (level === 'medium') {
        expected = candidate.sourceVerse;
        const distractors = shuffle(alternateVerses).slice(0, 3).map((item) => item.verse);
        answers = shuffle([candidate.sourceVerse, ...distractors]);
      } else {
        expected = candidate.nextVerse;
        const distractors = shuffle(alternateVerses).slice(0, 3).map((item) => item.verse);
        answers = shuffle([candidate.nextVerse, ...distractors]);
      }
      if (answers.length !== 4) throw new Error(arabic ? 'لم يتوفر أربعة خيارات موثّقة لهذا السؤال.' : 'Four verified answer choices are not available for this question.');
      usedRef.current.add(keyOf(candidate.sourceVerse));
      setQuestion({
        ...candidate,
        audioUrl: audioFile ? resolveAudioUrl(audioFile.url) : '',
        textMode,
        expected,
        prompt: prompts[arabic ? 'ar' : 'en'][level],
      });
      setOptions(answers);
      setOffline(chaptersOffline || content.some((item) => item.offline || item.fallback));
      setAudioNotice(textMode
        ? (textOnly
          ? (arabic ? 'الصوت غير مُعدّ في بيانات النص المحلي. تستمر الجولة باستخدام نص موثّق.' : 'Audio is not configured for the local text fallback. The quiz continues with verified text.')
          : (arabic ? 'التلاوة الصوتية غير متاحة. تستمر الجولة باستخدام نص موثّق.' : 'Recitation audio is unavailable. The quiz continues with verified Quran text.'))
        : '');
      setStage('question');
    } catch (cause) {
      setError(cause.message || (arabic ? 'تعذر تحميل السؤال.' : 'Unable to load a question.'));
    } finally {
      setLoading(false);
    }
  }

  async function begin() {
    usedRef.current = new Set();
    contentRef.current = null;
    setPoints(0);
    setCorrectCount(0);
    setAnswered(0);
    setResults([]);
    setStage('question');
    await loadQuestion();
  }

  function getOptionKey(option) {
    return level === 'easy' ? Number(option.id) : keyOf(option);
  }
  function formatOption(option) {
    if (level === 'easy') return arabic ? option.name_arabic : option.name_simple;
    if (level === 'medium') {
      const chapter = chapterById.get(Number(String(option.verse_key).split(':')[0]));
      const surahName = arabic ? chapter?.name_arabic : chapter?.name_simple;
      return `${option.verse_key} · ${surahName || ''}`;
    }
    return option.text_uthmani;
  }
  function answer(option) {
    if (choice || !question) return;
    audioRef.current?.pause();
    const expectedKey = level === 'easy' ? Number(question.expected.id) : keyOf(question.expected);
    const selectedKey = getOptionKey(option);
    const correct = selectedKey === expectedKey;
    const gained = correct ? 10 : 0;
    const expectedLabel = level === 'easy'
      ? (arabic ? question.chapter.name_arabic : question.chapter.name_simple)
      : level === 'medium'
        ? describeVerse(question.sourceVerse, question.chapter)
        : question.nextVerse.verse_key;
    const selectedLabel = level === 'easy'
      ? option.name_simple
      : level === 'medium'
        ? option.verse_key
        : option.text_uthmani;
    setChoice({ selectedKey, correct });
    setAnswered((value) => value + 1);
    if (correct) setCorrectCount((value) => value + 1);
    setPoints((value) => value + gained);
    setResults((previous) => [...previous, {
      question: question.prompt,
      answer: expectedLabel,
      selected: level === 'easy' && arabic ? option.name_arabic : selectedLabel,
      correct,
      points: gained,
      verse_key: question.sourceVerse.verse_key,
      chapter: question.chapter,
    }]);
  }

  function finishOrContinue() {
    if (answered >= questionLimit) {
      const incorrectCount = answered - correctCount;
      addQuizLog({ completedAt: new Date().toISOString(), questionCount: answered, correctCount, incorrectCount, points, results });
      setStage('results');
      return;
    }
    loadQuestion();
  }

  function restart() {
    setStage('setup');
    setQuestion(null);
    setChoice(null);
    setError('');
    setAudioNotice('');
  }
  async function togglePlay() {
    if (!audioRef.current || !question?.audioUrl) return;
    setAudioError('');
    try {
      if (audioRef.current.paused) await audioRef.current.play();
      else audioRef.current.pause();
    } catch {
      setAudioError(arabic ? 'تعذر تشغيل التلاوة. حاول مجدداً.' : 'Recitation playback could not start. Try again.');
    }
  }
  function replayAudio() {
    if (!audioRef.current || !question?.audioUrl) return;
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => setAudioError(arabic ? 'تعذر تشغيل التلاوة.' : 'Recitation audio could not start.'));
  }
  function seekAudio(event) {
    if (audioRef.current && Number.isFinite(duration)) {
      audioRef.current.currentTime = Number(event.target.value);
      setCurrentTime(Number(event.target.value));
    }
  }
  const questionLimitText = dailyChallenge ? (arabic ? 'تحدّي اليوم · ٣ أسئلة' : "Today's challenge · 3 questions") : `${roundsByLevel[level]} ${arabic ? 'أسئلة' : 'questions'}`;
  const sourceChapterName = question ? (arabic ? question.chapter.name_arabic : question.chapter.name_simple) : '';
  return <div className="page-wrap page-enter">
    {offline && <OfflineNotice label={arabic ? 'تُستخدم بيانات محلية موثّقة. لا يُستبدل الصوت غير المتاح.' : 'Verified local text is in use. Unavailable audio is never substituted.'}/>}
    <div className="mb-8">
      <p className="eyebrow mb-3">{arabic ? 'تدريب الاستماع' : 'LISTENING PRACTICE'}</p>
      <h1 className="m-0 text-3xl font-medium tracking-[-.04em] md:text-[40px]">{arabic ? 'استمع وتعرّف' : 'Listen & identify'}</h1>
      <p className="mb-0 mt-3 max-w-xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">{arabic ? 'تدرّج في التحدي، واستمع إلى تلاوة حقيقية عندما يتوفر الصوت. يظهر مرجع الآية بعد إجابتك.' : 'Choose a challenge, listen to a real recitation when available, then see the source verse after answering.'}</p>
    </div>
    {chaptersLoading ? <LoadingRows/> : chapterError ? <ErrorNotice message={chapterError} onRetry={retryChapters}/> : null}
    {!chaptersLoading && chaptersFallback && <OfflineNotice label={arabic ? 'الصوت غير مُعدّ في البيانات المحلية. يمكنك متابعة تحدّي التعرّف على النص الموثّق.' : 'Audio is not configured in the local fallback. Continue with the verified text-identification quiz.'}/>}
    {error && <div className="mb-5"><ErrorNotice message={error} onRetry={loadQuestion}/></div>}

    {stage === 'setup' && <section className="panel max-w-3xl p-6 md:p-9">
      <div className="mb-7 flex items-start gap-4">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e5eee8] text-[#1C5948]"><Headphones size={22}/></span>
          <div><p className="eyebrow mb-1">{dailyChallenge ? (arabic ? 'تحدّي اليوم' : "TODAY'S CHALLENGE") : (arabic ? 'تعرّف على التلاوة' : 'RECITATION RECOGNITION')}</p>
          <h2 className="m-0 text-xl font-medium">{dailyChallenge ? (arabic ? 'ثلاثة أسئلة اليوم' : "Today's three questions") : (arabic ? 'اختر مستوى التحدي' : 'Choose your challenge')}</h2>
          <p className="mb-0 mt-2 text-xs text-[hsl(var(--muted-foreground))]">{arabic ? '١٠ نقاط لكل إجابة صحيحة.' : 'Earn 10 points for each correct answer.'}</p>
        </div>
      </div>
      {!dailyChallenge && <div className="grid gap-3 sm:grid-cols-3">
        {Object.entries(levelNames).map(([value, label]) => <button key={value} onClick={() => setLevel(value)} className={`rounded-xl border p-4 text-start transition-colors ${level === value ? 'border-[#1C5948] bg-[#eaf0e8] dark:bg-[#1b342b]' : 'border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]'}`}>
          <span className="block text-sm font-semibold">{arabic ? ({ easy:'سهل', medium:'متوسط', hard:'صعب' }[value]) : label}</span>
          <span className="mt-1 block text-[11px] text-[hsl(var(--muted-foreground))]">{value === 'easy' ? (arabic ? 'التعرّف على السورة' : 'Identify the Surah') : value === 'medium' ? (arabic ? 'التعرّف على مرجع الآية' : 'Identify the verse reference') : (arabic ? 'اختر الآية التالية' : 'Choose the next verse')}</span>
        </button>)}
      </div>}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[hsl(var(--border))] pt-5">
        <div className="text-xs leading-5 text-[hsl(var(--muted-foreground))]">{arabic ? 'القارئ' : 'Reciter'} <span className="font-medium text-[hsl(var(--foreground))]">{reciter || (arabic ? 'غير متاح دون اتصال' : 'Unavailable offline')}</span><br/>{questionLimitText}<br/>{arabic?'أربع إجابات في كل سؤال':'Four answer choices per question'}</div>
        <button disabled={chaptersLoading || chapters.length < 4 || loading} onClick={begin} className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold">{loading ? <LoaderCircle size={16} className="animate-spin"/> : <Play size={15}/>} {arabic ? 'ابدأ التحدي' : 'Begin challenge'}</button>
      </div>
      {chapters.length > 0 && chapters.length < 4 && <p className="mb-0 mt-4 text-xs text-[#9a5d4e]">{arabic ? 'نحتاج إلى أربع سور للاختيارات.' : 'Four Surahs are required for four answer choices.'}</p>}
    </section>}

    {stage === 'question' && loading && !question && <section className="max-w-3xl"><LoadingRows/></section>}
    {stage === 'question' && question && <section className="max-w-3xl">
      <div className="mb-4 flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))]"><span>{arabic ? 'السؤال' : 'Question'} {Math.min(answered + (choice ? 0 : 1), questionLimit)} {arabic ? 'من' : 'of'} {questionLimit}</span><span>{points} {arabic ? 'نقطة' : 'points'}</span></div>
      <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-[hsl(var(--muted))]"><div className="h-full rounded-full bg-[#D7B66D] transition-all" style={{ width: `${(answered / questionLimit) * 100}%` }}/></div>
      <div className="panel p-6 md:p-9">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div><p className="eyebrow mb-1">{arabic ? ({easy:'سهل',medium:'متوسط',hard:'صعب'}[level]) : levelNames[level]}</p><h2 className="m-0 text-lg font-medium">{question.prompt}</h2></div>
          {choice && <span className="rounded-full bg-[hsl(var(--muted))] px-3 py-1.5 text-[10px] text-[hsl(var(--muted-foreground))]">{question.sourceVerse.verse_key}</span>}
        </div>
        <div className="mb-6 rounded-2xl bg-[#123D32] px-5 py-6 text-[#F8F6EF]">
          {question.audioUrl ? <>
            {!audioRevealed ? <div className="flex flex-col items-center justify-center gap-4 py-6 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full border border-white/20 text-[#D7B66D]"><Volume2 size={22}/></span>
              <div><p className="m-0 text-sm font-medium">{arabic ? 'التلاوة مخفية' : 'Recitation hidden'}</p><p className="mb-0 mt-1 text-[11px] text-white/65">{arabic ? 'اضغط للاستماع إلى التلاوة.' : 'Tap to play the recitation when you are ready.'}</p></div>
              <button data-testid="button-reveal-audio" onClick={() => setAudioRevealed(true)} className="inline-flex items-center gap-2 rounded-full bg-[#D7B66D] px-5 py-2.5 text-sm font-semibold text-[#202820]"><Play size={15}/>{arabic ? 'استمع للتلاوة' : 'Tap to listen'}</button>
            </div> : <>
            <div className="mb-4 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-[#D7B66D]"><Volume2 size={19}/></span><div><p className="m-0 text-sm font-medium">{reciter || (arabic ? 'التلاوة' : 'Recitation')}</p><p className="m-0 mt-1 text-[10px] text-white/65">{choice ? `${sourceChapterName} · ${question.sourceVerse.verse_key}` : (arabic ? 'استمع ثم أجب' : 'Listen, then answer')}</p></div></div>
            <audio ref={audioRef} src={question.audioUrl} preload="metadata" onLoadStart={() => setAudioLoading(true)} onCanPlay={() => setAudioLoading(false)} onLoadedMetadata={(event) => { setDuration(event.currentTarget.duration || 0); setAudioLoading(false); }} onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onEnded={() => setIsPlaying(false)} onError={() => { setAudioLoading(false); setAudioError(arabic ? 'التلاوة الصوتية غير متاحة. لم يُستخدم صوت بديل.' : 'Recitation audio is unavailable. No substitute audio was used.'); }} />
            <div className="flex flex-wrap items-center gap-3">
              <button aria-label={isPlaying ? (arabic?'إيقاف مؤقت':'Pause') : (arabic?'تشغيل':'Play')} onClick={togglePlay} disabled={audioLoading} className="grid h-10 w-10 place-items-center rounded-full bg-[#D7B66D] text-[#202820]">{audioLoading ? <LoaderCircle size={17} className="animate-spin"/> : isPlaying ? <Pause size={16}/> : <Play size={16}/>}</button>
              <button onClick={replayAudio} disabled={audioLoading} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-2 text-xs hover:bg-white/10"><RotateCcw size={13}/>{arabic ? 'إعادة' : 'Replay'}</button>
              <div className="flex min-w-[180px] flex-1 items-center gap-2">
                <span className="min-w-[36px] text-[10px] tabular-nums">{formatTime(currentTime)}</span>
                <input aria-label={arabic ? 'موضع التلاوة' : 'Audio position'} type="range" min="0" max={duration || 0} step="0.1" value={Math.min(currentTime, duration || 0)} onChange={seekAudio} className="h-1.5 min-w-0 flex-1 accent-[#D7B66D]"/>
                <span className="min-w-[36px] text-[10px] tabular-nums">{formatTime(duration)}</span>
              </div>
            </div>
            {audioError && <p role="status" className="mb-0 mt-3 text-xs text-[#f2c2b5]">{audioError}</p>}
            </>}
          </> : <div className="flex items-start gap-3">
            <Volume2 size={18} className="mt-0.5 shrink-0 text-[#D7B66D]"/>
            <div><p className="m-0 text-sm font-medium">{arabic ? 'وضع التعرّف على النص' : 'Text identification mode'}</p><p className="mb-0 mt-1 text-xs leading-5 text-white/75">{audioNotice}</p>
              <p className="arabic mb-0 mt-4 text-2xl leading-[2] text-[#F8F6EF]" lang="ar" dir="rtl">{question.sourceVerse.text_uthmani}</p>
            </div>
          </div>}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((option, index) => {
            const optionKey = getOptionKey(option);
            const selected = choice?.selectedKey === optionKey;
            const expectedKey = getOptionKey(question.expected);
            const isCorrectOption = optionKey === expectedKey;
            const style = choice && isCorrectOption ? 'border-[#1C5948] bg-[#eaf1e9] dark:bg-[#1b342b]' : selected && !choice.correct ? 'border-[#bd786a] bg-[#fbefec]' : 'border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]';
            return <button key={String(optionKey)} onClick={() => answer(option)} disabled={!!choice} className={`flex min-h-14 items-center gap-3 rounded-xl border px-4 text-start ${style}`}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[hsl(var(--muted))] text-[11px]">{String.fromCharCode(65 + index)}</span>
              <span className={`flex-1 text-sm font-medium ${level === 'hard' ? 'arabic text-lg leading-8' : ''}`} dir={level === 'hard' ? 'rtl' : undefined}>{formatOption(option)}</span>
              {choice && isCorrectOption && <Check size={16} className="shrink-0 text-[#1C5948]"/>}
              {selected && choice && !choice.correct && <X size={16} className="shrink-0 text-[#a65d4f]"/>}
            </button>;
          })}
        </div>
        {choice && <div className="mt-5 rounded-xl border border-[hsl(var(--border))] p-4">
          <p className="m-0 flex items-center gap-2 text-sm font-semibold">{choice.correct ? <Check size={16} className="text-[#1C5948]"/> : <CircleHelp size={16} className="text-[#9a732b]"/>}{choice.correct ? (arabic ? 'إجابة صحيحة · +١٠ نقاط' : 'Correct · +10 points') : (arabic ? `الإجابة: ${expectedLabelForResult(question, level, arabic)}` : `Answer: ${expectedLabelForResult(question, level, arabic)}`)}</p>
          <p className="arabic mb-2 mt-3 text-2xl leading-[2] text-[hsl(var(--foreground))]" dir="rtl" lang="ar">{question.sourceVerse.text_uthmani}</p>
          {level === 'hard' && <p className="arabic mb-2 mt-3 text-2xl leading-[2] text-[hsl(var(--foreground))]" dir="rtl" lang="ar">{question.nextVerse.text_uthmani}</p>}
          <p className="mb-0 text-[11px] text-[hsl(var(--muted-foreground))]">{sourceChapterName} · {question.sourceVerse.verse_key}{level === 'hard' ? ` → ${question.nextVerse.verse_key}` : ''}</p>
          <button onClick={finishOrContinue} className="btn-primary mt-4 rounded-lg px-4 py-2.5 text-xs font-semibold">{answered >= questionLimit ? (arabic ? 'عرض النتيجة' : 'See results') : (arabic ? 'السؤال التالي' : 'Next question')}</button>
        </div>}
      </div>
    </section>}

    {stage === 'results' && <section className="panel max-w-2xl p-7 md:p-10">
      <p className="eyebrow mb-2">{arabic ? 'اكتملت الجولة' : 'ROUND COMPLETE'}</p><h2 className="m-0 text-3xl font-medium tracking-tight">{arabic ? 'أحسنت الاستمرار.' : 'You stayed with it.'}</h2>
      <div className="my-7 flex flex-wrap items-end gap-x-4 gap-y-2"><strong className="text-6xl font-medium tracking-[-.06em] text-[#1C5948]">{points}</strong><span className="pb-2 text-sm text-[hsl(var(--muted-foreground))]">{arabic ? 'نقطة' : 'points'}</span><span className="pb-2 text-sm text-[hsl(var(--muted-foreground))]">{correctCount} {arabic ? 'صحيحة' : 'correct'} / {questionLimit}</span></div>
      <p className="text-sm leading-6 text-[hsl(var(--muted-foreground))]">{arabic ? 'حُفظت نتائج الجولة على هذا الجهاز.' : 'This round has been saved on this device.'}</p>
      <div className="mb-5 space-y-2">{results.map((result, index) => <div key={`${result.verse_key}-${index}`} className="flex items-center justify-between gap-4 rounded-xl bg-[hsl(var(--muted))] px-4 py-3 text-xs"><span className="flex min-w-0 items-center gap-2">{result.correct ? <Check size={14} className="shrink-0 text-[#1C5948]"/> : <X size={14} className="shrink-0 text-[#a65d4f]"/>}<span className="truncate">{result.answer}<small className="ms-2 text-[hsl(var(--muted-foreground))]">{result.verse_key}</small></span></span><span className="shrink-0 text-[hsl(var(--muted-foreground))]">{result.points} {arabic ? 'نقطة' : 'pts'}</span></div>)}</div>
      <button onClick={restart} className="btn-primary mt-4 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"><RotateCcw size={15}/>{arabic ? 'جولة جديدة' : 'Start another round'}</button>
    </section>}
  </div>;
}

function expectedLabelForResult(question, level, arabic) {
  if (level === 'easy') return arabic ? question.chapter.name_arabic : question.chapter.name_simple;
  if (level === 'medium') return question.sourceVerse.verse_key;
  return question.nextVerse.verse_key;
}
