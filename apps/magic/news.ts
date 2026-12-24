/**
 * Magic news: Commander ban-list changes, ban and unban headlines, and upcoming sets.
 *
 * - Ban list: Scryfall's `banned:commander` search, compared with the list seen last
 *   time; differences are kept as dated changes. Scryfall updates legalities shortly
 *   after an announcement, so a change shows up on the next check.
 * - Headlines: Bing News (through the relay, which allows browser access), kept only
 *   when about Commander bans or unbans; price stories are left out.
 * - Sets: Scryfall's set list, paper sets only.
 * Everything is stored under `cache:magic` (never backed up; a fresh app holds no data).
 */
import { parseRss } from '../../shared/relay';
import { get, put, relayText } from '../../shared/db';
import { getJson, isRealCard, searchAll } from './scryfall';

const COL = 'cache:magic';
const DAY = 86400_000;
/** Today on this phone's calendar (the UTC day is tomorrow in the evening). */
export const localToday = () => new Date().toLocaleDateString('en-CA');

async function cached<T>(id: string, ttl: number, load: () => Promise<T>, force = false): Promise<T> {
  const c = await get<{ at: string; data: T }>(COL, id);
  if (c && !force && Date.now() - new Date(c.at).getTime() < ttl) return c.data;
  try {
    const data = await load();
    await put(COL, { id, at: new Date().toISOString(), data });
    return data;
  } catch (err) {
    if (c) return c.data;
    throw err;
  }
}

/* ---------- sets ---------- */

export interface MtgSet {
  code: string; name: string; date: string; type: string; icon: string | null;
  /** Cards revealed so far (for an upcoming set) or in the set. */
  cards: number;
  /** Related sets released alongside (the Commander decks of an expansion). */
  extras: string[];
  url: string;
}

/** Set types worth listing; tokens, promos, art series and the like are left out. */
const MAIN = new Set(['expansion', 'core', 'masters', 'draft_innovation', 'funny', 'commander', 'starter', 'box', 'duel_deck', 'from_the_vault', 'spellbook', 'premium_deck', 'arsenal']);
const HEADLINE = new Set(['expansion', 'core', 'masters', 'draft_innovation', 'funny']);

export const TYPE_LABEL: Record<string, string> = {
  expansion: 'Expansion', core: 'Core set', masters: 'Masters', draft_innovation: 'Special set', funny: 'Un-set',
  commander: 'Commander decks', starter: 'Starter', box: 'Box set', duel_deck: 'Duel decks', spellbook: 'Spellbook',
  premium_deck: 'Premium deck', arsenal: 'Arsenal', from_the_vault: 'From the Vault',
};

/** Paper sets from 45 days ago onward, soonest first; companion sets folded into their parent. */
export function sets(force = false): Promise<MtgSet[]> {
  return cached('sets', 12 * 3600_000, async () => {
    const d = await getJson('https://api.scryfall.com/sets');
    const from = new Date(Date.now() - 45 * DAY).toISOString().slice(0, 10);
    const all = (d.data ?? []).filter((s: any) => !s.digital && MAIN.has(s.set_type) && s.released_at && s.released_at >= from);
    const byCode = new Map<string, any>(all.map((s: any) => [s.code, s]));
    const out: MtgSet[] = [];
    for (const s of all) {
      const parent = s.parent_set_code && byCode.get(s.parent_set_code);
      if (parent && parent.released_at === s.released_at) continue; // shown on the parent's line
      out.push({
        code: s.code, name: s.name, date: s.released_at, type: s.set_type, icon: s.icon_svg_uri ?? null,
        cards: s.card_count ?? 0, url: s.scryfall_uri ?? `https://scryfall.com/sets/${s.code}`,
        extras: all.filter((x: any) => x.parent_set_code === s.code && x.released_at === s.released_at).map((x: any) => x.name),
      });
    }
    return out.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
  }, force);
}

/** The next headline set (an expansion, core, masters or special set) not out yet. */
export async function nextSet(): Promise<MtgSet | null> {
  const today = localToday();
  return (await sets()).find((s) => s.date > today && HEADLINE.has(s.type)) ?? null;
}

/* ---------- Commander ban list ---------- */

export interface BanChange { date: string; banned: string[]; unbanned: string[] }
export interface BanState { names: string[]; checkedAt: string; changes: BanChange[]; /** First check on this device. */ since?: string }

/** The current Commander ban list and the changes seen since the app first checked it. */
export async function banList(force = false): Promise<BanState> {
  const prev = (await get<{ data: BanState; at: string }>(COL, 'bans'))?.data ?? null;
  if (prev && !force && Date.now() - new Date(prev.checkedAt).getTime() < 12 * 3600_000) return prev;
  try {
    const cards = (await searchAll('banned:commander', 'name', () => {})).filter(isRealCard);
    const names = [...new Set(cards.map((c: any) => String(c.name)))].sort((a, b) => a.localeCompare(b));
    const changes = [...(prev?.changes ?? [])];
    if (prev) {
      const was = new Set(prev.names);
      const now = new Set(names);
      const banned = names.filter((n) => !was.has(n));
      const unbanned = prev.names.filter((n) => !now.has(n));
      if (banned.length || unbanned.length) changes.unshift({ date: localToday(), banned, unbanned });
    }
    const checkedAt = new Date().toISOString();
    const state: BanState = { names, checkedAt, changes: changes.slice(0, 20), since: prev?.since ?? prev?.checkedAt ?? checkedAt };
    await put(COL, { id: 'bans', at: state.checkedAt, data: state });
    return state;
  } catch (err) {
    if (prev) return prev;
    throw err;
  }
}

/** A short fingerprint of a ban list: projects remember it, and a different one means the list changed. */
export function banKey(names: string[]): string {
  let h = 5381;
  for (const ch of names.join('\n')) h = (h * 33 + ch.codePointAt(0)!) >>> 0;
  return `${names.length}.${h.toString(36)}`;
}

/** Names that left the Commander ban list while this device was watching (stored list only, no download). */
export async function unbannedNames(): Promise<Set<string>> {
  const s = (await get<{ data: BanState }>(COL, 'bans'))?.data;
  return new Set((s?.changes ?? []).flatMap((c) => c.unbanned).filter((n) => !s?.names.includes(n)));
}

/* ---------- headlines ---------- */

export interface Headline { title: string; url: string; date: string; source: string }

const ABOUT_BANS = /\b(ban|bans|banned|banning|unban|unbans|unbanned|unbanning|banned list|ban list|banlist|game changers?)\b/i;
const ABOUT_COMMANDER = /\b(commander|edh|cedh)\b/i;
const PRICE = /\$|\bprices?\b|\bspik(e|es|ed|ing)\b|\bvalue\b|\bworth\b|\bcheap|\bexpensive\b|\bbuyout\b|\bcosts?\b|\bsoar(s|ed|ing)?\b|\bsurg(e|es|ed|ing)\b|\bsky-?rocket|\d\s?%/i;

/** Ban and unban news about Commander from the last 120 days, newest first. */
export function banNews(force = false): Promise<Headline[]> {
  return cached('banNews', 6 * 3600_000, async () => {
    const out = new Map<string, Headline>();
    for (const q of ['MTG Commander banned list', 'Commander unbanned Magic: The Gathering']) {
      const xml = await relayText(`https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss`);
      for (const n of parseRss(xml)) {
        if (!ABOUT_BANS.test(n.title) || PRICE.test(n.title)) continue;
        // Commander named, or a Magic headline about an actual announcement (not "fastest-banned cards ever" lists).
        if (!ABOUT_COMMANDER.test(n.title) && !(/magic|mtg/i.test(n.title) && /\b(ban (announcement|list|update)s?|banned list|unban\w*)\b/i.test(n.title))) continue;
        out.set(n.title.toLowerCase(), n);
      }
    }
    const from = new Date(Date.now() - 120 * DAY).toISOString();
    return [...out.values()].filter((n) => n.date >= from).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
  }, force);
}

/** Runs when the app opens: refreshes sets and the ban list in the background. */
export function initMagicNews() {
  window.setTimeout(() => {
    if (!navigator.onLine) return;
    void sets().catch(() => {});
    void banList().catch(() => {});
  }, 8000);
}
