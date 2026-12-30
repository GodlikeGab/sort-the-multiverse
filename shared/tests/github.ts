import type { Phone } from './phone';

/** GitHub's gists, as far as the backup needs them. Shared by the phones that connect to it. */
export function github(token = 'ghp_right') {
  const gists: { id: string; description: string; files: Record<string, { content: string }> }[] = [];
  const g = {
    gists,
    uploads: 0,
    /** Set to make GitHub answer nothing, or refuse. */
    down: false,
    refuse: false,
    /** Its answers begin and then break off. */
    torn: false,
    /** Connects a phone's web to this GitHub. */
    on(p: Phone) {
      p.web = (url, init) => {
        const u = new URL(url);
        if (u.hostname !== 'api.github.com' || g.down) throw new TypeError('Failed to fetch');
        const no = (status: number) => new Response('{"message":"no"}', { status });
        if (g.refuse || init.headers?.Authorization !== `Bearer ${token}`) return no(401);
        const [, , id] = u.pathname.split('/');
        const gist = gists.find((x) => x.id === id);
        if (g.torn) return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"id":')); c.error(new TypeError('network error')); } }));
        const seen = (x: (typeof gists)[number], whole: boolean) => ({ ...x, files: Object.fromEntries(Object.entries(x.files).map(([k, f]) => [k, { size: f.content.length, ...(whole && { content: f.content, truncated: false }) }])) });
        const body = init.body ? JSON.parse(init.body) : null;
        if (init.method === 'POST') {
          gists.push({ id: `g${gists.length + 1}`, description: body.description, files: body.files });
          return seen(gists.at(-1)!, true);
        }
        const each = Number(u.searchParams.get('per_page') ?? 30), page = Number(u.searchParams.get('page') ?? 1);
        if (!id) return gists.slice((page - 1) * each, page * each).map((x) => seen(x, false));
        if (!gist) return no(404);
        if (init.method === 'PATCH') {
          g.uploads++;
          if (body.description) gist.description = body.description;
          Object.assign(gist.files, body.files);
        }
        return seen(gist, true);
      };
    },
  };
  return g;
}
