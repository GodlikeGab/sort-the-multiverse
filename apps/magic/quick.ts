import { byCloseness, matches, type Hit, type Quick } from '../../shared/Quick';
import { api, DECISION_META, projectThumb } from './api';
import { flip, keepGame, newGame, openGame, pod, roll, seatName } from './play/game';

const DICE = /^(?:roll\s+(?:a\s+|an\s+)?)?(\d{1,2})?\s*d\s?(\d{1,3})$/i;

/** Something to do at once, typed as you would say it. */
function commands(q: string): Hit[] {
  const out: Hit[] = [];
  const d = DICE.exec(q) ?? (/^(roll|dice|die|roll (a |the )?(die|dice))$/i.test(q) ? ['', '1', '20'] : null);
  if (d) {
    const n = Math.min(20, Math.max(1, Number(d[1] || 1))), sides = Math.min(1000, Math.max(2, Number(d[2])));
    out.push({ key: 'do-roll', title: `Roll ${n > 1 ? n : 'a '}d${sides}`, sub: 'Now', ico: 'dice', run: async () => {
      const got = Array.from({ length: n }, () => roll(sides));
      return n > 1 ? `${got.join(' + ')} = ${got.reduce((a, b) => a + b, 0)}` : `d${sides}: ${got[0]}`;
    } });
  }
  if (/^(flip|coin|heads or tails|(flip|toss) a coin)$/i.test(q)) out.push({ key: 'do-flip', title: 'Flip a coin', sub: 'Now', ico: 'dice', run: async () => flip() });
  if (/^who('?s| is)? (starts?|goes first|first|begins?)\??$/i.test(q)) {
    const p = pod();
    out.push({ key: 'do-first', title: 'Who starts?', sub: Array.from({ length: p.n }, (_, i) => seatName(p, i)).join(', '), ico: 'crown', run: async () => { const i = roll(p.n) - 1; return i || p.names[0]?.trim() ? `${seatName(p, i)} starts` : 'You start'; } });
  }
  if (/^(life|life (counter|totals?)|(new |start (a )?)?game|commander)$/i.test(q)) {
    const on = openGame();
    out.push({ key: 'do-game', title: on ? 'Back to the game' : 'Start a game', sub: on ? 'Life totals as you left them' : `${pod().n} players, ${pod().life} life`, ico: 'crown', run: async () => { if (!on) keepGame(newGame(pod())); return { to: '/magic/play/game' }; } });
  }
  return out;
}
/** Words that lead somewhere although no page is called that. */
const PLACES: [RegExp, Omit<Hit, 'key'>][] = [
  [/^(ban|bans|banned|ban ?list)$/i, { title: 'Commander ban list', sub: 'News', ico: 'shield', to: '/magic/news' }],
  [/^(set|sets|next set|spoilers?|previews?|first look)$/i, { title: 'Sets to come', sub: 'News', ico: 'image', to: '/magic/news' }],
];

/** The quick menu's shortcuts and search (shared/Quick.tsx): projects, any card in them, words on cards, dice. */
export const magicQuick: Quick = {
  hint: 'A card, a word, “roll 2d6”…',
  actions: [
    { label: 'Daily shuffle', ico: 'shuffle', to: '/magic/shuffle' },
    { label: 'Life counter', ico: 'crown', to: '/magic/play' },
    { label: 'Dice', ico: 'dice', to: '/magic/play?dice=1' },
    { label: 'Card words', ico: 'book', to: '/magic/words' },
    { label: 'New project', ico: 'plus', to: '/magic/new' },
    { label: 'Guide', ico: 'bulb', to: '/magic/help' },
  ],
  async find(q) {
    const [ps, { findWords }] = await Promise.all([api.projects(), import('./glossary')]);
    const out: Hit[] = commands(q.trim());
    out.push(...PLACES.filter(([re]) => re.test(q.trim())).map(([, h], i) => ({ ...h, key: `go${i}` })));
    if (ps[0] && /^(swipe|sort|continue|review|next card)$/i.test(q.trim())) out.push({ key: 'go-swipe', title: `Continue ${ps[0].name}`, sub: 'Where you left off', img: projectThumb(ps[0]), ico: 'cards', to: `/magic/projects/${ps[0].id}/swipe` });
    out.push(...byCloseness(ps.filter((p) => matches(p.name, q)), (p) => p.name, q).map((p) => ({ key: `p${p.id}`, title: p.name, sub: 'Project', img: projectThumb(p), ico: 'cards', to: `/magic/projects/${p.id}` })));
    if (q.trim().length > 2) out.push(...findWords(q).slice(0, 3).map((w) => ({ key: `w${w.name}`, title: w.name, sub: w.text.replace(/[{}]/g, ''), ico: 'book', to: `/magic/words?q=${encodeURIComponent(w.name)}` })));
    for (const p of ps.filter((x) => x.status === 'ready')) {
      if (out.length >= 16) break;
      const r = await api.findCards(p.id, q).catch(() => null);
      for (const f of r?.found.slice(0, 8) ?? []) out.push({ key: `${p.id}-${f.card.id}`, title: f.card.name, sub: `${p.name} · ${!f.here ? `cut in round ${f.round}` : f.d ? DECISION_META[f.d].label.toLowerCase() : 'not yet decided'}`, img: f.card.images.normal, ico: 'cards', to: `/magic/projects/${p.id}?find=${encodeURIComponent(f.card.name)}` });
    }
    return out.slice(0, 16);
  },
};
