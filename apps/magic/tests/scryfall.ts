import type { Phone } from '../../../shared/tests/phone';
import type { NewProject, Project } from '../api';

/** A card as Scryfall sends it. */
export const card = (id: string, name: string, type_line = 'Creature — Elf', x: object = {}) => ({
  id: `print-${id}`, oracle_id: id, name, type_line, cmc: 3, colors: ['G'], color_identity: ['G'], oracle_text: 'Text.', layout: 'normal', set_type: 'expansion',
  legalities: { commander: 'legal' }, image_uris: { normal: `https://cards/${id}.jpg`, large: `https://cards/${id}-l.jpg`, art_crop: `https://cards/${id}-a.jpg` },
  scryfall_uri: `https://scryfall.com/card/x/${id}?utm=api`, ...x,
});

/** A small Scryfall: `cards` is what a project's search finds, `fresh` what it finds since, `banned` the ban list. */
export function scryfall(p: Phone, cards: any[]) {
  const s = { cards, fresh: [] as any[], banned: [] as any[], page: 175, down: false, /** How many of the next answers break off halfway. */ torn: 0, searches: [] as string[] };
  p.web = (url, init) => {
    if (s.down) throw new TypeError('Failed to fetch');
    if (s.torn) { s.torn--; return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"data":[')); c.error(new TypeError('network error')); } })); }
    const u = new URL(url);
    if (u.pathname === '/cards/collection') {
      const asked: any[] = JSON.parse(init.body!).identifiers, plain = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const named = (c: any, n: string) => [c.name, c.name.split(' // ')[0]].some((x) => plain(x) === plain(n));
      return { data: [...s.cards, ...s.fresh].filter((c) => asked.some((i) => (i.oracle_id ? i.oracle_id === c.oracle_id : i.id ? i.id === c.id : i.name ? named(c, i.name) && (!i.set || i.set === c.set) : i.set === c.set && i.collector_number === c.collector_number))) };
    }
    const q = u.searchParams.get('q') ?? '', from = Number(u.searchParams.get('page') ?? 1) - 1;
    s.searches.push(q);
    const all = q.startsWith('banned:') ? s.banned : q.includes('date>=') ? s.fresh : [...s.cards, ...s.fresh];
    if (!all.length) return new Response('{"details":"No cards"}', { status: 404 });
    u.searchParams.set('page', String(from + 2));
    const data = all.slice(from * s.page, (from + 1) * s.page);
    return { total_cards: all.length, data, has_more: all.length > (from + 1) * s.page, next_page: String(u) };
  };
  return s;
}

export async function magic(p: Phone) {
  const { api } = (await p.load('/apps/magic/store.ts')) as typeof import('../store');
  return {
    api,
    /** A new project, once its cards are here. */
    async start(x: Partial<NewProject> = {}): Promise<Project> {
      const { id } = await api.createProject({ name: 'Elves', query: 'id<=g legal:commander', builder: {} as any, format: 'commander', commanderId: null, sort: 'name', ...x });
      for (let i = 0; i < 40; i++) { await p.pass(200); const now = await api.project(id); if (now.status !== 'loading') { await p.pass(2000); return api.project(id); } }
      throw new Error('The cards never came.');
    },
  };
}
/** The next cards to swipe, by name. */
export const waiting = async (api: any, id: number, mode = 'swipe', n = 500): Promise<string[]> => (await api.queue(id, mode, n)).cards.map((c: any) => c.name);
