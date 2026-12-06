import { useEffect, useRef, useState } from 'react';
import { Modal } from '../components/CardModal';
import { put, remove, uid, useCollection } from '../hub/db';
import { byTime, CAL, fmtDay, fmtTime, fmtWhen, isoDay, lastDay, todayIso, upcoming, type CalEvent } from './data';

// ---------- saying an event ----------

type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort(): void;
  onresult: ((e: any) => void) | null; onend: (() => void) | null; onerror: ((e: any) => void) | null };
const Recognition: (new () => Rec) | undefined = typeof window === 'undefined' ? undefined
  : (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
const MIC_OFF = 'stm.cal.micOff';

function MicIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The box at the top of the Calendar: say (or type) what is coming up and it is
 * saved at once, with Undo and a tap to fix anything. The microphone uses the
 * browser's speech recognition where there is one; otherwise the keyboard's own
 * dictation key fills the box.
 */
export function SayIt({ day, onEdit }: { day?: string | null; onEdit: (e: CalEvent) => void }) {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [added, setAdded] = useState<CalEvent[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [micOff, setMicOff] = useState(() => { try { return !!localStorage.getItem(MIC_OFF); } catch { return false; } });
  const rec = useRef<Rec | null>(null);
  const heard = useRef('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => rec.current?.abort(), []);

  const save = async (said: string) => {
    const t = said.trim();
    if (!t) return;
    const { parseSpoken } = await import('./parse');
    const drafts = parseSpoken(t, new Date(), day ?? undefined);
    if (!drafts.length) {
      setMsg(day ? 'Nothing to add in that.' : 'I could not find a day in that. Say a day too, like "tomorrow", "Friday" or "December 12".');
      setText(t);
      setAdded([]);
      return;
    }
    const now = new Date().toISOString();
    const evs: CalEvent[] = drafts.map((d) => ({ id: uid(), ...d, said: t, createdAt: now, updatedAt: now }));
    for (const e of evs) await put(CAL, e);
    setAdded(evs); setMsg(null); setText('');
  };

  const listen = () => {
    if (listening) { rec.current?.stop(); return; }
    if (!Recognition || micOff) { input.current?.focus(); return; }
    const r = new Recognition();
    r.lang = 'en-CA'; r.interimResults = true; r.continuous = false;
    heard.current = '';
    r.onresult = (e: any) => {
      heard.current = Array.from(e.results as ArrayLike<any>).map((x: any) => x[0]?.transcript ?? '').join(' ');
      setText(heard.current);
    };
    r.onerror = (e: any) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') {
        try { localStorage.setItem(MIC_OFF, '1'); } catch { /* ignore */ }
        setMicOff(true);
        setMsg('The microphone is not available here. Tap the box and use the microphone key on your keyboard instead.');
      } else if (e.error !== 'no-speech' && e.error !== 'aborted') setMsg('I did not catch that. Try again.');
    };
    r.onend = () => { setListening(false); rec.current = null; if (heard.current.trim()) void save(heard.current); };
    rec.current = r;
    setMsg(null); setAdded([]); setText('');
    try { r.start(); setListening(true); } catch { setListening(false); }
  };

  const undo = async () => { for (const e of added) await remove(CAL, e.id); setAdded([]); };
  const useMic = !!Recognition && !micOff;

  return (
    <section className="panel say-panel">
      <form className="say-form" onSubmit={(e) => { e.preventDefault(); void save(text); }}>
        <button type="button" className={`mic-btn ${listening ? 'on' : ''}`} onClick={listen}
          aria-label={listening ? 'Stop listening' : useMic ? 'Say an event' : 'Type or dictate an event'}>
          <MicIcon />
        </button>
        <input ref={input} className="input" value={text} onChange={(e) => setText(e.target.value)} enterKeyHint="done"
          placeholder={listening ? 'Listening…' : day ? `On ${fmtDay(day)}: dentist at 3` : 'Haircut next Thursday at 10 am'} />
        {text.trim() && !listening && <button className="btn primary sm" type="submit">Add</button>}
      </form>
      {!text && !added.length && !msg && (
        <p className="muted small say-hint">
          {useMic ? 'Tap the microphone and say what is coming up and when. It is saved right away.' : 'Say it with your keyboard’s microphone key, or type it. It is saved right away.'}
          {day ? ` Without a day, it goes on ${fmtDay(day)}.` : ''}
        </p>
      )}
      {msg && <p className="small say-msg">{msg}</p>}
      {added.length > 0 && (
        <div className="say-added">
          {added.map((e) => (
            <button key={e.id} className="say-added-row" onClick={() => onEdit(e)}>
              <span className="check">✓</span>
              <span className="say-added-text"><strong>{e.title}</strong><span>{fmtDay(e.date, true)} · {fmtWhen(e)}</span></span>
              <span className="muted small">Edit</span>
            </button>
          ))}
          <button className="btn ghost sm" onClick={() => void undo()}>Undo</button>
        </div>
      )}
    </section>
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

// ---------- lists ----------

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

/** Upcoming: what is coming, day by day, with the box to add more at the top. */
export function CalendarUpcoming() {
  const events = useCollection<CalEvent>(CAL);
  const [open, setOpen] = useState<CalEvent | null>(null);
  const [past, setPast] = useState(false);
  if (!events) return <main className="page"><div className="spinner" /></main>;
  const today = todayIso();
  const next = upcoming(events, today);
  const groups = new Map<string, CalEvent[]>();
  // An event that started before today and is still going is listed under today.
  for (const e of next) { const k = e.date < today ? today : e.date; groups.set(k, [...(groups.get(k) ?? []), e]); }
  const done = events.filter((e) => lastDay(e) < today).sort((a, b) => byTime(b, a));
  return (
    <main className="page cal-page" style={{ maxWidth: 760 }}>
      <SayIt onEdit={setOpen} />
      {next.length === 0 && (
        <div className="empty"><p>Nothing coming up.</p><p className="muted small">Say something like “dentist Friday at 3” or “ski trip from January 9 to 11”.</p></div>
      )}
      {[...groups].map(([d, list]) => (
        <section key={d} className="agenda-day">
          <h2 className={d === today ? 'today' : ''}>{fmtDay(d, true)}</h2>
          {list.map((e) => <EventRow key={e.id} e={e} onOpen={setOpen} day={d} />)}
        </section>
      ))}
      {done.length > 0 && (
        <section className="agenda-day past">
          <button className="btn ghost sm" onClick={() => setPast(!past)}>{past ? 'Hide past events' : `Past events (${done.length})`}</button>
          {past && done.slice(0, 100).map((e) => (
            <div key={e.id} className="past-row">
              <span className="muted small past-day">{fmtDay(e.date)}</span>
              <EventRow e={e} onOpen={setOpen} />
            </div>
          ))}
        </section>
      )}
      {open && <EventSheet ev={open} onClose={() => setOpen(null)} />}
    </main>
  );
}

/** Month: a grid with a mark for each event; tap a day to see it and add to it. */
export function CalendarMonth() {
  const events = useCollection<CalEvent>(CAL);
  const today = todayIso();
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState<CalEvent | null>(null);
  if (!events) return <main className="page"><div className="spinner" /></main>;

  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(y, m - 1, 1 - first.getDay());
  const weeks = Math.ceil((first.getDay() + new Date(y, m, 0).getDate()) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => isoDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  const on = (d: string) => events.filter((e) => e.date <= d && lastDay(e) >= d).sort(byTime);
  const shift = (n: number) => { setMonth(isoDay(new Date(y, m - 1 + n, 1)).slice(0, 7)); setPicked(null); };
  const title = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2026, 1, 1 + i).toLocaleDateString(undefined, { weekday: 'narrow' }));
  const inMonth = events.filter((e) => e.date.slice(0, 7) <= month && lastDay(e).slice(0, 7) >= month).sort(byTime);

  return (
    <main className="page cal-page" style={{ maxWidth: 760 }}>
      <div className="cal-head">
        <button className="btn sm cal-nav" aria-label="Previous month" onClick={() => shift(-1)}>‹</button>
        <h1>{title}</h1>
        <button className="btn sm cal-nav" aria-label="Next month" onClick={() => shift(1)}>›</button>
      </div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8, minHeight: 32 }}>
        {month !== today.slice(0, 7)
          ? <button className="btn ghost sm" onClick={() => { setMonth(today.slice(0, 7)); setPicked(null); }}>Today</button>
          : <span />}
      </div>
      <div className="cal-grid ev-grid" role="grid" aria-label={title}>
        {weekdays.map((w, i) => <span key={i} className="cal-wd">{w}</span>)}
        {days.map((d) => {
          const list = on(d);
          const cls = ['cal-cell', d.startsWith(month) ? '' : 'other', d === today ? 'today' : '', d === picked ? 'picked' : ''].join(' ');
          return (
            <button key={d} className={cls} onClick={() => setPicked(picked === d ? null : d)}
              aria-label={`${fmtDay(d, true)}${list.length ? `, ${list.length} event${list.length > 1 ? 's' : ''}` : ''}`}>
              <span className="n">{Number(d.slice(8))}</span>
              {list.slice(0, 2).map((e) => <span key={e.id} className="ev-chip">{e.title}</span>)}
              {list.length > 2 && <span className="cal-more">+{list.length - 2}</span>}
            </button>
          );
        })}
      </div>

      {picked && <div style={{ marginTop: 14 }}><SayIt day={picked} onEdit={setOpen} /></div>}

      <section className="agenda-day" style={{ marginTop: 14 }}>
        <h2>{picked ? fmtDay(picked, true) : `In ${first.toLocaleDateString(undefined, { month: 'long' })}`}</h2>
        {(picked ? on(picked) : inMonth).map((e) => (
          <div key={e.id} className="past-row">
            {!picked && <span className="muted small past-day">{fmtDay(e.date)}</span>}
            <EventRow e={e} onOpen={setOpen} day={picked ?? undefined} />
          </div>
        ))}
        {!(picked ? on(picked) : inMonth).length && (
          <p className="muted small" style={{ margin: '6px 0' }}>{picked ? 'Nothing on this day. Say something to add it here.' : 'Nothing this month. Tap a day to add to it.'}</p>
        )}
      </section>
      {open && <EventSheet ev={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
