import { useEffect, useRef, useState, type RefObject, type TouchEvent as RTouchEvent, type WheelEvent as RWheelEvent } from 'react';
import { Modal } from '../../../shared/Modal';
import { put, remove, uid, useCollection } from '../../../shared/db';
import { byTime, CAL, fmtDay, fmtTime, fmtWhen, isoDay, lastDay, todayIso, type CalEvent } from './data';

// ---------- saying an event ----------

type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort(): void;
  onresult: ((e: any) => void) | null; onend: (() => void) | null; onerror: ((e: any) => void) | null;
  onstart: (() => void) | null; onaudiostart: (() => void) | null };
const Recognition: (new () => Rec) | undefined = typeof window === 'undefined' ? undefined
  : (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
const MIC_OFF = 'stm.cal.micOff';
/**
 * The app installed on an iPhone or iPad home screen: speech recognition is there but never hears
 * anything (seen on the owner's phone, December 2026), so the microphone buttons open the keyboard
 * for its own dictation key instead, with no way back to the app's microphone.
 */
const IOS_APP = typeof window !== 'undefined' && (
  (navigator as any).standalone === true
  || ((/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
    && window.matchMedia?.('(display-mode: standalone)').matches));
const SPEECH = IOS_APP ? undefined : Recognition;

function MicIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function KeyboardIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="5.5" width="20" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6 9.5h.01M9.5 9.5h.01M13 9.5h.01M16.5 9.5h.01M6 12.5h.01M9.5 12.5h.01M13 12.5h.01M16.5 12.5h.01M8 15.5h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Saying (or typing) an event: speech recognition where the browser has it,
 * saved as soon as you stop talking. If the browser refuses the microphone, it
 * is remembered and the app falls back to a text box (the keyboard's own
 * dictation key still lets you speak). `day` is a day the events go on when the
 * sentence names none.
 */
function useSay(day?: string) {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [added, setAdded] = useState<CalEvent[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [micOff, setMicOff] = useState(() => { try { return !!localStorage.getItem(MIC_OFF); } catch { return false; } });
  const rec = useRef<Rec | null>(null);
  const heard = useRef('');
  useEffect(() => () => rec.current?.abort(), []);

  const save = async (said: string): Promise<boolean> => {
    const t = said.trim();
    if (!t) return false;
    const { parseSpoken } = await import('./parse');
    const drafts = parseSpoken(t, new Date(), day);
    if (!drafts.length) {
      setMsg(day ? 'Nothing to add in that.' : `I could not find a day in “${t}”. Say a day too, like “tomorrow”, “Friday” or “December 12”.`);
      setAdded([]);
      return false;
    }
    const now = new Date().toISOString();
    const evs: CalEvent[] = drafts.map((d) => ({ id: uid(), ...d, said: t, createdAt: now, updatedAt: now }));
    for (const e of evs) await put(CAL, e);
    setAdded(evs); setMsg(null); setText('');
    return true;
  };

  /** The app's own microphone does not work here: remember it and use the keyboard's dictation from now on. */
  const giveUp = (why: string) => {
    try { localStorage.setItem(MIC_OFF, '1'); } catch { /* ignore */ }
    setMicOff(true); setListening(false);
    setMsg(why);
  };
  const retryMic = () => { try { localStorage.removeItem(MIC_OFF); } catch { /* ignore */ } setMicOff(false); setMsg(null); };

  const canListen = !!SPEECH && !micOff;
  /**
   * Starts listening; returns false when there is no microphone to use (show the text box instead).
   * The installed iPhone app can have speech recognition that never starts or ends at once without
   * hearing anything; then the app switches to the keyboard's dictation for good (retry is offered).
   */
  const listen = (): boolean => {
    if (listening) { rec.current?.stop(); return true; }
    if (!SPEECH || micOff) return false;
    const r = new SPEECH();
    r.lang = 'en-CA'; r.interimResults = true; r.continuous = false;
    heard.current = '';
    let started = false;
    let failed = false;
    const fail = () => {
      if (failed || heard.current.trim()) return;
      failed = true;
      try { r.abort(); } catch { /* ignore */ }
      giveUp('The app’s microphone does not work on this phone. Tap the microphone again: the keyboard opens, then tap the 🎤 key on it and speak.');
    };
    // Working means hearing audio; "start" alone is not enough. 6 s leaves time for a permission prompt.
    const dog = window.setTimeout(() => { if (!started) fail(); }, 6000);
    const at = Date.now();
    r.onstart = null;
    r.onaudiostart = () => { started = true; };
    r.onresult = (e: any) => {
      started = true;
      heard.current = Array.from(e.results as ArrayLike<any>).map((x: any) => x[0]?.transcript ?? '').join(' ');
      setText(heard.current);
    };
    r.onerror = (e: any) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture' || e.error === 'network') fail();
      else if (e.error !== 'no-speech' && e.error !== 'aborted') setMsg('I did not catch that. Try again.');
    };
    r.onend = () => {
      window.clearTimeout(dog);
      setListening(false); rec.current = null;
      if (heard.current.trim()) { void save(heard.current); return; }
      // Ended almost at once without hearing anything: the microphone never really started.
      if (!failed && Date.now() - at < 1500) fail();
      else if (!failed) setMsg('I did not hear anything. Tap and try again.');
    };
    rec.current = r;
    setMsg(null); setAdded([]); setText('');
    try { r.start(); setListening(true); } catch { window.clearTimeout(dog); fail(); return false; }
    return true;
  };
  const undo = async () => { for (const e of added) await remove(CAL, e.id); setAdded([]); };
  const clear = () => { setAdded([]); setMsg(null); };
  return { text, setText, listening, added, msg, save, listen, undo, clear, canListen, micOff, retryMic, hasRecognition: !!SPEECH };
}

/** What was just added (green, tap to edit, Undo) or what went wrong. */
function SayResult({ say, onEdit }: { say: ReturnType<typeof useSay>; onEdit: (e: CalEvent) => void }) {
  if (say.msg) return <p className="small say-msg">{say.msg}</p>;
  if (!say.added.length) return null;
  return (
    <div className="say-added">
      {say.added.map((e) => (
        <button key={e.id} className="say-added-row" onClick={() => onEdit(e)}>
          <span className="check">✓</span>
          <span className="say-added-text"><strong>{e.title}</strong><span>{fmtDay(e.date, true)} · {fmtWhen(e)}</span></span>
          <span className="muted small">Edit</span>
        </button>
      ))}
      <div className="row" style={{ gap: 6 }}>
        <button className="btn ghost sm" onClick={() => void say.undo()}>Undo</button>
        <button className="btn ghost sm" onClick={say.clear}>OK</button>
      </div>
    </div>
  );
}

/** The text box: type, or speak with the keyboard's own 🎤 key, then Add (or the keyboard's Done). */
function TypeIt({ say, day, inputRef, onDone, focus, collapsible }: {
  say: ReturnType<typeof useSay>; day?: string; inputRef?: RefObject<HTMLInputElement | null>; onDone?: () => void; focus?: boolean; collapsible?: boolean;
}) {
  // When collapsible, the box stays out of sight (but focusable, so the microphone button can open
  // the keyboard on it within the tap) until it is used; it folds away again only when left empty.
  const own = useRef<HTMLInputElement>(null);
  const el = () => inputRef?.current ?? own.current;
  const [open, setOpen] = useState(false);
  const hidden = collapsible && !open && !say.text;
  // The keyboard's dictation can fill the box without telling the page, so what is saved is read
  // from the box itself, and Add is never greyed out.
  const submit = async () => {
    const box = el();
    const t = (box?.value ?? say.text).trim();
    if (!t) { box?.focus(); return; }
    if (await say.save(t)) {
      if (box) box.value = '';
      say.setText('');
      setOpen(false);
      onDone?.();
      box?.blur();
    }
  };
  return (
    <form className={`say-form ${hidden ? 'collapsed' : ''}`} onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <input ref={inputRef ?? own} className="input" value={say.text} onChange={(e) => say.setText(e.target.value)} enterKeyHint="done" autoFocus={focus}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => { const b = el(); if (b && document.activeElement !== b && !b.value.trim()) setOpen(false); }, 400)}
        aria-label={day ? 'Add to this day' : 'Add an event'} />
      {/* Pressing Add keeps the keyboard's focus on the box, so the button does not move away mid-tap. */}
      <button className="btn primary sm" type="submit" tabIndex={hidden ? -1 : 0} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>Add</button>
    </form>
  );
}

/**
 * The microphone panel under the month: tap, say it, done. What was heard shows
 * while you speak, then what was added (or what went wrong). Where the app's own
 * microphone does not work (the installed iPhone app), the button opens the
 * keyboard on a text box instead, for its 🎤 key.
 */
function SayDock({ onEdit }: { onEdit: (e: CalEvent) => void }) {
  const say = useSay();
  const input = useRef<HTMLInputElement>(null);
  const [typing, setTyping] = useState(false);
  const tap = () => {
    if (say.canListen) { setTyping(false); say.listen(); return; }
    // Within the tap, so the phone opens the keyboard.
    say.clear();
    input.current?.focus();
  };
  return (
    <div className="cal-dock">
      {say.listening && <p className="say-live">{say.text || 'Listening…'}</p>}
      {!say.listening && <SayResult say={say} onEdit={onEdit} />}
      {!say.listening && (!say.canListen || typing) && (
        <TypeIt say={say} inputRef={input} focus={typing && say.canListen} collapsible={!say.canListen} onDone={() => setTyping(false)} />
      )}
      <div className="say-dock-row">
        {say.canListen
          ? (
            <button type="button" className={`btn ghost dock-side ${typing ? 'on' : ''}`} aria-label="Type instead" onClick={() => { setTyping(!typing); say.clear(); }}>
              <KeyboardIcon />
            </button>
          )
          : <span className="dock-side" />}
        <button type="button" className={`mic-btn big ${say.listening ? 'on' : ''}`} onClick={tap}
          aria-label={say.listening ? 'Stop listening' : 'Add an event'}>
          <MicIcon size={30} />
        </button>
        {say.micOff && say.hasRecognition
          ? <button type="button" className="btn ghost dock-side" aria-label="Try the app's microphone again" title="Try the app's microphone again" onClick={say.retryMic}>↻</button>
          : <span className="dock-side" />}
      </div>
    </div>
  );
}

// ---------- editing ----------

export function EventSheet({ ev, onClose }: { ev: CalEvent; onClose: () => void }) {
  const [e, setE] = useState(ev);
  const [sure, setSure] = useState(false);
  const set = (p: Partial<CalEvent>) => setE((x) => ({ ...x, ...p }));
  const save = async () => {
    const fixed: CalEvent = {
      ...e, title: e.title.trim() || 'Event',
      end: e.start && e.end ? e.end : null,
      endDate: e.endDate && e.endDate > e.date ? e.endDate : null,
      updatedAt: new Date().toISOString(),
    };
    await put(CAL, fixed);
    onClose();
  };
  const del = async () => {
    if (!sure) { setSure(true); return; }
    await remove(CAL, e.id);
    onClose();
  };
  return (
    <Modal onClose={onClose} narrow>
      <div className="stack">
        <h2 style={{ margin: '0 36px 0 0' }}>Event</h2>
        <input className="input" value={e.title} onChange={(x) => set({ title: x.target.value })} aria-label="Title" />
        <div className="pair">
          <div className="field">
            <label className="label" htmlFor="ev-date">Day</label>
            <input id="ev-date" className="input" type="date" value={e.date} onChange={(x) => x.target.value && set({ date: x.target.value })} />
          </div>
          <div className="field">
            <label className="label" htmlFor="ev-to">Until (optional)</label>
            <input id="ev-to" className="input" type="date" value={e.endDate ?? ''} min={e.date} onChange={(x) => set({ endDate: x.target.value || null })} />
          </div>
        </div>
        <div className="seg">
          <button type="button" className={!e.start ? 'on' : ''} onClick={() => set({ start: null, end: null })}>All day</button>
          <button type="button" className={e.start ? 'on' : ''} onClick={() => set({ start: e.start ?? '09:00' })}>At a time</button>
        </div>
        {e.start && (
          <div className="pair">
            <div className="field">
              <label className="label" htmlFor="ev-start">Starts</label>
              <input id="ev-start" className="input" type="time" value={e.start} onChange={(x) => x.target.value && set({ start: x.target.value })} />
            </div>
            <div className="field">
              <label className="label" htmlFor="ev-end">Ends (optional)</label>
              <input id="ev-end" className="input" type="time" value={e.end ?? ''} onChange={(x) => set({ end: x.target.value || null })} />
            </div>
          </div>
        )}
        <div className="field">
          <label className="label" htmlFor="ev-note">Note</label>
          <textarea id="ev-note" className="input" rows={2} value={e.note ?? ''} onChange={(x) => set({ note: x.target.value || undefined })} />
        </div>
        {e.said && <p className="muted small" style={{ margin: 0 }}>You said: “{e.said}”</p>}
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className={`btn ${sure ? 'danger' : 'ghost'}`} onClick={() => void del()}>{sure ? 'Tap again to delete' : 'Delete'}</button>
          <button className="btn primary" onClick={() => void save()}>Save</button>
        </div>
      </div>
    </Modal>
  );
}

function EventRow({ e, onOpen, day }: { e: CalEvent; onOpen: (e: CalEvent) => void; day?: string }) {
  // On a later day of a multi-day event, say so instead of repeating its start time.
  const cont = day && day > e.date;
  return (
    <button className="ev-row" onClick={() => onOpen(e)}>
      <span className={`ev-time ${e.start && !cont ? '' : 'allday'}`}>{cont ? 'Ongoing' : e.start ? fmtTime(e.start) : 'All day'}</span>
      <span className="ev-text">
        <span className="ev-title">{e.title}</span>
        {(e.end || e.endDate || e.note) && (
          <span className="small muted">{[e.endDate && e.endDate > e.date ? `Until ${fmtDay(e.endDate)}` : e.end && e.start ? `Until ${fmtTime(e.end)}` : '', e.note].filter(Boolean).join(' · ')}</span>
        )}
      </span>
    </button>
  );
}

/** One day: its events, and a microphone that adds to this day when the sentence names none. */
function DaySheet({ day, events, onOpen, onClose }: { day: string; events: CalEvent[]; onOpen: (e: CalEvent) => void; onClose: () => void }) {
  const say = useSay(day);
  const [typing, setTyping] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = (typing || !say.canListen) && !say.listening;
  return (
    <Modal onClose={onClose} narrow>
      <div className="stack">
        <h2 style={{ margin: '0 36px 0 0' }}>{fmtDay(day, true)}</h2>
        {events.length
          ? <div>{events.map((e) => <EventRow key={e.id} e={e} onOpen={onOpen} day={day} />)}</div>
          : <p className="muted small" style={{ margin: 0 }}>Nothing on this day.</p>}
        {say.listening && <p className="say-live">{say.text || 'Listening…'}</p>}
        {!say.listening && <SayResult say={say} onEdit={onOpen} />}
        {box && <TypeIt say={say} day={day} inputRef={input} focus={typing && say.canListen} collapsible={!say.canListen} onDone={() => setTyping(false)} />}
        <div className="row" style={{ alignItems: 'center', gap: 12 }}>
          <button type="button" className={`mic-btn ${say.listening ? 'on' : ''}`} onClick={() => { if (say.canListen) say.listen(); else { say.clear(); input.current?.focus(); } }}
            aria-label={say.listening ? 'Stop listening' : 'Add to this day'}>
            <MicIcon />
          </button>
          {!typing && say.canListen && <button type="button" className="btn ghost sm" aria-label="Type instead" onClick={() => setTyping(true)}><KeyboardIcon /></button>}
        </div>
      </div>
    </Modal>
  );
}

// ---------- the months ----------

const monthKey = (y: number, m: number) => isoDay(new Date(y, m, 1)).slice(0, 7);
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => new Date(2026, 1, 1 + i).toLocaleDateString(undefined, { weekday: 'narrow' }));

/** One month, filling the space above the microphone panel. */
function Month({ month, events, today, onDay, onToday }: {
  month: string; events: CalEvent[]; today: string; onDay: (d: string) => void; onToday?: () => void;
}) {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(y, m - 1, 1 - first.getDay());
  const weeks = Math.ceil((first.getDay() + new Date(y, m, 0).getDate()) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => isoDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  const on = (d: string) => events.filter((e) => e.date <= d && lastDay(e) >= d).sort(byTime);
  const title = first.toLocaleDateString(undefined, { month: 'long', year: y === new Date().getFullYear() ? undefined : 'numeric' });
  return (
    <section className="month" data-month={month}>
      <div className="month-head">
        <h2 className={month === today.slice(0, 7) ? 'now' : ''}>{title}</h2>
        {onToday && <button className="btn ghost sm" onClick={onToday}>Today</button>}
      </div>
      <div className="cal-grid ev-grid" role="grid" aria-label={title} style={{ gridTemplateRows: `auto repeat(${weeks}, minmax(0, 1fr))` }}>
        {WEEKDAYS.map((w, i) => <span key={i} className="cal-wd">{w}</span>)}
        {days.map((d) => {
          if (!d.startsWith(month)) return <span key={d} className="cal-cell blank" aria-hidden="true" />;
          const list = on(d);
          const cls = ['cal-cell', d === today ? 'today' : '', d < today ? 'past' : ''].join(' ');
          return (
            <button key={d} className={cls} onClick={() => onDay(d)}
              aria-label={`${fmtDay(d, true)}${list.length ? `, ${list.length} event${list.length > 1 ? 's' : ''}` : ''}`}>
              <span className="n">{Number(d.slice(8))}</span>
              {list.slice(0, 3).map((e) => <span key={e.id} className={`ev-chip ${e.start ? '' : 'allday'}`}>{e.title}</span>)}
              {list.length > 3 && <span className="cal-more">+{list.length - 3}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** The month `n` months after `mk` (YYYY-MM). */
const addMonths = (mk: string, n: number) => { const [y, m] = mk.split('-').map(Number); return monthKey(y, m - 1 + n); };

/**
 * The Calendar: one month filling the screen, flipped to the next one with a
 * swipe up or a scroll down (back with a swipe down or a scroll up), and the
 * microphone panel below it. Tap a day to see it and add to it; tap an event to
 * change it.
 */
export function CalendarPage() {
  const events = useCollection<CalEvent>(CAL);
  const today = todayIso();
  const [day, setDay] = useState<string | null>(null);
  const [open, setOpen] = useState<CalEvent | null>(null);
  const [shown, setShown] = useState(today.slice(0, 7));
  const [dir, setDir] = useState<'next' | 'prev' | ''>('');
  const [drag, setDrag] = useState(0);
  const touch = useRef<{ y: number; x: number; t: number } | null>(null);
  const wheel = useRef({ sum: 0, until: 0 });
  const flip = (n: number) => { if (!n) return; setDir(n > 0 ? 'next' : 'prev'); setShown((s) => addMonths(s, n)); };
  const goToday = () => { const t = today.slice(0, 7); if (t !== shown) { setDir(t > shown ? 'next' : 'prev'); setShown(t); } };
  const onWheel = (e: RWheelEvent) => {
    const w = wheel.current;
    const now = Date.now();
    if (now < w.until) return; // one flip per scroll gesture
    w.sum += e.deltaY;
    if (Math.abs(w.sum) >= 40) { flip(w.sum > 0 ? 1 : -1); w.sum = 0; w.until = now + 450; }
  };
  const onTouchStart = (e: RTouchEvent) => { const p = e.touches[0]; touch.current = { y: p.clientY, x: p.clientX, t: Date.now() }; };
  const onTouchMove = (e: RTouchEvent) => {
    const s = touch.current;
    if (!s) return;
    const dy = e.touches[0].clientY - s.y;
    if (Math.abs(dy) > Math.abs(e.touches[0].clientX - s.x)) setDrag(dy * 0.35);
  };
  const onTouchEnd = (e: RTouchEvent) => {
    const s = touch.current;
    touch.current = null;
    setDrag(0);
    if (!s) return;
    const p = e.changedTouches[0];
    const dy = p.clientY - s.y;
    const fast = Math.abs(dy) > 25 && Date.now() - s.t < 300;
    if ((Math.abs(dy) > 60 || fast) && Math.abs(dy) > Math.abs(p.clientX - s.x)) flip(dy < 0 ? 1 : -1);
  };
  if (!events) return <main className="page"><div className="spinner" /></main>;
  return (
    <main className="cal-page">
      <div className="cal-months" onWheel={onWheel} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={() => { touch.current = null; setDrag(0); }}>
        <div key={shown} className={`month-slot ${dir}`} style={drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined}>
          <Month month={shown} events={events} today={today} onDay={setDay}
            onToday={shown !== today.slice(0, 7) ? goToday : undefined} />
        </div>
      </div>
      <SayDock onEdit={setOpen} />
      {day && !open && (
        <DaySheet day={day} events={events.filter((e) => e.date <= day && lastDay(e) >= day).sort(byTime)} onOpen={setOpen} onClose={() => setDay(null)} />
      )}
      {open && <EventSheet ev={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
