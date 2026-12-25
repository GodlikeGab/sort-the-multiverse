import { byCloseness, matches, type Hit, type Quick } from '../../shared/Quick';
import { api, projectThumb } from './api';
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
  also: [
    ['ban bans banned banlist list', 'Commander ban list', 'News', 'shield', '/magic/news'],
    ['sets next spoilers previews first look new cards', 'Sets to come', 'News', 'image', '/magic/news'],
    ['players seats pod commander damage', 'Life counter', 'Play', 'crown', '/magic/play'],
    ['keywords rules glossary abilities', 'Card words', 'A to Z', 'book', '/magic/words'],
  ],
  async find(typed) {
    const q = typed.trim().replace(/[‘’]/g, "'");
    const [ps, { findWords }] = await Promise.all([api.projects(), import('./glossary')]);
    const out: Hit[] = commands(q);
    if (ps[0] && /^(swipe|sort|continue|review|next card)$/i.test(q)) out.push({ key: 'go-swipe', title: `Continue ${ps[0].name}`, sub: 'Where you left off', img: projectThumb(ps[0]), ico: 'cards', to: `/magic/projects/${ps[0].id}/swipe` });
    // A deck near its hundred can be tried out; one that is sorted has its printings to choose.
    if (/^(playtest|goldfish|draw a hand|test hand|mulligan)$/i.test(q)) out.push(...ps.filter((p) => p.state && p.state.keep >= 20 && p.state.keep <= 99).slice(0, 3).map((p) => ({ key: `t${p.id}`, title: `Playtest ${p.name}`, sub: 'Draw a hand', img: projectThumb(p), ico: 'table', to: `/magic/projects/${p.id}/table` })));
    if (/^(printings?|arts?|versions?)$/i.test(q)) out.push(...ps.filter((p) => p.state?.resolved && p.state.keep > 0).slice(0, 3).map((p) => ({ key: `a${p.id}`, title: `Printings of ${p.name}`, sub: 'Choose the art', img: projectThumb(p), ico: 'image', to: `/magic/projects/${p.id}/printings` })));
    out.push(...byCloseness(ps.filter((p) => matches(p.name, q)), (p) => p.name, q).map((p) => ({ key: `p${p.id}`, title: p.name, sub: 'Project', img: projectThumb(p), ico: 'cards', to: `/magic/projects/${p.id}` })));
    if (q.length > 2) out.push(...findWords(q).slice(0, 3).map((w) => ({ key: `w${w.name}`, title: w.name, sub: w.text.replace(/[{}]/g, ''), ico: 'book', to: `/magic/words?q=${encodeURIComponent(w.name)}` })));
    for (const p of ps.filter((x) => x.status === 'ready')) {
      if (out.length >= 16) break;
      const r = await api.findCards(p.id, q).catch(() => null);
      for (const f of r?.found.slice(0, 8) ?? []) out.push({ key: `${p.id}-${f.card.id}`, title: f.card.name, sub: `${p.name}, ${!f.here ? `cut in round ${f.round}` : f.d ? { keep: 'kept', maybe: 'maybe', cut: 'cut' }[f.d] : 'not yet decided'}`, img: f.card.images.normal, ico: 'cards', to: `/magic/projects/${p.id}?find=${encodeURIComponent(f.card.name)}` });
    }
    return out.slice(0, 16);
  },
};
