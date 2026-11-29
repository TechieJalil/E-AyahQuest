import { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, Check, Eye, EyeOff, RotateCcw, Shuffle, SkipForward, Sparkles } from 'lucide-react';
import { useChapters } from '@/hooks/useChapters';
import { useArabic } from '@/hooks/useArabic';
import { addPracticeLog } from '@/lib/localData';
import { getVerses } from '@/lib/quranApi';
import { ErrorNotice, LoadingRows, OfflineNotice } from '@/components/Notice';

function verseNumber(verse) { return Number(verse.verse_number || String(verse.verse_key || '').split(':')[1]); }

export default function Memorize() {
  const arabic=useArabic();
  const {chapters,loading:chaptersLoading,error:chaptersError,offline:chaptersOffline,retry:retryChapters}=useChapters();
  const [surahId,setSurahId]=useState('');
  const [startVerse,setStartVerse]=useState(1);
  const [endVerse,setEndVerse]=useState(1);
  const [activeVerse,setActiveVerse]=useState(1);
  const [verses,setVerses]=useState([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [offline,setOffline]=useState(false);
  const [hidden,setHidden]=useState({});
  const [completed,setCompleted]=useState(false);
  const [notice,setNotice]=useState('');
  const [selectedWord,setSelectedWord]=useState(null);
  const [recallLevel,setRecallLevel]=useState('easy');
  const [selectedVerses,setSelectedVerses]=useState([]);
  const [passageHidden,setPassageHidden]=useState(true);
  const [reloadPassage,setReloadPassage]=useState(0);
  const selectedChapter=chapters.find((chapter)=>Number(chapter.id)===Number(surahId));
  const visibleVerses=useMemo(()=>verses.filter((verse)=>verseNumber(verse)>=Number(startVerse)&&verseNumber(verse)<=Number(endVerse)),[verses,startVerse,endVerse]);
  const wordsByVerse=useMemo(()=>Object.fromEntries(visibleVerses.map((verse)=>[verseNumber(verse),(verse.text_uthmani||'').trim().split(/\s+/).filter(Boolean)])),[visibleVerses]);

  useEffect(()=>{if(chapters.length&&!surahId){setSurahId(String(chapters[0].id));setEndVerse(Math.min(3,chapters[0].verses_count||1));}},[chapters,surahId]);
  useEffect(()=>{
    if(!surahId)return;
    let active=true;setLoading(true);setError('');setHidden({});setSelectedVerses([]);setRecallLevel('easy');setCompleted(false);setPassageHidden(true);
    getVerses(surahId).then((result)=>{if(active){setVerses(result.verses);setOffline(result.offline||chaptersOffline);const maximum=selectedChapter?.verses_count||result.verses.length||1;setStartVerse(1);setEndVerse(Math.min(3,maximum));setActiveVerse(1);}}).catch((err)=>active&&setError(err.message||'Unable to load this passage.')).finally(()=>active&&setLoading(false));
    return()=>{active=false;};
  },[surahId,reloadPassage]);

  useEffect(()=>{if(Number(endVerse)<Number(startVerse))setEndVerse(Number(startVerse));},[startVerse,endVerse]);
  function changeChapter(value) { setSurahId(value); }
  function setVerseHidden(verseNum, hiddenState) {
    if (passageHidden && !hiddenState) { setPassageHidden(false); }
    const wordCount=(wordsByVerse[verseNum]||[]).length;
    setHidden((previous)=>({...previous,[verseNum]:hiddenState?Array.from({length:wordCount},(_,i)=>i):[]}));
    setCompleted(false);
  }
  function chooseWord(verseNum,index) {
    if (passageHidden) { setPassageHidden(false); return; }
    setSelectedWord({verseNum,index});
    setHidden((previous)=>{
      const next=new Set(previous[verseNum]||[]);
      next.add(index);
      return {...previous,[verseNum]:[...next]};
    });
    setCompleted(false);
  }
  function hideClickedWord() {
    if(selectedWord)chooseWord(selectedWord.verseNum,selectedWord.index);
    else setNotice(arabic ? 'المس كلمة أولاً ثم أخفِها.' : 'Tap a word in the passage first, then hide it here.');
  }
  function hideAll() {
    const result={};
    for(const [num,words] of Object.entries(wordsByVerse))result[num]=words.map((_,i)=>i);
    setHidden(result);setCompleted(false);
  }
  function applyRecallLevel(level) {
    setRecallLevel(level);
    setNotice('');
    setCompleted(false);
    if (level === 'easy') {
      setHidden({});
      setSelectedVerses([]);
      setPassageHidden(false);
    } else if (level === 'medium') {
      setPassageHidden(false);
      setSelectedVerses([activeVerse]);
      const wordCount = (wordsByVerse[activeVerse] || []).length;
      setHidden((previous) => ({ ...previous, [activeVerse]: Array.from({ length: wordCount }, (_, index) => index) }));
    } else {
      const result = {};
      visibleVerses.forEach((verse, index) => {
        const num = verseNumber(verse);
        const words = wordsByVerse[num] || [];
        result[num] = index === 0 ? [] : words.map((_, wordIndex) => wordIndex);
      });
      setHidden(result);
      setSelectedVerses([]);
    }
  }
  function toggleSelectedVerse(num) {
    setSelectedVerses((previous) => previous.includes(num) ? previous.filter((value) => value !== num) : [...previous, num]);
  }
  function hideSelectedVerses() {
    if (!selectedVerses.length) {
      setNotice(arabic ? 'اختر آية واحدة على الأقل أولاً.' : 'Select one or more verses first.');
      return;
    }
    const next = { ...hidden };
    for (const num of selectedVerses) next[num] = (wordsByVerse[num] || []).map((_, index) => index);
    setHidden(next);
    setCompleted(false);
  }
  function revealAll() { setHidden({});setPassageHidden(false);setCompleted(false); }
  function hideRandom() {
    const next={...hidden};
    for(const [num,words] of Object.entries(wordsByVerse)){
      const selected=words.map((_,i)=>i).filter(()=>Math.random()<.34);
      next[num]=[...new Set([...(next[num]||[]),...selected])];
    }
    setHidden(next);setCompleted(false);
  }
  function revealOne() {
    for(const verse of visibleVerses){
      const num=verseNumber(verse);const current=hidden[num]||[];
      if(current.length){const next=current.slice(1);setHidden((prev)=>({...prev,[num]:next}));setCompleted(false);return;}
    }
    setNotice(arabic ? 'المقطع ظاهر بالكامل.' : 'Everything in this passage is already revealed.');
  }
  function reset() { setHidden({});setSelectedVerses([]);setCompleted(false);setPassageHidden(true);setNotice(arabic ? 'أُعيد ضبط المقطع.' : 'Passage reset.'); }
  function complete() {
    if(!selectedChapter||!visibleVerses.length)return;
    addPracticeLog({surahId:Number(selectedChapter.id),surahName:selectedChapter.name_simple,surahArabicName:selectedChapter.name_arabic,startVerse:Number(startVerse),endVerse:Number(endVerse),completedAt:new Date().toISOString()});
    setCompleted(true);setNotice(arabic ? 'اكتملت جلسة التدريب وحُفظت على هذا الجهاز.' : 'Practice session completed and saved on this device.');
  }
  function nextExercise() {
    const max=selectedChapter?.verses_count||1;
    const nextStart=Number(endVerse)>=max?1:Number(endVerse)+1;
    setStartVerse(nextStart);setEndVerse(Math.min(nextStart+2,max));setActiveVerse(nextStart);setHidden({});setSelectedVerses([]);setCompleted(false);setPassageHidden(true);setNotice('');
  }

  return <div className="page-wrap page-enter">
    {offline&&<OfflineNotice label={arabic?'نصّ قرآني محلي موثّق. لا يوجد صوت في هذا التدريب.':'Offline fallback: verified Quran text is used. This practice has no audio.'}/>}
    <div className="mb-7"><p className="eyebrow mb-3">{arabic?'تدريب على مقطع':'PASSAGE PRACTICE'}</p><h1 className="m-0 text-3xl font-medium tracking-[-.04em] md:text-[40px]">{arabic?'مساحة للتذكّر':'Make room to recall.'}</h1><p className="mb-0 mt-3 max-w-xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">{arabic?'اختر مقطعاً، وأخفِ كلمات أو آيات ثم أظهرها عند الحاجة. لا يُسجّل النشاط إلا بعد إكمال الجلسة.':'Choose a passage, hide words or verses, and reveal them when you need a prompt. Practice activity is only recorded when you mark a session complete.'}</p></div>
    {chaptersError&&<div className="mb-5"><ErrorNotice message={chaptersError} onRetry={retryChapters}/></div>}
    <section className="panel mb-5 p-5 md:p-6">
          <div className="mb-4 flex items-center gap-2"><BookOpenCheck size={17} className="text-[#1C5948]"/><h2 className="m-0 text-sm font-semibold">{arabic?'حدّد المقطع':'Set your passage'}</h2></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_.7fr_.7fr_.8fr]">
        <label className="text-[11px] font-semibold text-[hsl(var(--muted-foreground))]">{arabic?'السورة':'SURAH'}<select data-testid="select-surah" value={surahId} onChange={(e)=>changeChapter(e.target.value)} disabled={chaptersLoading} className="mt-2 block h-11 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 text-sm text-[hsl(var(--foreground))]">{chapters.map((chapter)=><option key={chapter.id} value={chapter.id}>{arabic?chapter.name_arabic:chapter.name_simple} · {chapter.verses_count}</option>)}</select></label>
        <label className="text-[11px] font-semibold text-[hsl(var(--muted-foreground))]">{arabic?'من الآية':'FROM VERSE'}<input data-testid="input-start-verse" type="number" min="1" max={selectedChapter?.verses_count||1} value={startVerse} onChange={(e)=>{const value=Math.min(selectedChapter?.verses_count||1,Math.max(1,Number(e.target.value)));setStartVerse(value);setActiveVerse(value);}} className="mt-2 block h-11 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 text-sm"/></label>
        <label className="text-[11px] font-semibold text-[hsl(var(--muted-foreground))]">{arabic?'إلى الآية':'TO VERSE'}<input data-testid="input-end-verse" type="number" min={startVerse} max={selectedChapter?.verses_count||1} value={endVerse} onChange={(e)=>setEndVerse(Math.min(selectedChapter?.verses_count||1,Math.max(startVerse,Number(e.target.value))))} className="mt-2 block h-11 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 text-sm"/></label>
        <label className="text-[11px] font-semibold text-[hsl(var(--muted-foreground))]">{arabic?'الآية المحورية':'FOCUS VERSE'}<select data-testid="select-focus-verse" value={activeVerse} onChange={(e)=>setActiveVerse(Number(e.target.value))} className="mt-2 block h-11 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 text-sm text-[hsl(var(--foreground))]">{Array.from({length:Math.max(1,endVerse-startVerse+1)},(_,i)=>Number(startVerse)+i).map((num)=><option key={num} value={num}>{arabic?'الآية':'Verse'} {num}</option>)}</select></label>
      </div>
    </section>
    {loading?<LoadingRows/>:error?<div className="mb-5"><ErrorNotice message={error} onRetry={()=>setReloadPassage((value)=>value+1)}/></div>:null}
    {notice&&<div className="mb-4 rounded-xl border border-[#d7b66d]/60 bg-[#d7b66d]/10 px-4 py-3 text-xs">{notice}</div>}
    {!loading&&!error&&visibleVerses.length>0&&<>
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[hsl(var(--border))] px-5 py-4 md:px-7">
          <div><p className="eyebrow mb-1">{arabic?'المقطع المحدد':'YOUR SELECTED PASSAGE'}</p><h2 className="m-0 text-sm font-semibold">{arabic?selectedChapter?.name_arabic:selectedChapter?.name_simple} · {startVerse}–{endVerse}</h2></div>
          <span className="rounded-full bg-[hsl(var(--muted))] px-3 py-1.5 text-[10px] text-[hsl(var(--muted-foreground))]">{arabic?'نص فقط · بلا صوت':'Text only · no audio'}</span>
        </div>
        <div className="divide-y divide-[hsl(var(--border))] px-5 md:px-7">
          {passageHidden&&<button data-testid="button-reveal-passage" onClick={()=>setPassageHidden(false)} className="flex w-full items-center justify-center gap-2 py-6 text-sm font-semibold text-[#1C5948] transition-colors hover:bg-[hsl(var(--muted))]"><Eye size={16}/>{arabic?'المقطع مخفي — اضغط لإظهار السورة':'Passage hidden — tap to reveal the Surah'}</button>}
          {visibleVerses.map((verse)=>{
            const num=verseNumber(verse);const words=wordsByVerse[num]||[];const hiddenWords=new Set(passageHidden?words.map((_,i)=>i):(hidden[num]||[]));
            return <div key={verse.verse_key} className={`py-5 ${num===activeVerse?'rounded-lg':''}`}>
              <div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><span className="grid h-7 min-w-7 place-items-center rounded-full border border-[hsl(var(--border))] px-1 text-[10px]">{num}</span>{recallLevel==='medium'&&<label className="flex items-center gap-1 text-[10px] text-[hsl(var(--muted-foreground))]"><input type="checkbox" checked={selectedVerses.includes(num)} onChange={()=>toggleSelectedVerse(num)} aria-label={`${arabic?'اختيار الآية':'Select verse'} ${num}`}/>{arabic?'اختيار':'Select'}</label>}</div><button onClick={()=>{setActiveVerse(num);setVerseHidden(num,hiddenWords.size!==words.length);}} className="btn-outline inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px]"><EyeOff size={13}/>{hiddenWords.size===words.length?(arabic?'إظهار الآية':'Reveal verse'):(arabic?'إخفاء الآية':'Hide verse')}</button></div>
              <p className="arabic m-0 text-[26px] leading-[2.25] md:text-[33px]" dir="rtl" lang="ar" aria-label={`${selectedChapter?.name_simple} verse ${num}`}>
                {words.map((word,index)=><span key={`${verse.verse_key}-${index}`} onClick={()=>chooseWord(num,index)} role="button" tabIndex={0} onKeyDown={(e)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();chooseWord(num,index);}}} title={hiddenWords.has(index)?(arabic?'كلمة مخفية. استخدم إظهار كلمة أو الكل.':'Hidden word. Use Reveal one or Reveal all.'):(arabic?'المس الكلمة لإخفائها.':'Click a word to hide it.')} className={`mem-word ${hiddenWords.has(index)?'mem-word-hidden':''}`}>{word}{index<words.length-1?' ':''}</span>)}
              </p>
            </div>;
          })}
        </div>
      </section>
      <section className="panel mt-5 p-5 md:p-6">
        <div className="mb-4 flex items-center justify-between gap-3"><div><p className="eyebrow mb-1">{arabic?'أدوات التذكّر':'RECALL TOOLS'}</p><h2 className="m-0 text-sm font-semibold">{arabic?'اختر مستوى التذكّر':'Choose recall difficulty'}</h2></div><Sparkles size={18} className="text-[#D7B66D]"/></div>
        <div className="mb-4 grid gap-2 sm:grid-cols-3">
          {['easy','medium','hard'].map((level)=><button key={level} onClick={()=>applyRecallLevel(level)} className={`rounded-xl border p-3 text-start ${recallLevel===level?'border-[#1C5948] bg-[#eaf0e8] dark:bg-[#1b342b]':'border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]'}`}><strong className="block text-xs">{arabic?({easy:'سهل',medium:'متوسط',hard:'صعب'}[level]):({easy:'Easy',medium:'Medium',hard:'Hard'}[level])}</strong><small className="mt-1 block text-[10px] leading-4 text-[hsl(var(--muted-foreground))]">{level==='easy'?(arabic?'إخفاء كلمات فردية':'Hide individual words'):level==='medium'?(arabic?'اختيار آيات لإخفائها':'Select verses to hide'):(arabic?'إخفاء الكل عدا الآية الأولى':'Hide all but the first verse')}</small></button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={hideClickedWord} className="btn-outline rounded-lg px-3 py-2.5 text-xs">{arabic?'أخفِ الكلمة المحددة':'Hide clicked word'}</button>
          <button onClick={hideRandom} className="btn-outline inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs"><Shuffle size={13}/>{arabic?'أخفِ كلمات عشوائية':'Hide random words'}</button>
          {recallLevel==='medium'&&<button onClick={hideSelectedVerses} className="btn-outline inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs"><EyeOff size={13}/>{arabic?'أخفِ الآيات المحددة':'Hide selected verses'}</button>}
          <button onClick={()=>setVerseHidden(activeVerse,true)} className="btn-outline inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs"><EyeOff size={13}/>{arabic?'أخفِ الآية المحددة':'Hide selected verse'}</button>
          {recallLevel==='hard'&&<button onClick={()=>applyRecallLevel('hard')} className="btn-outline rounded-lg px-3 py-2.5 text-xs">{arabic?'أخفِ الكل عدا الأولى':'Hide all but first verse'}</button>}
          <button onClick={hideAll} className="btn-outline rounded-lg px-3 py-2.5 text-xs">{arabic?'أخفِ الكل':'Hide all'}</button>
          <button onClick={revealOne} className="btn-outline inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs"><Eye size={13}/>{arabic?'أظهر كلمة':'Reveal one'}</button>
          <button onClick={revealAll} className="btn-outline inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs"><Eye size={13}/>{arabic?'أظهر الكل':'Reveal all'}</button>
          <button onClick={reset} className="btn-outline inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs"><RotateCcw size={13}/>{arabic?'إعادة ضبط':'Reset'}</button>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[hsl(var(--border))] pt-5">
          <p className="m-0 max-w-sm text-[11px] leading-5 text-[hsl(var(--muted-foreground))]">{completed?(arabic?'حُفظت الجلسة محلياً. هذا سجلّ تدريب وليس ادعاءً بالحفظ.':'Session saved locally. This records practice activity, not a claim of memorization.'):(arabic?'عند الاستعداد، أكمل جلسة التدريب لإضافتها إلى نشاطك.':'When you are ready, mark this practice session complete to add it to your activity.')}</p>
          <div className="flex gap-2">
            <button onClick={nextExercise} className="btn-outline inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs"><SkipForward size={14}/>{arabic?'التدريب التالي':'Next exercise'}</button>
            <button onClick={complete} disabled={completed} className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold"><Check size={14}/>{completed?(arabic?'مكتمل':'Completed'):(arabic?'إكمال التدريب':'Mark practice completed')}</button>
          </div>
        </div>
      </section>
    </>}
  </div>;
}
