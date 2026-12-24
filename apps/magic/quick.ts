import { byCloseness, matches, type Hit, type Quick } from '../../shared/Quick';
import { api, DECISION_META, projectThumb } from './api';

/** The quick menu's shortcuts and search (shared/Quick.tsx): projects, and any card in them. */
export const magicQuick: Quick = {
  hint: 'Find a card or a project…',
  actions: [
    { label: 'Daily shuffle', ico: 'shuffle', to: '/magic/shuffle' },
    { label: 'New project', ico: 'plus', to: '/magic/new' },
    { label: 'Projects', ico: 'cards', to: '/magic/projects' },
    { label: 'News', ico: 'news', to: '/magic/news' },
    { label: 'Backup', ico: 'cloud', to: '/data' },
    { label: 'Guide', ico: 'book', to: '/magic/help' },
  ],
  async find(q) {
    const ps = await api.projects();
    const out: Hit[] = byCloseness(ps.filter((p) => matches(p.name, q)), (p) => p.name, q).map((p) => ({ key: `p${p.id}`, title: p.name, sub: 'Project', img: projectThumb(p), ico: 'cards', to: `/magic/projects/${p.id}` }));
    for (const p of ps.filter((x) => x.status === 'ready')) {
      if (out.length >= 14) break;
      const r = await api.findCards(p.id, q).catch(() => null);
      for (const f of r?.found.slice(0, 8) ?? []) out.push({ key: `${p.id}-${f.card.id}`, title: f.card.name, sub: `${p.name} · ${!f.here ? `cut in round ${f.round}` : f.d ? DECISION_META[f.d].label.toLowerCase() : 'not yet decided'}`, img: f.card.images.normal, ico: 'cards', to: `/magic/projects/${p.id}?find=${encodeURIComponent(f.card.name)}` });
    }
    return out.slice(0, 14);
  },
};
