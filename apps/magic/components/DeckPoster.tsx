import { useEffect, useState } from 'react';
import { INK, loadPic, Poster, type Pen } from '../../../shared/Poster';
import { api, projectCardImage, type Card, type Project } from '../api';
import { CATEGORIES, categoryOf } from '../cards';

/**
 * The deck as a picture to share (December 2026): the commander, then every kept card, whole and as
 * large as they all fit, in the printings you picked. Without its pictures, the names by type.
 */
const RATIO = 0.716;
type Deck = Awaited<ReturnType<typeof api.deckCards>>;

async function draw(p: Pen, project: Project, deck: Deck) {
  const { c, W, H } = p;
  const cards = deck.cards.filter((x) => x.id !== deck.commanderId);
  const src = (x: Card) => deck.picks[x.id]?.image ?? x.images.normal;
  const lead = await loadPic(projectCardImage(project)?.replace('/large/', '/normal/'));
  p.back(lead ?? 'rgba(0,211,236,.5)', lead ? 0.7 : 0.5);
  const top = lead ? 356 : 60;
  if (lead) {
    const h = 316, w = h * RATIO;
    c.save(); c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 44; c.shadowOffsetY = 18;
    p.pic(lead, (W - w) / 2, 44, w, h, 13);
    c.restore();
  }
  p.text(project.name, top + 66, { size: 58, weight: 850, spacing: -1.5 });
  p.text(`${cards.length} cards kept`, top + 112, { size: 30, weight: 620, color: INK.soft });

  // The smallest number of columns that fits them all: the cards as large as they can be.
  const y0 = top + 146, x0 = 44, gap = 9, wide = W - x0 * 2, high = H - y0 - 40;
  let cols = 3, w = 0, h = 0;
  for (; cols < 16; cols++) {
    w = (wide - gap * (cols - 1)) / cols; h = w / RATIO;
    if (Math.ceil(cards.length / cols) * (h + gap) - gap <= high) break;
  }
  // Small cards need only Scryfall's small pictures.
  const pics = await Promise.all(cards.map((x) => loadPic(w < 140 ? src(x)?.replace('/normal/', '/small/') : src(x))));
  if (pics.filter(Boolean).length >= cards.length * 0.6) {
    const rows = Math.ceil(cards.length / cols), y1 = y0 + Math.max(0, (high - rows * (h + gap) + gap) / 2);
    cards.forEach((x, i) => {
      const row = Math.floor(i / cols), n = Math.min(cols, cards.length - row * cols); // the last row stands in the middle
      const x1 = (W - n * w - (n - 1) * gap) / 2 + (i - row * cols) * (w + gap), y = y1 + row * (h + gap);
      const im = pics[i];
      if (im) return p.pic(im, x1, y, w, h, w * 0.05);
      c.fillStyle = '#12181a'; c.beginPath(); c.roundRect(x1, y, w, h, w * 0.05); c.fill();
      p.text(x.name, y + h / 2, { size: w * 0.13, weight: 700, x: x1 + w / 2, max: w - 8, color: INK.soft });
    });
    return;
  }
  // No pictures to be had: the names, by type, in columns read downwards.
  const lines: { t: string; head?: boolean }[] = CATEGORIES.flatMap((cat) => {
    const of = cards.filter((x) => categoryOf(x.typeLine) === cat);
    return of.length ? [{ t: `${cat} ${of.length}`, head: true }, ...of.map((x) => ({ t: x.name }))] : [];
  });
  const n = lines.length > 60 ? 3 : 2, each = Math.ceil(lines.length / n), step = Math.min(46, high / each), colW = wide / n;
  lines.forEach((l, i) => {
    const k = Math.floor(i / each);
    p.text(l.t, y0 + 24 + (i % each) * step, { size: step * 0.62, weight: l.head ? 820 : 560, x: x0 + colW * k + 6, max: colW - 24, align: 'left', color: l.head ? INK.cyan : INK.soft });
  });
}

export function DeckPoster({ project, onClose }: { project: Project; onClose: () => void }) {
  const [deck, setDeck] = useState<Deck | null>(null);
  useEffect(() => { api.deckCards(project.id).then(setDeck).catch(onClose); }, [project.id, onClose]);
  if (!deck) return null;
  return <Poster title="Your deck" file={project.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'deck'} label={`${project.name}: ${deck.cards.length} cards`} draw={(p) => draw(p, project, deck)} onClose={onClose} />;
}
