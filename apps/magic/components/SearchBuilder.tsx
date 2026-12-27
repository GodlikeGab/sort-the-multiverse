import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Switch } from '../../../shared/bits';
import { FORMATS, formatName } from '../api';
import { toCad, toUsd } from '../money';
import { bare, isNot, type AnyAll, type Builder, type ColorMode, type LegalityCrit, type NumCrit, type Op } from '../query';
import { facts, fits, type Facts } from '../search';
import { DOES, KINDS, LANDS, LANGS, PRINTS, type Trait } from '../traits';
import { ColorPicker, COLORS, ManaCost, symbolUrl } from './Mana';

const CARD_TYPES = ['Creature', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Planeswalker', 'Land', 'Battle', 'Kindred'];
const SUPERTYPES = ['Legendary', 'Basic', 'Snow', 'World'];
const RARITIES = ['common', 'uncommon', 'rare', 'mythic'];
const GAMES = [['paper', 'Paper'], ['arena', 'Arena'], ['mtgo', 'MTGO']];
const OPS: { v: Op; label: string }[] = [
  { v: '=', label: '=' }, { v: '<', label: '<' }, { v: '>', label: '>' },
  { v: '<=', label: '≤' }, { v: '>=', label: '≥' }, { v: '!=', label: '≠' }, { v: 'range', label: 'range' },
];
const COLOR_MODES: { v: ColorMode; label: string }[] = [
  { v: 'exact', label: 'Exactly' }, { v: 'including', label: 'Including' }, { v: 'atmost', label: 'At most' },
];

function Seg<T extends string>({ value, options, onChange }: {
  value: T; options: { v: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.v} type="button" className={value === o.v ? 'on' : ''} aria-pressed={value === o.v} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}
const ANY_ALL: { v: AnyAll; label: string }[] = [{ v: 'any', label: 'Any of' }, { v: 'all', label: 'All of' }];
const wanted = (v: string[]) => v.filter((x) => !isNot(x)).length;

/** A tap asks for it, a second one leaves it out, a third forgets it. */
const turned = (value: string[], v: string) => (value.includes(v) ? value.map((x) => (x === v ? `-${v}` : x)) : value.includes(`-${v}`) ? value.filter((x) => x !== `-${v}`) : [...value, v]);
function ThreeWay({ v, name, value, onChange, icon }: { v: string; name: string; value: string[]; onChange: (v: string[]) => void; icon?: string | null }) {
  const on = value.includes(v), not = value.includes(`-${v}`);
  return <button type="button" className={`chip ${on ? 'on' : not ? 'not' : ''}`} aria-pressed={on} aria-label={not ? `${name}, left out` : name} onClick={() => onChange(turned(value, v))}>{icon && <img className="set-icon" src={icon} alt="" />}{name}</button>;
}
const Traits = ({ all, value, onChange }: { all: Trait[]; value: string[]; onChange: (v: string[]) => void }) => <div className="chips">{all.map((t) => <ThreeWay key={t.term} v={t.term} name={t.name} value={value} onChange={onChange} />)}</div>;

function Chips({ options, value, onChange, cls = '' }: {
  cls?: string; options: (string | string[])[]; value: string[]; onChange: (v: string[]) => void;
}) {
  return (
    <div className={`chips ${cls}`}>
      {options.map((o) => {
        const [v, label] = Array.isArray(o) ? o : [o, o];
        const on = value.includes(v);
        return (
          <button key={v} type="button" className={`chip ${on ? 'on' : ''}`} aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== v) : [...value, v])}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

function Field({ label, children, wide, hint }: { label: string; children: ReactNode; wide?: boolean; hint?: string }) {
  return (
    <div className={`field ${wide ? 'wide' : ''}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

function Text({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder?: string; label: string }) {
  return (
    <input className="input" value={value} placeholder={placeholder} aria-label={label} autoCapitalize="none" autoCorrect="off"
      spellCheck={false} onChange={(e) => onChange(e.target.value)} />
  );
}

/** A price typed in Canadian dollars; what is searched for is the same sum in the dollars Scryfall knows. */
function Cad({ value, onChange }: { value: NumCrit; onChange: (v: NumCrit) => void }) {
  const say = (usd: string) => (usd.trim() && Number(usd) >= 0 ? String(Math.round(toCad(Number(usd)) * 100) / 100) : usd);
  const [typed, setTyped] = useState<NumCrit>(() => ({ op: value.op, a: say(value.a), b: say(value.b) }));
  const usd = (cad: string) => { const n = Number(cad.replace(',', '.')); return cad.trim() && n >= 0 ? toUsd(n).toFixed(2) : ''; };
  const shown = value.a || value.b ? typed : { ...typed, a: typed.a && !usd(typed.a) ? typed.a : '', b: typed.b && !usd(typed.b) ? typed.b : '' }; // cleared from outside
  return <Num value={{ ...shown, op: value.op }} prefix="$" onChange={(v) => { setTyped(v); onChange({ op: v.op, a: usd(v.a), b: usd(v.b) }); }} />;
}

function Num({ value, onChange, text, prefix }: {
  value: NumCrit; onChange: (v: NumCrit) => void; text?: boolean; prefix?: string;
}) {
  const input = (k: 'a' | 'b', ph: string) => (
    <input className="input" value={value[k]} placeholder={ph} inputMode={text ? 'text' : 'decimal'}
      onChange={(e) => onChange({ ...value, [k]: e.target.value })} />
  );
  return (
    <div className="num">
      <select className="input op" value={value.op} aria-label="Comparison"
        onChange={(e) => onChange({ ...value, op: e.target.value as Op })}>
        {OPS.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
      {prefix && <span className="muted">{prefix}</span>}
      {input('a', value.op === 'range' ? 'min' : 'any')}
      {value.op === 'range' && <>
        <span className="muted">–</span>
        {input('b', 'max')}
      </>}
    </div>
  );
}

const TOP = 7;
/** The first and the last mana value asked for, where the row of figures can show them. */
function span(c: NumCrit): [number, number] | null | 'none' {
  const a = c.a.trim(), b = c.b.trim(), n = Number(a), m = Number(b), whole = (x: number) => Number.isInteger(x) && x >= 0;
  if (!a && !b) return 'none';
  const s: [number, number] | null = c.op === 'range' ? [a ? n : 0, b ? m : Infinity] : c.op === '=' ? [n, n] : c.op === '<' ? [0, n - 1] : c.op === '<=' ? [0, n] : c.op === '>' ? [n + 1, Infinity] : c.op === '>=' ? [n, Infinity] : null;
  return s && whole(s[0]) && (s[1] === Infinity ? s[0] <= TOP : whole(s[1]) && s[1] < TOP && s[0] <= s[1]) ? s : null;
}
/** Mana values in a row: one tap for one of them, a second one for all from here to there, a third begins again. */
function Steps({ value, onChange }: { value: NumCrit; onChange: (v: NumCrit) => void }) {
  const s = span(value);
  if (!s) return <Num value={value} onChange={onChange} />;
  const [a, b] = s === 'none' ? [-1, -2] : s;
  const set = (x: number, y: number) => onChange({ op: 'range', a: String(x), b: y >= TOP ? '' : String(y) });
  const tap = (n: number) => (s === 'none' || (a !== Math.min(b, TOP)) ? set(n, n) : n === a ? onChange({ op: '=', a: '', b: '' }) : set(Math.min(a, n), Math.max(a, n)));
  return (
    <div className="steps" role="group" aria-label="Mana value">
      {Array.from({ length: TOP + 1 }, (_, n) => { const on = n >= a && n <= b; return <button key={n} type="button" className={on ? 'on' : ''} aria-pressed={on} aria-label={n === TOP ? `${n} or more` : String(n)} onClick={() => tap(n)}>{n}{n === TOP && '+'}</button>; })}
    </div>
  );
}

/** A mana cost put together from its symbols. What was typed the old way ("2WW") is read as well. */
function Cost({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const has = (value.match(/\{[^}]+\}|\d+|[WUBRGCXS]/gi) ?? []).map((x) => x.replace(/[{}]/g, '').toUpperCase());
  const put = (xs: string[]) => { const n = xs.filter((x) => /^\d+$/.test(x)).reduce((k, x) => k + Number(x), 0); onChange([...xs.filter((x) => x === 'X'), ...(n ? [String(n)] : []), ...xs.filter((x) => x !== 'X' && !/^\d+$/.test(x))].map((x) => `{${x}}`).join('')); };
  return (
    <div className="cost">
      <p className={has.length ? '' : 'faint'}>{has.length ? <ManaCost cost={has.map((x) => `{${x}}`).join('')} /> : 'Any cost'}{has.length > 0 && <button type="button" className="round" aria-label="Take the last symbol off" onClick={() => put(has.slice(0, -1))}><i className="ink" data-ico="cross" aria-hidden /></button>}</p>
      <div className="color-row">{[...COLORS.slice(0, 5), '1', 'X'].map((c) => <button key={c} type="button" className="pip on plain" aria-label={`Add ${c}`} onClick={() => put([...has, c])}><img src={symbolUrl(c)} alt={c} /></button>)}</div>
    </div>
  );
}

let known: Facts | null = null;
/** The names there are to choose from, asked for once somebody wants them. */
export function useFacts(on: boolean): Facts | null {
  const [f, setF] = useState(known);
  useEffect(() => {
    if (!on || f) return;
    let alive = true;
    facts().then((x) => { known = x; if (alive) setF(x); }).catch(() => {});
    return () => { alive = false; };
  }, [on, f]);
  return f;
}

interface Option { v: string; name: string; note?: string; icon?: string | null }
/** One or several names out of many: a few letters show the closest ones, and what is chosen stands above. Without a connection what is typed counts as it is, after Enter. */
function Pick({ label, placeholder, value, onChange, options, one, nameOf = (v) => v }: { label: string; placeholder: string; value: string[]; onChange: (v: string[]) => void; options: (f: Facts) => Option[]; one?: boolean; nameOf?: (v: string) => string }) {
  const [q, setQ] = useState('');
  const [asked, setAsked] = useState(false);
  const f = useFacts(asked || value.length > 0);
  const all = useMemo(() => (f ? options(f) : []), [f]); // eslint-disable-line react-hooks/exhaustive-deps
  const names = useMemo(() => new Map(all.map((o) => [o.v.toLowerCase(), o])), [all]);
  const w = q.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const near = w ? all.map((o) => [Math.min(fits(w, o.name), o.v.toLowerCase() === w ? 0 : 9), o] as const).filter(([d, o]) => d < 9 && !value.some((v) => bare(v).toLowerCase() === o.v.toLowerCase())).sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).slice(0, 8).map((x) => x[1]) : [];
  const take = (v: string) => { onChange(one ? [v] : [...value, v]); setQ(''); };
  const called = (v: string) => names.get(v.toLowerCase())?.name ?? nameOf(v);
  return (
    <>
      {value.length > 0 && <div className="chips">{value.map((v) => { const b = bare(v), o = names.get(b.toLowerCase()); return one
        ? <button key={v} type="button" className="chip on" aria-label={`Forget ${called(b)}`} onClick={() => onChange([])}>{called(b)}</button>
        : <ThreeWay key={b} v={b} name={called(b)} icon={o?.icon} value={value} onChange={onChange} />; })}</div>}
      {!(one && value.length) && <input className="input" value={q} placeholder={placeholder} aria-label={label} autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="done" data-pick
        onFocus={(e) => { setAsked(true); const el = e.currentTarget; window.setTimeout(() => el.scrollIntoView({ block: 'start' }), 320); }} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && q.trim()) { e.preventDefault(); take(near[0]?.v ?? q.trim()); } }}
        onBlur={() => { if (q.trim() && !f) take(q.trim()); }} />}
      {near.length > 0 && <div className="chips near">{near.map((o) => <button key={o.v} type="button" className="chip" onMouseDown={(e) => e.preventDefault()} onClick={() => take(o.v)}>{o.icon && <img className="set-icon" src={o.icon} alt="" />}{o.name}{o.note && <small>{o.note}</small>}</button>)}</div>}
      {w && f && !near.length && <span className="hint">None by that name</span>}
    </>
  );
}

function Section({ title, children, open, count }: { title: string; children: ReactNode; open?: boolean; count: number }) {
  return (
    <details className="section" open={open || count > 0 || undefined}>
      <summary>
        <span>{title}</span>
        {count > 0 && <span className="count on">{count}</span>}
      </summary>
      <div className="filters">{children}</div>
    </details>
  );
}

const n = (...xs: unknown[]) =>
  xs.filter((x) =>
    Array.isArray(x) ? x.length : typeof x === 'object' && x ? (x as NumCrit).a || (x as NumCrit).b : x,
  ).length;
const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

/** Everything a card can be asked for. `wide`: a search of all of Magic, where the first parts stand open and a language can be chosen. */
export function SearchBuilder({ value: b, onChange, wide }: { value: Builder; onChange: (b: Builder) => void; wide?: boolean }) {
  const set = <K extends keyof Builder>(k: K, v: Builder[K]) => onChange({ ...b, [k]: v });
  const setLegal = (i: number, patch: Partial<LegalityCrit>) =>
    set('legalities', b.legalities.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const traits = b.traits ?? [], of = (all: Trait[]) => traits.filter((t) => all.some((x) => x.term === bare(t)));
  const setTraits = (v: string[]) => set('traits', v);
  const mode = (all: Trait[]) => wanted(of(all)) > 1 && <Seg value={b.traitMode ?? 'all'} options={ANY_ALL} onChange={(v) => set('traitMode', v)} />;

  return (
    <div className="builder">
      {wide && <p className="small muted mid-line">A second tap leaves it out</p>}
      <Section title="Colors" open={wide} count={n(b.colors, b.identity)}>
        <Field label="Colors">
          <ColorPicker value={b.colors} onChange={(v) => set('colors', v)} />
          <Seg value={b.colorMode} options={COLOR_MODES} onChange={(v) => set('colorMode', v)} />
        </Field>
        <Field label="Color identity">
          <ColorPicker value={b.identity} onChange={(v) => set('identity', v)} />
          <Seg value={b.identityMode} options={COLOR_MODES} onChange={(v) => set('identityMode', v)} />
        </Field>
      </Section>

      <Section title="Type" open={wide} count={n(b.cardTypes, b.supertypes, b.subtypes)}>
        <Field label="Card types" wide>
          <div className="chips">{CARD_TYPES.map((t) => <ThreeWay key={t} v={t} name={t} value={b.cardTypes} onChange={(v) => set('cardTypes', v)} />)}</div>
          {wanted(b.cardTypes) > 1 && <Seg value={b.cardTypeMode} options={ANY_ALL} onChange={(v) => set('cardTypeMode', v)} />}
        </Field>
        <Field label="Supertypes" wide>
          <div className="chips">{SUPERTYPES.map((t) => <ThreeWay key={t} v={t} name={t} value={b.supertypes} onChange={(v) => set('supertypes', v)} />)}</div>
        </Field>
        <Field label="Subtypes" wide>
          <Pick label="Subtypes" placeholder="Elf, Equipment, Saga…" value={list(b.subtypes)} onChange={(v) => set('subtypes', v.join(', '))} options={(f) => f.types.map((v) => ({ v, name: v }))} />
          {wanted(list(b.subtypes)) > 1 && <Seg value={b.subtypeMode} options={ANY_ALL} onChange={(v) => set('subtypeMode', v)} />}
        </Field>
      </Section>

      <Section title="Mana" open={wide} count={n(b.mv, b.manaCost, b.produces)}>
        <Field label="Mana value"><Steps value={b.mv} onChange={(v) => set('mv', v)} /></Field>
        <Field label="Mana cost">
          <Cost value={b.manaCost} onChange={(v) => set('manaCost', v)} />
          {b.manaCost.trim() && <Seg value={b.costExact ? 'exact' : 'has'} options={[{ v: 'has', label: 'Has these' }, { v: 'exact', label: 'Exactly' }]} onChange={(v) => set('costExact', v === 'exact')} />}
        </Field>
        <Field label="Makes mana">
          <ColorPicker value={b.produces} onChange={(v) => set('produces', v)} />
        </Field>
      </Section>

      <Section title="What it does" count={n(of(DOES), b.keywords)}>
        <Field label="Abilities" wide>
          <Pick label="Abilities" placeholder="Flying, cascade, landfall…" value={list(b.keywords)} onChange={(v) => set('keywords', v.join(', '))} options={(f) => f.words.map((v) => ({ v, name: v }))} />
        </Field>
        <Field label="In a deck" wide hint="As players marked it on Scryfall">
          <Traits all={DOES} value={traits} onChange={setTraits} />
          {mode(DOES)}
        </Field>
      </Section>

      <Section title="Words" count={n(b.name, b.oracle, b.flavor, b.lore)}>
        <Field label="Name"><Text label="Name" value={b.name} onChange={(v) => set('name', v)} placeholder="dragon" /></Field>
        <Field label="Rules text" wide hint={b.oracle.trim() ? undefined : '~ stands for the card’s own name'}>
          <Text label="Rules text" value={b.oracle} onChange={(v) => set('oracle', v)} placeholder="draw a card" />
          {/\S\s+\S/.test(b.oracle.trim()) && <Seg value={b.loose ? 'loose' : 'as'} options={[{ v: 'as', label: 'As written' }, { v: 'loose', label: 'In any order' }]} onChange={(v) => set('loose', v === 'loose')} />}
        </Field>
        <Field label="Flavor text" wide>
          <Text label="Flavor text" value={b.flavor} onChange={(v) => set('flavor', v)} placeholder="Jaya Ballard" />
        </Field>
        <Field label="A person or a place" wide>
          <Text label="A person or a place" value={b.lore ?? ''} onChange={(v) => set('lore', v)} placeholder="Ravnica" />
        </Field>
      </Section>

      <Section title="Stats" count={n(b.power, b.toughness, b.loyalty)}>
        <Field label="Power"><Num value={b.power} onChange={(v) => set('power', v)} text /></Field>
        <Field label="Toughness"><Num value={b.toughness} onChange={(v) => set('toughness', v)} text /></Field>
        <Field label="Loyalty"><Num value={b.loyalty} onChange={(v) => set('loyalty', v)} text /></Field>
      </Section>

      <Section title="Set and printing" count={n(b.rarities, b.sets, b.year, b.artist, of(PRINTS), b.lang)}>
        <Field label="Rarity" wide>
          <Chips cls="rar" options={RARITIES} value={b.rarities} onChange={(v) => set('rarities', v)} />
        </Field>
        <Field label="Set or block" wide>
          <Pick label="Set or block" placeholder="A name or its code" value={b.sets.split(/[\s,]+/).filter(Boolean)} onChange={(v) => set('sets', v.join(', '))} nameOf={(v) => v.toUpperCase()}
            options={(f) => [...f.sets.filter((s) => s.type !== 'token').map((s) => ({ v: s.code, name: s.name, note: s.date.slice(0, 4), icon: s.icon })), ...[...new Map(f.sets.filter((s) => s.block && s.blockCode).map((s) => [s.blockCode!, s.block!]))].map(([c, name]) => ({ v: `b:${c}`, name: `${name} block` }))]} />
        </Field>
        <Field label="Release year"><Num value={b.year} onChange={(v) => set('year', v)} /></Field>
        <Field label="Artist" wide>
          <Pick one label="Artist" placeholder="Rebecca Guay" value={b.artist.trim() ? [b.artist] : []} onChange={(v) => set('artist', v[0] ?? '')} options={(f) => f.artists.map((v) => ({ v, name: v }))} />
        </Field>
        <Field label="This printing" wide>
          <Traits all={PRINTS} value={traits} onChange={setTraits} />
          {mode(PRINTS)}
        </Field>
        {wide && <Field label="Language">
          <select className="input" value={b.lang ?? ''} aria-label="Language" onChange={(e) => set('lang', e.target.value)}>
            <option value="">Any</option>
            {LANGS.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
          </select>
        </Field>}
      </Section>

      <Section title="Kind of card" count={n(b.isCommander, of(KINDS))}>
        <Switch on={b.isCommander} onChange={(v) => set('isCommander', v)}>Can be a commander</Switch>
        <Field label="It is" wide>
          <Traits all={KINDS} value={traits} onChange={setTraits} />
          {mode(KINDS)}
        </Field>
      </Section>

      <Section title="Kind of land" count={n(of(LANDS))}>
        <Traits all={LANDS} value={traits} onChange={setTraits} />
      </Section>

      <Section title="Where it is legal" count={b.legalities.filter((l) => l.format).length + n(b.games)}>
        <div className="field wide">
          {b.legalities.map((l, i) => (
            <div className="num" key={i}>
              <select className="input" value={l.status} aria-label="Status"
                onChange={(e) => setLegal(i, { status: e.target.value as LegalityCrit['status'] })}>
                <option value="legal">Legal in</option>
                <option value="banned">Banned in</option>
                <option value="restricted">Restricted in</option>
              </select>
              <select className="input" value={l.format} aria-label="Format"
                onChange={(e) => setLegal(i, { format: e.target.value })}>
                <option value="">Choose format…</option>
                {FORMATS.map((f) => <option key={f} value={f}>{formatName(f)}</option>)}
              </select>
              <button type="button" className="round" aria-label="Remove this rule"
                onClick={() => set('legalities', b.legalities.filter((_, j) => j !== i))}><i className="ink" data-ico="cross" aria-hidden /></button>
            </div>
          ))}
          <button type="button" className="add-tile" onClick={() => set('legalities', [...b.legalities, { status: 'legal', format: '' }])}>Add a format</button>
        </div>
        <Field label="Printed for">
          <Chips options={GAMES} value={b.games} onChange={(v) => set('games', v)} />
        </Field>
      </Section>

      <Section title="Price" count={n(b.usd, b.eur)}>
        <Field label="Canadian dollars"><Cad value={b.usd} onChange={(v) => set('usd', v)} /></Field>
        {n(b.eur) > 0 && <Field label="Euros"><Num value={b.eur} onChange={(v) => set('eur', v)} prefix="€" /></Field>}
        <span className="hint wide">Scryfall’s US prices at today’s rate</span>
      </Section>

      <Section title="In Scryfall’s own words" count={n(b.raw)}>
        <Field label="Added to the criteria above" wide hint="Anything Scryfall understands">
          <textarea className="input mono" rows={2} value={b.raw} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label="In Scryfall’s own words"
            placeholder="otag:removal -is:reserved" onChange={(e) => set('raw', e.target.value)} />
        </Field>
      </Section>
    </div>
  );
}
