import{r as B,j as b,aM as Be,aN as He,aO as Fe,aP as $e,aQ as Oe,aR as De,aS as Ue,aT as We,aU as Ve,aV as Xe,aW as Ge,aX as Ke,aE as Qe,t as Ae,a6 as Je,C as Ye,q as ye,R as Ze,J as qe,aY as et,aZ as tt,L as at}from"./index-Cakr3KgO.js";const f=(e,t,i=1)=>[e[0]+t[0]*i,e[1]+t[1]*i,e[2]+t[2]*i],T=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],oe=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],te=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],pe=e=>Math.hypot(e[0],e[1],e[2]),g=e=>{const t=pe(e)||1;return[e[0]/t,e[1]/t,e[2]/t]},C=(e,t,i)=>[e[0]+(t[0]-e[0])*i,e[1]+(t[1]-e[1])*i,e[2]+(t[2]-e[2])*i],O=(e,t)=>f(e,t,-oe(e,t)),ce=(e,t=0,i=1)=>Math.max(t,Math.min(i,e)),ge=39,Se=38.5,xe=29.5,ke=24.5;function _e(e,t,i,r,h){const a=g(T(t,e)),d=ce(pe(T(t,e)),Math.abs(r-h)+1,r+h-.15),s=(r*r-h*h+d*d)/(2*d),A=Math.sqrt(Math.max(0,r*r-s*s));return[f(f(e,a,s),g(O(T(i,e),a)),A),f(e,a,d)]}const l=(e,t,i,r)=>f(f(f(e.o,e.s,t),e.u,i),e.f,r),se=118,ne=12;function st(e,t,i=0){const r={n:0,a:new Float32Array(se*4),b:new Float32Array(se*4),m:new Float32Array(se*4),parts:[],shorts:[]};let h=0;const a=(c,o,m,_,p=0,x=1.6,M=0)=>{const S=r.n++*4;r.a.set([...c,o],S),r.b.set([...m,_],S),r.m.set([p,x,M,0],S)},d=(c,o)=>{const m=T(o,c),_=oe(m,m)||1;let p=0;for(let x=h;x<r.n;x++)for(const M of[r.a,r.b]){const S=[M[x*4],M[x*4+1],M[x*4+2]],L=ce(oe(T(S,c),m)/_);p=Math.max(p,pe(T(S,f(c,m,L)))+M[x*4+3]+Math.max(0,r.m[x*4])*.8)}r.parts.push({from:h,to:r.n,a:c,b:o,r:p+.6}),h=r.n},s=(c,o)=>t.has(c)||o&&t.has(`${c}:${o}`)?1:0,A=f(C(e.hip,e.neck,.5),e.curve??[0,0,0]),z=g(T(A,e.hip)),w=g(T(e.neck,A)),P=g(O(e.front??[1,0,0],w)),H=g(O(e.belly??e.front??[1,0,0],z)),u={o:e.hip,s:te(H,z),u:z,f:H},n={o:f(e.neck,w,-21),s:te(P,w),u:w,f:P},q=[["r",1],["l",-1]],W=q.map(([c,o])=>{const m=c==="r"?e.ra:e.la,_=l(n,16.6*o,14.2,-.6),p=_e(_,m.at,m.by,xe,ke)[0],x=g(T(p,_)),M=ce(oe(x,w)),S=ce(oe(x,P)),L=l(n,(16.6-2.6*M-1.6*S)*o,14.2+6.4*M+1.2*S,-.6+3.6*S*(1-M)),[j,E]=_e(L,m.at,m.by,xe,ke);return{id:c,k:o,l:m,s:L,e:j,h:E,up:M}});for(const{id:c,k:o,s:m,e:_}of W){const p=g(T(_,m)),x=[n.s[0]*o,n.s[1]*o,n.s[2]*o],M=g(O(f(x,n.u,.25),p)),S=g(O(n.f,p));a(l(n,6.2*o,9,-.8+.4*i),8.4+.3*i,l(n,5.4*o,-12,.5*i),7.2+.3*i,.6,5),a(l(n,2.6*o,17.5,-3),4.4,l(n,9.5*o,13,-3.4),5,0,4,s("traps",c)*.8),a(C(l(n,13.6*o,6.5,-3.4),m,.1),3.9,l(n,7*o,-14,-2.6),2.2,2.6,1.5,s("lats",c)),a(C(l(n,12*o,5,-4.6),m,.08),3,l(n,2.9*o,-13,-4.8),1.9,2.2,1.3,s("lats",c));const L=C(l(n,13*o,10.5,3.4),m,.3);a(l(n,3.2*o,3.6,6),3,L,2.5,2.4,1.3,s("chest",c)),a(l(n,2.9*o,7.4,6),3,L,2.6,2,1.8,s("chest",c)),a(l(n,2.9*o,11.2,4.8),2.7,f(L,n.u,1.5),2.7,1.5,1.8,s("chest",c)),a(l(n,2.2*o,24.5,-3),3,C(l(n,12*o,17,-2.8),m,.45),3.4,.8,3.4,s("traps",c)),a(l(n,1.9*o,17,-5.8),2.8,l(n,1.7*o,-5,-6.2),1.7,1,2,s("traps",c)),a(l(n,5*o,7.5,-6.8),2.6,C(l(n,12.4*o,11.5,-4.6),m,.3),2.9,1.3,1.5,s("reardelts",c)),a(f(f(m,M,.4),p,.2),5,f(f(m,p,14.5),M,1.5),1.7,2,1.5,s("shoulders",c)),a(f(f(m,S,2.3),p,.6),4,f(f(m,p,13.5),S,1.5),1.7,1.7,.9,s("shoulders",c)),a(f(f(m,S,-2.4),p,.6),4,f(f(m,p,13.5),S,-1.3),1.7,1.6,.9,Math.max(s("reardelts",c),s("shoulders",c)*.6))}d(l(n,10,5,0),l(n,-10,5,0));const F={o:C(l(u,0,12,0),l(n,0,-14,0),.5),s:g(f(u.s,n.s)),u:g(f(u.u,n.u)),f:g(f(u.f,n.f))};a(l(n,0,-8,0),8.2,l(u,0,5,0),8.4,-.3,5);for(const[c,o]of q){a(l(n,7.4*o,-9.5,.6),4.8,l(u,7.2*o,7,.4),5.2,-.1,2.4,s("abs",c));const m=(_,p,x,M)=>a(l(_,1.9*o,p,x),M,l(_,4.9*o,p+.4,x-1),M*.9,.15,1.3,s("abs"));m(n,-3.8,6.5,2.6),m(n,-8.7,6.4,2.6),m(F,1.2,6.2,2.6),a(l(F,2.5*o,-3.6,6),2.5,l(u,2*o,5,5.7),2,.3,1.3,s("abs")),a(l(n,2.7*o,-6,-5.8),2.3,l(u,2.8*o,4,-4.8),2.6,1,1.4,s("lowerback",c))}d(l(n,0,-8,0),l(u,0,6,0));const D=q.map(([c,o])=>{const m=c==="r"?e.rl:e.ll,_=l(u,8.6*o,-2,0),[p,x]=_e(_,m.at,m.by,ge,Se);return{id:c,k:o,l:m,h:_,n:p,f:x}});a(l(u,5.2,0,-.6),8.8,l(u,-5.2,0,-.6),8.8,0,3),a(l(u,4.4,7.5,0),7.8,l(u,-4.4,7.5,0),7.8,0,3);for(const{id:c,k:o,h:m,n:_}of D){const p=g(T(_,m));a(f(l(u,6*o,-1.5,-6),p,1.5),6.4,f(f(m,u.f,-3.4),p,6),5.6,1,2.2,s("glutes",c))}d(l(u,7,0,0),l(u,-7,0,0)),r.shorts.push([...u.u,oe(u.u,l(u,0,9.5,0))]);for(const{id:c,k:o,l:m,h:_,n:p,f:x}of D){const M=g(T(p,_)),S=g(T(x,p)),L=O(T(p,C(_,x,.5)),g(T(x,_))),j=ce(pe(L)/9),E=g(f(C(u.f,g(L),j),u.u,.001)),X=g(O(E,M)),Y=te(X,M),G=g(O(E,S)),Z=te(G,S),R=(N,Q,J)=>f(f(f(_,M,ge*N),Y,Q*o),X,J),I=(N,Q,J)=>f(f(f(p,S,Se*N),Z,Q*o),G,J),K=s("quads",c),ee=s("hamstrings",c),de=s("calves",c);a(R(.02,0,0),7.2,R(1,0,0),4.3,-.4,3.4),a(R(.1,4.2,1.6),4.2,R(.9,3.1,1.7),2.3,1.9,.9,K),a(R(.24,-3,1.8),3.4,R(.97,-3.1,2.2),2.9,1.5,.9,K),a(R(.08,.8,4.4),3.5,R(.86,0,3.4),1.9,1.7,.8,K),a(R(.06,-4,-.6),3.8,R(.72,-3.2,-.4),2.2,1.1,1.5,s("hamstrings",c)*.5),a(R(.14,2.9,-3.4),3.8,R(1.03,3.4,-2),1.5,2.2,.9,ee),a(R(.14,-2,-3.7),3.8,R(1.03,-3,-2.2),1.5,2,.9,ee),d(_,p),r.shorts.push([...M,oe(M,f(_,M,ge*.42))]),a(R(.985,0,1.6),3.7,I(.05,0,2),3,.2,1.8),a(I(.03,0,0),4.2,I(1,0,0),2.6,-.3,3),a(I(.1,1.9,1.2),2.5,I(.72,.9,.9),1.6,1.2,.9),a(I(.05,2.2,-2.3),2.5,I(.54,1.5,-2.1),1.5,2.5,.9,de),a(I(.05,-2.2,-2.3),2.5,I(.6,-1.5,-2.1),1.5,2.7,.9,de),a(I(.56,0,-2.2),2.1,I(1.02,0,-2.6),1.3,0,1.8,de*.7);const he=x[1]<12&&S[1]<-.45,le=m.to?g(m.to):g(he?[E[0],0,E[2]]:f(S,G,1.1)),re=he&&!m.to?[0,-1,0]:g(O(S,le)),we=te(le,re),$=(N,Q,J)=>f(f(f(x,le,N),re,J),we,Q*o);a($(-2.6,0,3.4),3.1,$(1,0,.5),3,0,2.2),a($(-1,-1,3.6),2.9,$(12,-1.7,4.7),2.3,.3,2),a($(-1,1,3.6),2.9,$(10.8,2,4.8),2.1,.2,2),a($(1,-.4,.8),2.8,$(10,-.8,3.7),2.2,.2,2.4),a($(12,-1.8,5),2,$(15.6,-2,5.4),1.6,0,1.2),a($(11,1.8,5.1),1.8,$(14,1.7,5.5),1.5,0,1.2),d(p,$(2,0,2))}for(const{id:c,k:o,l:m,s:_,e:p,h:x}of W){const M=g(T(p,_)),S=g(T(x,p)),L=O(T(p,C(_,x,.5)),g(T(x,_))),j=ce(pe(L)/6),E=[n.s[0]*o,n.s[1]*o,n.s[2]*o],X=g(O(f(n.f,n.u,.35),M)),Y=g(C(X,g([-L[0],-L[1],-L[2]]),j)),G=g(O(Y,M)),Z=te(G,M),R=g(O(Y,S)),I=te(R,S),K=(Q,J,fe)=>f(f(f(_,M,xe*Q),Z,J*o),G,fe),ee=(Q,J,fe)=>f(f(f(p,S,ke*Q),I,J*o),R,fe),de=s("biceps",c),he=s("triceps",c),le=s("forearms",c);a(K(.1,0,0),4,K(1,0,0),3,-.3,1.9),a(K(.22,0,2),2.3,K(.95,0,1.5),1.4,2.5,.7,de),a(K(.18,1.9,-1.5),2.7,K(.86,1.2,-1.2),1.3,1.9,.8,he),a(K(.16,-1.5,-1.9),2.7,K(.92,-.7,-1.2),1.3,2,.8,he),d(_,p),a(ee(-.01,0,0),3.2,ee(1,0,0),2.1,.2,2),a(ee(-.04,1.8,.7),2.2,ee(.74,.8,.4),1.3,1.8,.8,le),a(ee(.03,-1.5,.3),2.2,ee(.7,-.7,.3),1.3,1.6,.8,le);const re=m.to?g(m.to):S,we=g(O(Math.abs(oe(E,re))>.9?n.u:E,re)),$=te(re,we),N=(Q,J,fe)=>f(f(f(x,re,Q),$,J*o),we,fe);a(N(0,0,0),2.1,N(3.5,0,0),2,0,1.8),a(N(2,1.2,0),1.8,N(7.5,2,.2),1.6,.2,1.3),a(N(2,-1.2,0),1.8,N(7.2,-1.9,.1),1.5,.2,1.3),a(N(7.5,2.5,.2),1.25,N(13.8,2.3,-1.4),.95,.05,.7),a(N(7.8,.5,.3),1.25,N(14.8,.3,-1.5),.95,.05,.7),a(N(7.3,-1.5,.2),1.25,N(13.9,-1.6,-1.5),.95,.05,.7),a(N(6.7,-3,0),1.1,N(11.9,-3.1,-1.4),.85,0,.7),a(N(2.2,1.9,-.5),1.6,N(8,4.8,-1.9),1.05,.15,1.2),d(p,N(6,0,0))}const V=g(T(e.head,e.neck)),v=g(O(e.face??P,V)),k=te(v,V),y={o:e.head,s:k,u:V,f:v};return a(l(n,0,17,-2.2),5,l(y,0,-5,-1.8),4.6,-.3,2.6,s("traps")*.5),a(l(n,1.8,19,1.6),1.4,l(y,5,-4.5,-1.4),1.6,.3,1.3),a(l(n,-1.8,19,1.6),1.4,l(y,-5,-4.5,-1.4),1.6,.3,1.3),a(l(y,0,3,-1.9),7.5,l(y,0,2.7,1.7),7.1,0,3),a(l(y,0,.6,2.2),6.3,l(y,0,-6.8,4.3),3.9,.3,5),a(l(y,4,-3,.4),3.4,l(y,1.8,-8.3,3.9),2.7,.5,4),a(l(y,-4,-3,.4),3.4,l(y,-1.8,-8.3,3.9),2.7,.5,4),d(l(n,0,17,-2),l(y,0,1,0)),r}function ot(e){for(let t=0;t<e.n;t++)e.a[t*4+2]*=-1,e.b[t*4+2]*=-1;for(const t of e.parts)t.a=[t.a[0],t.a[1],-t.a[2]],t.b=[t.b[0],t.b[1],-t.b[2]];for(const t of e.shorts)t[2]*=-1;return e}const rt=["ra","la","rl","ll"];function nt(e,t,i){const r=(d,s,A=[0,0,0])=>d||s?C(d??A,s??A,i):void 0,h=[1,0,0],a=(d,s)=>({at:C(d.at,s.at,i),by:C(d.by,s.by,i),to:d.to&&s.to?C(d.to,s.to,i):i>.5?s.to:d.to});return{hip:C(e.hip,t.hip,i),neck:C(e.neck,t.neck,i),head:C(e.head,t.head,i),front:r(e.front,t.front,h),belly:r(e.belly??e.front,t.belly??t.front,h),face:r(e.face??e.front,t.face??t.front,h),curve:r(e.curve,t.curve),...Object.fromEntries(rt.map(d=>[d,a(e[d],t[d])]))}}const lt=`#version 300 es
precision highp float;
precision highp int;
uniform vec2 size;
uniform vec3 eye, ex, ey, ez;
uniform float lens, disc, pix, fine, ring;
uniform vec4 A[${se}], B[${se}], M[${se}], rodA[${ne}], rodB[${ne}], shorts[3], wall, posts;
uniform ivec2 span[${ne}];
out vec4 o;

const int ALL = ${(1<<ne)-1};
float rod(vec3 p, int g) {
  vec3 q = p - rodA[g].xyz;
  return length(q - rodB[g].xyz * clamp(dot(q, rodB[g].xyz) * rodB[g].w, 0., 1.)) - rodA[g].w;
}
float spindle(vec3 p, int i) {
  vec3 q = p - A[i].xyz;
  float t = clamp(dot(q, B[i].xyz) * M[i].w, 0., 1.), v = t * (1. - t);
  // Its outline runs level into both ends, so no edge shows where two meet.
  return length(q - B[i].xyz * t) - mix(A[i].w, B[i].w, t * t * (3. - 2. * t)) - M[i].x * 16. * v * v;
}
/** How far a point of the hips or a thigh lies within the shorts. */
float worn(vec3 p, int g) {
  if (g != 2 && g != 3 && g != 5 && g != 1) return -1.;
  float w = shorts[0].w - dot(p, shorts[0].xyz);
  if (g == 3) w = min(w, shorts[1].w - dot(p, shorts[1].xyz));
  if (g == 5) w = min(w, shorts[2].w - dot(p, shorts[2].xyz));
  return w;
}
/** The distance to the skin, of the parts named in \`some\` (a bit each). */
float map(vec3 p, int some, float room) {
  float d = 1e3;
  for (int g = 0; g < ${ne}; g++) {
    if ((some >> g & 1) == 0) continue;
    float far = rod(p, g);
    if (far > d + 5.) continue;
    // A part further off than it can melt into its neighbours: its rod will do.
    if (far > room) { d = min(d, far); continue; }
    float shell = .6 * smoothstep(-.3, .3, worn(p, g));
    for (int i = span[g].x; i < span[g].y; i++) {
      float e = spindle(p, i) - shell, k = M[i].y, h = max(k - abs(d - e), 0.) / k;
      d = min(d, e) - h * h * k * .25;
    }
  }
  return d;
}
float map(vec3 p, int some) { return map(p, some, 5.); }
/** What the skin is made of at a point: how much it is lit, how much it is cloth. */
vec2 skin(vec3 p) {
  float d = 1e3; vec2 c = vec2(0.);
  for (int g = 0; g < ${ne}; g++) {
    if (rod(p, g) > 2.) continue;
    float cloth = smoothstep(-.12, .12, worn(p, g));
    for (int i = span[g].x; i < span[g].y; i++) {
      vec3 q = p - A[i].xyz;
      float t = clamp(dot(q, B[i].xyz) * M[i].w, 0., 1.), e = spindle(p, i);
      c = vec2(mix(c.x, M[i].z * smoothstep(-.3, .08, t) * smoothstep(1.12, .86, t), smoothstep(-2., 2., d - e)), mix(c.y, cloth, smoothstep(-.2, .2, d - e)));
      d = min(d, e);
    }
  }
  return c;
}
// Loops that the compiler cannot unroll: one copy of the work instead of four, so the phone starts sooner.
vec3 normal(vec3 p) {
  vec3 n = vec3(0.);
  for (int i = min(0, int(size.x)); i < 4; i++) {
    vec3 e = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.);
    n += e * map(p + .34 * e, ALL);
  }
  return normalize(n);
}
/** Which parts a ray comes near, and from where to where it can meet them. */
int meets(vec3 ro, vec3 rd, float room, out vec2 t) {
  int some = 0; t = vec2(1e5, -1.);
  for (int g = 0; g < ${ne}; g++) {
    vec3 v = rodB[g].xyz, w = ro - rodA[g].xyz, pv = v - rd * dot(rd, v), pw = w - rd * dot(rd, w);
    float s = clamp(dot(pw, pv) / max(dot(pv, pv), 1e-4), 0., 1.), r = rodA[g].w + room;
    if (length(pw - pv * s) > r) continue;
    // The ball around the whole rod says from where on.
    float b = dot(w - v * .5, rd), R = r + .5 * length(v);
    vec3 c = w - v * .5 - rd * b;
    float h = sqrt(max(R * R - dot(c, c), 0.));
    if (-b + h < 0.) continue;
    some |= 1 << g; t = vec2(min(t.x, -b - h), max(t.y, -b + h));
  }
  return some;
}
float shadow(vec3 p, vec3 l) {
  vec2 b; int some = meets(p, l, 1.5, b);
  if (some == 0) return 1.;
  float s = 1., t = max(b.x, .9);
  for (int i = 0; i < 16; i++) {
    float d = map(p + l * t, some);
    s = min(s, .5 + 7. * d / t);
    if (s < 0. || t > b.y) break;
    t += clamp(d, .9, 14.);
  }
  s = clamp(s, 0., 1.);
  return s * s * (3. - 2. * s);
}
float hollow(vec3 p, vec3 n) {
  float a = 0., r = .9, w = .55;
  for (int i = min(0, int(size.x)); i < 3; i++) { a += (1. - clamp(map(p + n * r, ALL, 8.) / r, 0., 1.)) * w; r *= 2.75; w *= .74; }
  return clamp(1. - a * 1.2, 0., 1.);
}
vec3 clay(vec3 p, vec3 n, vec3 rd, vec3 l, float sh, float ao) {
  vec2 c = skin(p);
  float band = abs(shorts[0].w - dot(p, shorts[0].xyz) - 3.);
  vec3 base = mix(vec3(.30, .355, .38), vec3(.040, .057, .066) * (1. - .55 * smoothstep(.3, .05, band)), c.y);
  float dif = max(dot(n, l), 0.) * sh, wrap = max(dot(n, l) * .6 + .4, 0.), sky = .5 + .5 * n.y;
  float fre = pow(clamp(1. + dot(n, rd), 0., 1.), 3.);
  float cool = max(dot(n, normalize(ex * .85 + ey * -.1 - ez * .25)), 0.);
  vec3 h = normalize(l - rd);
  float shine = pow(max(dot(n, h), 0.), 34.) * sh;
  vec3 v = base * (dif * vec3(1.5, 1.46, 1.4) + (.16 * wrap + .2 * sky) * ao * vec3(.82, .95, 1.));
  v += base * ao * (cool * .5 + fre * .55) * vec3(.2, .75, .95);
  v += vec3(.9, .97, 1.) * shine * mix(.17, .06, c.y) * ao;
  // A lit muscle glows from within: deep in the creases, almost white where the light falls on it.
  float deep = ao * ao;
  vec3 glow = vec3(.003, .15, .25) * (.25 + .75 * deep) + vec3(.012, .44, .55) * (dif * .95 + .22 * sky) * (.35 + .65 * deep) + vec3(.45, .5, .46) * (shine * .8 + pow(dif, 4.) * .3) * deep + vec3(.03, .42, .6) * fre * .7;
  v = mix(v, glow, c.x);
  return v;
}
void slab(vec3 ro, vec3 rd, vec3 c, vec3 b, inout float t, inout vec3 n) {
  vec3 m = 1. / rd, q = m * (ro - c), k = abs(m) * b, a = -q - k, z = -q + k;
  float near = max(max(a.x, a.y), a.z), far = min(min(z.x, z.y), z.z);
  if (near < far && near > 0. && near < t) { t = near; n = -sign(rd) * step(a.yzx, a.xyz) * step(a.zxy, a.xyz); }
}
void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * size) / size.y;
  vec3 rd = normalize(ex * uv.x + ey * uv.y - ez * lens), l = normalize(-.62 * ex + .84 * ey + .56 * ez);
  vec4 col = vec4(0.); // light and how much it covers, the nearest first
  vec2 b; int some = meets(eye, rd, 1., b);
  float t = b.x, hit = 1e5, near = 1e5, at = 0.;
  if (some != 0) for (int i = 0; i < 64; i++) {
    float d = map(eye + rd * t, some), r = pix * t;
    if (d < near * r) { near = d / r; at = t; }
    if (d < r * .35) { hit = at = t; near = 0.; break; }
    t += d * .92;
    if (t > b.y) break;
  }
  float whole = near < 1. ? 1. - near : 0.;
  if (whole > 0.) hit = min(hit, at);
  // The door frame, then the body, a wall of glass, the stage.
  if (posts.w > 0.) {
    float tp = whole > .5 ? hit : 1e5; vec3 n = vec3(0.); float was = tp;
    slab(eye, rd, vec3(posts.x, posts.z * .5, posts.y), vec3(1.7, posts.z * .5, 1.7), tp, n);
    slab(eye, rd, vec3(posts.x, posts.z * .5, -posts.y), vec3(1.7, posts.z * .5, 1.7), tp, n);
    slab(eye, rd, vec3(posts.x, posts.z + 1.7, 0.), vec3(1.7, 1.7, posts.y + 1.7), tp, n);
    if (tp < was) {
      float up = (eye + rd * tp).y;
      vec3 v = vec3(.05, .072, .082) * (.25 + 1.5 * max(dot(n, l), 0.)) + vec3(.01, .09, .12) * max(dot(n, ex), 0.);
      col = vec4(v * mix(.5, 1., smoothstep(0., 60., up)), 1.);
    }
  }
  float glassT = 1e5;
  if (wall.w > 0. && abs(rd.x) > 1e-4) { float tw = (wall.x - eye.x) / rd.x; vec3 q = eye + rd * tw; if (tw > 0. && abs(q.z) < wall.y && q.y > 0. && q.y < wall.z) glassT = tw; }
  vec4 pane = vec4(0.);
  if (glassT < 1e5) {
    vec3 q = eye + rd * glassT;
    float e = min(min(wall.y - abs(q.z), wall.z - q.y), q.y + 40.), w = pix * glassT;
    float line = smoothstep(.55 + w, .55, e), sheen = .5 + .5 * sin((q.y + q.z * 1.6) * .045 + 1.2);
    pane = vec4(vec3(.35, .62, .7) * (line * .8 + .05 + .07 * sheen * sheen), line * .8 + .1);
    pane *= mix(.35, 1., smoothstep(0., 50., q.y));
  }
  if (glassT < hit) col += pane * (1. - col.a);
  if (whole > 0. && col.a < 1.) {
    vec3 p = eye + rd * hit, n = normal(p);
    float sh = dot(n, l) > 0. ? shadow(p + n * .5, l) : 0.;
    col += vec4(clay(p, n, rd, l, sh, hollow(p, n)), 1.) * whole * (1. - col.a);
  }
  if (glassT > hit && glassT < 1e5) col += pane * (1. - col.a);
  if (col.a < 1. && disc > 0.) {
    // The stage: a turned disc of dark metal with a ring of light let into it.
    float td = -eye.y / rd.y; vec3 q = eye + rd * td; float r = length(q.xz), w = pix * td / max(-rd.y, .05) * .7;
    float in_ = td > 0. ? smoothstep(disc + w, disc - w, r) : 0.;
    vec3 v = vec3(0.); float a = 0.;
    if (in_ > 0.) {
      float sh = shadow(q + vec3(0., .3, 0.), l);
      float ao = clamp(map(q + vec3(0., 1.5, 0.), ALL) / 3.2, 0., 1.) * .5 + clamp(map(q + vec3(0., 7., 0.), ALL, 12.) / 11., 0., 1.) * .5;
      float turned = .5 + .5 * sin(r * 1.25);
      // The light runs over turned metal in two fans.
      float fan = pow(abs(dot(normalize(q.xz + 1e-4), normalize(l.xz))), 6.);
      v = vec3(.020, .028, .032) * (.75 + .25 * turned * smoothstep(1.1, .3, w)) * (.35 + ao) + vec3(.05, .066, .072) * sh * (.28 + .6 * fan) * (.4 + .6 * ao);
      float to = abs(r - disc + 5.);
      v += ring * vec3(.02, .62, .78) * (smoothstep(.55 + w, .55 - min(w, .4), to) * .95 + .16 * exp(-to * .42)) * (.35 + .65 * ao);
      if (fine > 0.) {
        vec3 rr = vec3(rd.x, -rd.y, rd.z); vec2 rb; int them = meets(q, rr, 0., rb);
        if (them != 0) {
          float s = max(rb.x, .6);
          for (int i = 0; i < 22; i++) {
            float d = map(q + rr * s, them);
            if (d < .25) { vec3 p = q + rr * s, n = normal(p); vec2 c = skin(p); float df = max(dot(n, l), 0.);
              vec3 m = mix(mix(vec3(.30, .355, .38), vec3(.040, .057, .066), c.y) * (.22 + df), vec3(.03, .5, .66) * (.6 + .6 * df), c.x);
              v += m * .34 * exp(-p.y * .034); break; }
            s += d; if (s > rb.y || s > 150.) break;
          }
        }
      }
      a = in_;
    }
    if (in_ < 1.) {
      // Its edge.
      vec2 oc = eye.xz, dd = rd.xz; float A2 = dot(dd, dd), B2 = dot(oc, dd), C2 = dot(oc, oc) - disc * disc, H = B2 * B2 - A2 * C2;
      if (H > 0.) {
        float ts = (-B2 - sqrt(H)) / A2; vec3 s = eye + rd * ts;
        if (s.y < 0.05 && s.y > -4.2) {
          vec3 n = vec3(s.x, 0., s.z) / disc; float d = -s.y / 4.2;
          vec3 side = vec3(.036, .05, .056) * (.2 + 1.6 * max(dot(n, l), 0.)) * (1. - d * .75) + vec3(.2, .27, .3) * smoothstep(.16, .0, d) * (.25 + max(dot(n, l), 0.)) + vec3(.01, .1, .13) * max(dot(n, ex), 0.) * (1. - d);
          float sa = smoothstep(-4.2, -2.6, s.y);
          v = mix(side * sa, v, in_); a = mix(sa, a, in_);
        }
      }
    }
    v *= 1.; col += vec4(v, a) * (1. - col.a);
  }
  col.rgb = pow(clamp(col.rgb, 0., 1.), vec3(1. / 2.2));
  o = vec4(min(col.rgb, vec3(col.a)), col.a);
}`;let ve=null,Pe=null;async function ct(){const e=document.createElement("canvas"),t=e.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!t||t.getParameter(t.MAX_FRAGMENT_UNIFORM_VECTORS)<se*3+60)return!1;const i=(d,s)=>{const A=t.createShader(d);return t.shaderSource(A,s),t.compileShader(A),A},r=t.createProgram(),h=i(t.FRAGMENT_SHADER,lt);t.attachShader(r,i(t.VERTEX_SHADER,`#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`)),t.attachShader(r,h),t.linkProgram(r);const a=t.getExtension("KHR_parallel_shader_compile");for(let d=0;a&&d<400&&!t.getProgramParameter(r,a.COMPLETION_STATUS_KHR);d++)await new Promise(s=>setTimeout(s,16));return t.getProgramParameter(r,t.LINK_STATUS)?(t.useProgram(r),t.bindVertexArray(t.createVertexArray()),e.addEventListener("webglcontextlost",()=>{ve?.el===e&&(ve=null,Pe=null,Ce())}),ve={gl:t,el:e,at:Object.fromEntries(["size","eye","ex","ey","ez","lens","disc","pix","fine","ring","A","B","M","rodA","rodB","shorts","wall","posts","span"].map(d=>[d,t.getUniformLocation(r,d)]))},!0):(console.warn("figure",t.getShaderInfoLog(h)||t.getProgramInfoLog(r)),!1)}const Ce=()=>Pe??=ct().catch(()=>!1),Me=3.4,me=new Float32Array(se*4),ue=new Float32Array(se*4);function it(e,t,i,r,h,a=1,d=!0){if(!ve)return;const{gl:s,el:A,at:z}=ve,w=Math.round(t*a),P=Math.round(i*a);(A.width!==w||A.height!==P)&&(A.width=w,A.height=P),s.viewport(0,0,w,P);const H=Math.cos(h.yaw),u=Math.sin(h.yaw),n=Math.cos(h.tilt),q=Math.sin(h.tilt),W=[H,0,-u],F=[u*n,q,H*n],D=[-u*q,n,-H*q],V=h.half*2*Me;s.uniform2f(z.size,w,P),s.uniform3f(z.eye,h.at[0]+F[0]*V,h.at[1]+F[1]*V,h.at[2]+F[2]*V),s.uniform3fv(z.ex,W),s.uniform3fv(z.ey,D),s.uniform3fv(z.ez,F),s.uniform1f(z.lens,Me),s.uniform1f(z.disc,h.disc),s.uniform1f(z.pix,1/P/Me),s.uniform1f(z.fine,d?1:0),s.uniform1f(z.ring,h.ring??1),s.uniform4f(z.wall,h.wall?.[0]??0,h.wall?.[1]??0,h.wall?.[2]??0,h.wall?1:0),s.uniform4f(z.posts,h.door?.[0]??0,h.door?.[1]??0,h.door?.[2]??0,h.door?1:0);for(let v=0;v<r.n;v++){const k=v*4,y=r.b[k]-r.a[k],c=r.b[k+1]-r.a[k+1],o=r.b[k+2]-r.a[k+2];me[k]=y,me[k+1]=c,me[k+2]=o,me[k+3]=r.b[k+3],ue[k]=r.m[k],ue[k+1]=r.m[k+1],ue[k+2]=r.m[k+2],ue[k+3]=1/Math.max(.001,y*y+c*c+o*o)}s.uniform4fv(z.A,r.a),s.uniform4fv(z.B,me),s.uniform4fv(z.M,ue),s.uniform4fv(z.rodA,r.parts.flatMap(v=>[...v.a,v.r])),s.uniform4fv(z.rodB,r.parts.flatMap(({a:v,b:k})=>{const y=[k[0]-v[0],k[1]-v[1],k[2]-v[2]];return[...y,1/Math.max(.001,y[0]**2+y[1]**2+y[2]**2)]})),s.uniform4fv(z.shorts,r.shorts.flat()),s.uniform2iv(z.span,r.parts.flatMap(v=>[v.from,v.to])),s.drawArrays(s.TRIANGLES,0,3),e.clearRect(0,0,t,i),e.imageSmoothingQuality="high",e.drawImage(A,0,0,t,i)}const ae=1500,ze=14,je=2900,dt=e=>e<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2,ht=Object.assign({"../clay/stretch/calf.webp":Ke,"../clay/stretch/chest.webp":Ge,"../clay/stretch/child.webp":Xe,"../clay/stretch/cross.webp":Ve,"../clay/stretch/fold.webp":We,"../clay/stretch/four.webp":Ue,"../clay/stretch/knees.webp":De,"../clay/stretch/lunge.webp":Oe,"../clay/stretch/quad.webp":$e,"../clay/stretch/side.webp":Fe,"../clay/stretch/tri.webp":He,"../clay/stretch/wrist.webp":Be});function Ee({move:e,other:t,live:i,wait:r=0,turns:h}){const a=B.useRef(null),[d,s]=B.useState(null),A=B.useRef(0),z=B.useRef({by:0,speed:0,held:!1});return B.useEffect(()=>{let w=!0;return Ce().then(P=>{w&&s(P)}),()=>{w=!1}},[]),B.useEffect(()=>{A.current=0,z.current={by:0,speed:0,held:!1}},[e,t]),B.useEffect(()=>{const w=a.current,P=w?.getContext("2d");if(!w||!P||!d)return;const H=window.matchMedia("(prefers-reduced-motion: reduce)").matches,u=Math.round(Math.min(w.clientWidth*Math.min(3,window.devicePixelRatio||1),760))||300;w.width!==u&&(w.width=w.height=u);const n=new Set(e.lit),q=z.current;let W=1;const F=(j,E,X,Y=0)=>{const G=st(nt(e.from,e.to,j),n,E),Z=e.look.yaw+Y;it(P,u,u,t?ot(G):G,{...e.look,yaw:(t?Math.PI-Z:Z)-q.by,ring:h?1:.3},X)},D=[],V=j=>{if(D[j])P.clearRect(0,0,u,u),P.drawImage(D[j],0,0);else{F(1-.05*(j/(ze-1)),j/(ze-1),1.35);const E=D[j]=document.createElement("canvas");E.width=E.height=u,E.getContext("2d").drawImage(w,0,0)}};H&&(A.current=ae);let v=0,k=0,y=-1,c=!0;const o=j=>{v=requestAnimationFrame(o);const E=k?Math.min(60,j-k):0;k=j,(i!==!1||A.current<ae)&&(A.current+=E),!q.held&&Math.abs(q.speed)>2e-4?(q.by+=q.speed*E,q.speed*=Math.pow(.996,E),c=!0):q.held||(q.speed=0);const X=A.current,Y=q.held||q.speed!==0;if(X<ae||c&&Y){const Z=Math.min(1,X/ae),R=performance.now(),I=X<ae?0:(1-Math.cos((X-ae)/je*Math.PI))/2;F(X<ae?dt(Z):1-.05*I,I,W,H?0:-.75*Math.pow(1-Z,3)),(performance.now()-R>20||E>40)&&(W=Math.max(.5,W*.85),!h&&W<.75&&(A.current=ae)),D.length=0,y=-1,c=!1;return}if(Y)return;const G=i&&!H?Math.round((1-Math.cos((X-ae)/je*Math.PI))/2*(ze-1)):Math.max(0,y);G!==y&&(y=G,V(G)),!i&&!h&&cancelAnimationFrame(v)};let m=0;const _=new IntersectionObserver(([j])=>{j.isIntersecting&&(_.disconnect(),m=window.setTimeout(()=>{v=requestAnimationFrame(o)},A.current?0:r))});_.observe(w);let p=0,x=0;const M=j=>{q.held=!0,q.speed=0,p=j.clientX,x=j.timeStamp,w.setPointerCapture(j.pointerId)},S=j=>{if(!q.held)return;const E=(j.clientX-p)/w.clientWidth*Math.PI*1.15;q.speed=E/Math.max(8,j.timeStamp-x),q.by+=E,p=j.clientX,x=j.timeStamp,c=!0},L=j=>{q.held&&(q.held=!1,(j.timeStamp-x>90||H)&&(q.speed=0))};return h&&(w.addEventListener("pointerdown",M),w.addEventListener("pointermove",S),w.addEventListener("pointerup",L),w.addEventListener("pointercancel",L)),()=>{_.disconnect(),window.clearTimeout(m),cancelAnimationFrame(v),q.held=!1,w.removeEventListener("pointerdown",M),w.removeEventListener("pointermove",S),w.removeEventListener("pointerup",L),w.removeEventListener("pointercancel",L)}},[e,t,i,r,h,d]),d===!1?b.jsx("img",{className:"man",src:ht[`../clay/stretch/${e.id}.webp`],alt:"",draggable:!1,style:t?{transform:"scaleX(-1)"}:void 0}):b.jsx("canvas",{ref:a,className:`man ${h?"turns":""}`,"aria-hidden":!0})}const Ie=(e,t,i)=>[[e,t,i],[e,t,-i]],[ft,mt]=Ie(-1.5,7.5,10),[ut,pt]=Ie(4,76,25),U={hip:[0,86,0],neck:[-1,136,0],head:[2.5,150,0],curve:[1.5,0,0],ra:{at:ut,by:[-20,100,32]},la:{at:pt,by:[-20,100,-32]},rl:{at:ft,by:[40,46,12]},ll:{at:mt,by:[40,46,-12]}},be={hip:[14,9.5,0],neck:[-36,9.5,0],head:[-50,13,0],front:[0,1,0],ra:{at:[14,4,27],by:[-10,6,40],to:[1,0,0]},la:{at:[14,4,-27],by:[-10,6,-40],to:[1,0,0]},rl:{at:[44,7.5,10],by:[30,60,12],to:[1,0,0]},ll:{at:[44,7.5,-10],by:[30,60,-12],to:[1,0,0]}},vt={tilt:.13,at:[0,78,0],half:91,disc:47},Ne={rl:{at:[-1.5,7.5,17],by:[40,46,20]},ll:{at:[-1.5,7.5,-17],by:[40,46,-20]}},Le={at:[5,91,-15],by:[-24,104,-50],to:[.7,-.5,.35]},Re=[{id:"fold",name:"Forward fold",cue:"Hinge at the hips, knees soft, let the head hang.",for:["hamstrings","lowerback","calves"],lit:["hamstrings","lowerback"],from:U,to:{...U,hip:[-10,83,0],neck:[25,51,0],head:[30,37,0],front:[-.6,-.8,0],face:[-1,-.3,0],curve:[4,5,0],ra:{at:[25,13,15],by:[10,34,40],to:[.1,-1,0]},la:{at:[25,13,-15],by:[10,34,-40],to:[.1,-1,0]}},look:{yaw:-.62,tilt:.14,at:[3,50,0],half:72,disc:47}},{id:"lunge",name:"Hip flexor lunge",cue:"Hips forward, chest tall, squeeze the back glute.",for:["quads","glutes"],sides:!0,lit:["quads:l"],from:{hip:[-1,47,0],neck:[-1,97,0],head:[3,111,0],curve:[1.5,0,0],ra:{at:[33,56,14],by:[-21,62,40],to:[.9,-.4,-.2]},la:{at:[33,56,2],by:[-21,62,-40],to:[.9,-.4,.2]},rl:{at:[41,7.5,9],by:[69,70,9]},ll:{at:[-43,5,-9],by:[-5,-10,-9],to:[-1,-.03,0]}},to:{hip:[16,41,0],neck:[12,91,0],head:[15,105,0],curve:[2.5,0,0],ra:{at:[46,51,13],by:[-11,60,40],to:[.9,-.4,-.2]},la:{at:[46,51,4],by:[-11,60,-40],to:[.9,-.4,.2]},rl:{at:[41,7.5,9],by:[69,70,9]},ll:{at:[-43,5,-9],by:[-5,-10,-9],to:[-1,-.03,0]}},look:{yaw:.42,tilt:.16,at:[0,48,0],half:80,disc:61}},{id:"quad",name:"Standing quad stretch",cue:"Heel to the glute, knees together, hips level.",for:["quads"],sides:!0,lit:["quads:r"],from:{...U,la:{at:[44,114,-15],by:[20,80,-40],to:[.12,1,0]}},to:{...U,la:{at:[44,114,-15],by:[20,80,-40],to:[.12,1,0]},rl:{at:[-25,78,10],by:[0,0,10],to:[-.25,1,0]},ra:{at:[-27,90,15],by:[-50,112,40],to:[.1,-1,-.25]}},look:{yaw:.5,tilt:.13,at:[8,78,0],half:91,disc:47,wall:[50,26,150]}},{id:"calf",name:"Calf stretch",cue:"Back heel stays down, lean into the wall.",for:["calves","hamstrings"],sides:!0,lit:["calves:l"],from:{hip:[-12,78,0],neck:[1,126,0],head:[6,140,0],curve:[1,0,0],ra:{at:[50,114,15],by:[20,80,40],to:[.12,1,0]},la:{at:[50,114,-15],by:[20,80,-40],to:[.12,1,0]},rl:{at:[20,7.5,10],by:[60,50,10]},ll:{at:[-42,7.5,-10],by:[0,60,-10]}},to:{hip:[0,73,0],neck:[25,116,0],head:[32,129,0],curve:[1,0,0],ra:{at:[50,114,15],by:[30,70,44],to:[.12,1,0]},la:{at:[50,114,-15],by:[30,70,-44],to:[.12,1,0]},rl:{at:[20,7.5,10],by:[60,50,10]},ll:{at:[-42,7.5,-10],by:[0,60,-10]}},look:{yaw:-.6,tilt:.14,at:[3,69,0],half:90,disc:56,wall:[56,34,140]}},{id:"child",name:"Child’s pose",cue:"Sit back on the heels, reach long, breathe into the back.",for:["lats","lowerback","shoulders"],lit:["lats","lowerback"],from:{hip:[-9,47,0],neck:[38,57,0],head:[51,61,0],front:[.1,-1,0],face:[.7,-.7,0],curve:[0,1,0],ra:{at:[42,3.5,16],by:[20,30,34],to:[1,0,0]},la:{at:[42,3.5,-16],by:[20,30,-34],to:[1,0,0]},rl:{at:[-46,5,10],by:[0,-10,14],to:[-1,-.03,0]},ll:{at:[-46,5,-10],by:[0,-10,-14],to:[-1,-.03,0]}},to:{hip:[-42,23,0],neck:[5,20,0],head:[17,12.5,0],front:[.05,-1,0],face:[.4,-1,0],curve:[0,8,0],ra:{at:[50,3.5,14],by:[24,30,40],to:[1,0,0]},la:{at:[50,3.5,-14],by:[24,30,-40],to:[1,0,0]},rl:{at:[-46,5,9],by:[0,-4,16],to:[-1,-.03,0]},ll:{at:[-46,5,-9],by:[0,-4,-16],to:[-1,-.03,0]}},look:{yaw:.5,tilt:.3,at:[0,24,0],half:74,disc:68}},{id:"cross",name:"Shoulder cross",cue:"Pull the arm across, shoulder down and away from the ear.",for:["shoulders","reardelts","traps"],sides:!0,lit:["shoulders:r","reardelts:r"],from:U,to:{...U,ra:{at:[19,125,-26],by:[40,118,20],to:[.15,0,-1]},la:{at:[26,126,1],by:[24,90,-30],to:[-.1,1,.35]}},look:{yaw:.95,...vt}},{id:"chest",name:"Chest opener",cue:"Forearms on the frame, one step through.",for:["chest","biceps","shoulders"],lit:["chest"],from:{...U,hip:[-2,83,0],neck:[-6,132,0],head:[-2,146,0],rl:{at:[18,7.5,9],by:[60,46,9]},ll:{at:[-22,7.5,-9],by:[20,46,-9]},ra:{at:[0,147,45],by:[-4,110,60],to:[0,1,0]},la:{at:[0,147,-45],by:[-4,110,-60],to:[0,1,0]}},to:{...U,hip:[8,82,0],neck:[11,131,0],head:[16,145,0],curve:[3.5,0,0],rl:{at:[18,7.5,9],by:[60,46,9]},ll:{at:[-22,7.5,-9],by:[20,46,-9]},ra:{at:[0,147,45],by:[-20,110,60],to:[0,1,0]},la:{at:[0,147,-45],by:[-20,110,-60],to:[0,1,0]}},look:{yaw:1.12,tilt:.13,at:[0,80,0],half:97,disc:54,door:[5.5,47.5,163]}},{id:"tri",name:"Overhead triceps",cue:"Hand down the spine, elbow gently back.",for:["triceps","lats"],sides:!0,lit:["triceps:r","lats:r"],from:{...U,ra:{at:[3,186,20],by:[0,160,50],to:[0,1,0]}},to:{...U,head:[5,149,-1],ra:{at:[-10,140,5],by:[-4,200,20],to:[0,-1,-.1]},la:{at:[-4,165,6],by:[0,190,-40],to:[0,.1,1]}},look:{yaw:-1.05,tilt:.13,at:[0,84,0],half:97,disc:47}},{id:"side",name:"Side bend",cue:"Reach up and over, both feet heavy.",for:["lats","abs"],sides:!0,lit:["lats:r","abs:r"],from:{...U,...Ne,hip:[0,85,0],ra:{at:[3,185,16],by:[0,160,50],to:[0,1,0]},la:Le},to:{...U,...Ne,hip:[0,84,8],neck:[0,130,-13],head:[3,141,-23],curve:[1,0,6],ra:{at:[3,161,-40],by:[0,190,0],to:[0,-.3,-1]},la:{...Le,at:[5,88,-9],by:[-24,100,-50]}},look:{yaw:1.25,tilt:.13,at:[0,82,-4],half:95,disc:47}},{id:"four",name:"Figure four",cue:"Ankle over the knee, pull the leg in.",for:["glutes","lowerback","hamstrings"],sides:!0,lit:["glutes:r"],from:be,to:{...be,head:[-49,16,0],ll:{at:[42,57,-9],by:[-30,60,-9],to:[.8,.6,0]},rl:{at:[9,53,-3],by:[10,30,90],to:[-.3,.7,-.8]},ra:{at:[5,31,-1],by:[-30,0,50],to:[.8,.2,-.5]},la:{at:[3,31,-18],by:[-30,0,-50],to:[.8,.2,.5]}},look:{yaw:.35,tilt:.2,at:[0,30,0],half:74,disc:66}},{id:"knees",name:"Knees to chest",cue:"Hug the knees, lower back flat on the floor.",for:["lowerback","glutes"],lit:["lowerback","glutes"],from:be,to:{...be,hip:[15,11.5,0],neck:[-35,10,0],head:[-48,16,0],rl:{at:[30,52,8],by:[-60,60,12],to:[.9,.5,0]},ll:{at:[30,52,-8],by:[-60,60,-12],to:[.9,.5,0]},ra:{at:[-2,51,13],by:[-30,10,60],to:[.4,.2,-1]},la:{at:[-2,51,-13],by:[-30,10,-60],to:[.4,.2,1]}},look:{yaw:-.3,tilt:.18,at:[0,30,0],half:74,disc:66}},{id:"wrist",name:"Forearm stretch",cue:"Arm long, palm away, fingers back.",for:["forearms","biceps"],sides:!0,lit:["forearms:r"],from:U,to:{...U,ra:{at:[50,125,11],by:[25,90,20],to:[-.2,1,0]},la:{at:[51,134,-4],by:[30,90,-40],to:[-.1,.2,1]}},look:{yaw:.55,tilt:.13,at:[12,78,0],half:91,disc:47}}],ie=30;function wt(e){return e.size?Re.map(t=>({m:t,s:t.for.reduce((i,r,h)=>i+(e.get(r)?.sets??0)/(h+1),0)})).filter(t=>t.s>0).sort((t,i)=>i.s-t.s).slice(0,6).map(t=>t.m):["side","chest","lunge","fold","child","four","knees"].map(t=>Re.find(i=>i.id===t))}const Te=e=>e.reduce((t,i)=>t+ie*(i.sides?2:1),0);function bt(){const e=Qe(),t=Ae("workouts"),i=Ae("exercises"),[r]=B.useState(()=>new URLSearchParams(location.hash.split("?")[1]??"").get("for")==="workout"),h=B.useMemo(()=>{if(!t||!i)return null;const v=t.filter(y=>y.finishedAt&&Date.now()-new Date(y.finishedAt).getTime()<6*36e5).sort((y,c)=>c.startedAt.localeCompare(y.startedAt))[0],k=v?Je([v],new Map(i.map(y=>[y.id,y]))):new Map;return{moves:wt(k),after:v?.name??null}},[t,i]),a=B.useMemo(()=>(h?.moves??[]).flatMap(v=>v.sides?[{m:v,side:0},{m:v,side:1}]:[{m:v,side:-1}]),[h]),[d,s]=B.useState(-1),[A,z]=B.useState(ie),[w,P]=B.useState(!1),H=B.useRef(0),u=d>=0&&d<a.length;Ye(u&&!w),B.useEffect(()=>{if(!u||w)return;let v=Date.now();const k=window.setInterval(()=>{const y=Date.now();z(c=>c-(y-v)/1e3),v=y},200);return()=>window.clearInterval(k)},[u,w,d]);const n=Math.ceil(A);if(B.useEffect(()=>{u&&(A<=0?(z(ie),s(d+1),d+1>=a.length?(ye("success"),Ze()):ye("go")):n<=3&&H.current!==n&&(H.current=n,ye("tick")))},[A,n,u,d,a.length]),!h)return b.jsx("main",{className:"page",children:b.jsx("div",{className:"spinner"})});const q=v=>{z(ie),H.current=0,s(Math.max(0,Math.min(a.length,d+v)))},W=b.jsx(at,{to:r?"/health/train":"/health",className:"back-link",children:"‹ Back"});if(d>=a.length)return b.jsxs("main",{className:"page stretch-page",children:[W,b.jsxs("div",{className:"stretch-end",children:[b.jsxs(qe,{shade:"green",value:1,label:"Done",className:"all",children:[b.jsx(et,{}),b.jsx("strong",{className:"dial-name","data-long":"yes",children:"Loosened up"}),b.jsxs("span",{className:"small muted",children:[Math.round(Te(h.moves)/60)," minutes"]})]}),b.jsx("button",{type:"button",className:"btn primary wide-btn",onClick:()=>e("/health"),children:"Done"})]})]});if(!u)return b.jsxs("main",{className:"page stretch-page",style:{maxWidth:760},children:[W,b.jsxs("div",{className:"lead",children:[b.jsxs("h1",{children:[Math.round(Te(h.moves)/60)," min stretch"]}),b.jsx("span",{className:"muted",children:h.after?`After ${h.after}`:"Whole body"})]}),b.jsx("button",{type:"button",className:"btn primary wide-btn",onClick:()=>{ye("go"),z(ie),s(0)},children:"Start stretching"}),b.jsx("div",{className:"stretch-grid",children:h.moves.map((v,k)=>b.jsxs("div",{children:[b.jsx(Ee,{move:v,wait:260+k*130}),b.jsx("strong",{children:v.name}),b.jsxs("span",{className:"small muted",children:[tt[v.for[0]],v.sides?" · each side":""]})]},v.id))})]});const{m:F,side:D}=a[d],V=a[d+1];return b.jsxs("main",{className:"page stretch-page has-footer",style:{maxWidth:760},children:[W,b.jsxs("div",{className:"stretch-now",children:[b.jsx(qe,{value:1-A/ie,label:`${n} seconds left`,children:b.jsx(Ee,{move:F,other:D===1,live:!w,turns:!0})}),b.jsx("b",{className:"stretch-sec",children:n}),b.jsx("h1",{children:F.name}),b.jsx("p",{className:"muted",children:F.cue}),D>=0&&b.jsxs("div",{className:"seg stretch-sides",children:[b.jsx("span",{className:D===0?"on":"was",children:"First side"}),b.jsx("span",{className:D===1?"on":"",children:"Other side"})]})]},d),b.jsxs("div",{className:"footer-bar stretch-foot",children:[b.jsx("button",{type:"button",className:"btn",disabled:d===0,onClick:()=>q(-1),children:"Back"}),b.jsx("button",{type:"button",className:"btn primary",onClick:()=>P(!w),children:w?"Continue":"Pause"}),b.jsx("button",{type:"button",className:"btn",onClick:()=>q(1),children:"Skip"}),b.jsxs("span",{className:"small muted",children:[d+1," of ",a.length,V?` · next: ${V.m===F?"other side":V.m.name}`:" · last one"]})]})]})}export{bt as StretchPage,wt as stretchesFor};
