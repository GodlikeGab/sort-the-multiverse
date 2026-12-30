import{a6 as A,D as U,aq as T,ac as tt,w as et,a5 as at}from"./index-CWLeruS1.js";const S=()=>({op:"=",a:"",b:""}),G=()=>({name:"",oracle:"",flavor:"",keywords:"",cardTypes:[],cardTypeMode:"any",supertypes:[],subtypes:"",subtypeMode:"all",colors:[],colorMode:"including",identity:[],identityMode:"atmost",mv:S(),manaCost:"",produces:[],power:S(),toughness:S(),loyalty:S(),rarities:[],sets:"",year:S(),artist:"",legalities:[],usd:{op:"<=",a:"",b:""},eur:{op:"<=",a:"",b:""},isCommander:!1,games:[],raw:"",traits:[],traitMode:"all",loose:!1,costExact:!1,lore:"",lang:""}),g=t=>`"${t.replace(/["“”]/g,"").trim()}"`,F=t=>t.split(",").map(e=>e.trim()).filter(Boolean),W=(t,e)=>t.length<=1||e==="all"?t.join(" "):`(${t.join(" or ")})`,v=t=>t.startsWith("-"),K=t=>t.replace(/^-\s*/,""),y=(t,e,s)=>[W(t.filter(n=>!v(n)).map(e),s),...t.filter(v).map(n=>`-${e(K(n))}`)].filter(Boolean),I=/^-?is:(\w*land|dual|triome)$/;function w(t,e){const s=e.a.trim(),n=e.b.trim();return e.op==="range"?[s&&`${t}>=${s}`,n&&`${t}<=${n}`].filter(Boolean):s?[`${t}${e.op}${s}`]:[]}const st={exact:"=",including:">=",atmost:"<="};function D(t,e,s){if(!e.length)return[];const n=e.filter(a=>a!=="C").join("").toLowerCase();return n?[`${t}${st[s]}${n}`]:[`${t}=c`]}function H(t){const e=[];for(const a of t.name.split(/\s+/).filter(Boolean))e.push(`name:${g(a)}`);t.oracle.trim()&&e.push(...t.loose?t.oracle.split(/[\s,]+/).filter(Boolean).map(a=>`o:${g(a)}`):[`o:${g(t.oracle)}`]),t.flavor.trim()&&e.push(`ft:${g(t.flavor)}`),t.lore?.trim()&&e.push(`lore:${g(t.lore)}`),e.push(...y(F(t.keywords),a=>`keyword:${g(a)}`,"all")),e.push(...y(t.cardTypes,a=>`t:${a.toLowerCase()}`,t.cardTypeMode)),e.push(...y(t.supertypes,a=>`t:${a.toLowerCase()}`,"all")),e.push(...y(F(t.subtypes),a=>`t:${g(a)}`,t.subtypeMode)),e.push(...D("c",t.colors,t.colorMode)),e.push(...D("id",t.identity,t.identityMode)),e.push(...w("mv",t.mv)),t.manaCost.trim()&&e.push(`m${t.costExact?"=":":"}${t.manaCost.replace(/\s+/g,"")}`),t.produces.length&&e.push(`produces:${t.produces.join("").toLowerCase()}`),e.push(...w("pow",t.power),...w("tou",t.toughness),...w("loy",t.loyalty)),t.rarities.length&&e.push(W(t.rarities.map(a=>`r:${a}`),"any")),e.push(...y(t.sets.split(/[\s,]+/).filter(Boolean),a=>a.includes(":")?a.toLowerCase():`s:${a.toLowerCase()}`,"any")),e.push(...w("year",t.year)),t.artist.trim()&&e.push(`a:${g(t.artist)}`);for(const a of t.legalities)a.format&&e.push(`${a.status}:${a.format}`);e.push(...w("usd",t.usd),...w("eur",t.eur)),t.lang&&e.push(`lang:${t.lang}`);const s=t.traits??[];e.push(...y(s.filter(a=>!I.test(a)),a=>a,t.traitMode??"all"),...y(s.filter(a=>I.test(a)),a=>a,"any")),t.isCommander&&e.push("is:commander"),t.games.length&&e.push(W(t.games.map(a=>`game:${a}`),"any"));const n=t.raw.trim();return n&&e.push(/\bor\b/i.test(n)?`(${n})`:n),e}function Tt(t,e){const s=H(t);if(e.format&&e.legalOnly&&s.push(`legal:${e.format}`),e.commander){const n=e.commander.colorIdentity.join("").toLowerCase();s.push(n?`id<=${n}`:"id=c"),s.push(`-oracleid:${e.commander.id}`)}return s.push("-t:basic"),s.join(" ")}const P=t=>t.trim().split(`
`).map(e=>{const[s,n]=e.trim().split(" | ");return{term:s,name:n}}),rt=P(`
  otag:removal | Removal
  otag:board-wipe | Board wipe
  otag:counterspell | Counterspell
  otag:draw | Card draw
  otag:ramp | Ramp
  otag:tutor | Tutor
  otag:burn | Burn
  otag:lifegain | Life gain
  otag:mill | Mill
  otag:discard | Discard
  otag:recursion | Back from the graveyard
  otag:reanimate | Reanimation
  otag:repeatable-token-generator | Keeps making tokens
  otag:sacrifice-outlet | Sacrifice outlet
  otag:flicker | Blink
  otag:bounce | Bounce
  otag:theft | Theft
  otag:copy | Copies
  otag:anthem | Makes all yours stronger
  otag:protects-creature | Protects creatures
  otag:mana-rock | Mana rock
  otag:mana-dork | Mana creature
  otag:cost-reducer | Costs less
  otag:untapper | Untaps
  otag:cantrip | Cantrip
  otag:impulse | Play off the top
  otag:wheel | Wheel
  otag:tax | Tax
  otag:hatebear | Hatebear
  otag:graveyard-hate | Against graveyards
  otag:extra-turn | Extra turn
  otag:extra-combat | Extra combat`),ot=P(`
  is:permanent | Permanent
  is:spell | Spell
  is:historic | Historic
  is:modal | Modal
  is:vanilla | No text
  is:frenchvanilla | Only keywords
  is:bear | 2/2 for two
  is:party | Party
  is:outlaw | Outlaw
  pow>tou | Power above toughness
  is:partner | Partner
  is:companion | Companion
  is:gamechanger | Game Changer
  is:hybrid | Hybrid mana
  is:phyrexian | Phyrexian mana
  is:transform | Transforms
  is:mdfc | Two cards in one
  is:adventure | Adventure
  is:split | Split
  is:flip | Flip
  is:meld | Meld
  is:leveler | Levels up
  is:funny | Just for fun`),nt=P(`
  is:fetchland | Fetch
  is:shockland | Shock
  is:dual | Original dual
  is:checkland | Check
  is:fastland | Fast
  is:slowland | Slow
  is:painland | Pain
  is:bondland | Bond
  is:surveilland | Surveil
  is:scryland | Scry
  is:triome | Triome
  is:triland | Tri
  is:bounceland | Bounce
  is:filterland | Filter
  is:gainland | Gain
  is:canopyland | Canopy
  is:tangoland | Battle
  is:bicycleland | Cycling
  is:creatureland | Creature
  is:storageland | Storage`),it=P(`
  is:reserved | Reserved List
  is:firstprint | First printing
  is:reprint | Reprint
  new:art | New art
  is:borderless | Borderless
  is:fullart | Full art
  is:extendedart | Extended art
  is:showcase | Showcase
  is:retro | Old frame
  frame:future | Future frame
  is:textless | Textless
  is:masterpiece | Masterpiece
  is:serialized | Serialized
  is:promo | Promo
  is:ub | Universes Beyond
  is:nonfoil | Not foil
  is:foil | Foil
  is:etched | Etched foil`),J=new Map([...rt,...ot,...nt.map(t=>({...t,name:`${t.name} land`})),...it].map(t=>[t.term,t.name])),lt=t=>J.get(t)??t,ct=()=>[...J].map(([t,e])=>({term:t,name:e})),pt=[["en","English"],["fr","French"],["de","German"],["es","Spanish"],["it","Italian"],["pt","Portuguese"],["ja","Japanese"],["ko","Korean"],["ru","Russian"],["zhs","Simplified Chinese"],["zht","Traditional Chinese"],["la","Latin"],["grc","Ancient Greek"],["he","Hebrew"],["ar","Arabic"],["sa","Sanskrit"],["ph","Phyrexian"]],ut=(t={})=>({text:"",b:G(),order:"best",show:"cards",...t}),x=[["best","Best match","edhrec","auto"],["name","Name","name","auto"],["new","Newest first","released","desc"],["shown","Last revealed","spoiled","desc"],["old","Oldest first","released","asc"],["set","Set and number","set","auto"],["mv","Mana value","cmc","asc"],["color","Color","color","auto"],["rarity","Rarity","rarity","auto"],["cheap","Cheapest first","usd","asc"],["dear","Dearest first","usd","desc"],["power","Power","power","desc"],["toughness","Toughness","toughness","desc"],["artist","Artist","artist","auto"]],Mt=[["cards","Each card once"],["art","Every artwork"],["prints","Every printing"]];function L(t){const e=t.text.trim().replace(/[“”]/g,'"').replace(/[‘’]/g,"'"),s=H(t.b);return e&&s.unshift(/\bor\b/i.test(e)&&s.length?`(${e})`:e),s.join(" ")}function Rt(t){const[,,e,s]=x.find(([a])=>a===t.order)??x[0],n=new URLSearchParams({q:L(t),unique:t.show,order:e,dir:s});return t.extras&&n.set("include_extras","true"),tt(`https://api.scryfall.com/cards/search?${n}`)}const f=t=>t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[’‘]/g,"'");function Ot(t,e){const s=f(t.trim());if(!s)return e;const n=a=>{const i=f(a.name);return i===s||i.split(" // ")[0]===s?0:i.startsWith(s)?1:2};return e.map((a,i)=>[n(a),i,a]).sort((a,i)=>a[0]-i[0]||a[1]-i[1]).map(a=>a[2])}const mt=t=>!/[:=<>"!()/]|(^|\s)-\w/.test(t);async function Lt(t){return(await T(`https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(t.trim())}`).catch(()=>null))?.name??ft(t,await U("names",2*Y,()=>O("card-names")).catch(()=>[]))}function dt(t,e){if(Math.abs(t.length-e.length)>2)return 3;let s=Array.from({length:e.length+1},(a,i)=>i),n=[];for(let a=1;a<=t.length;a++){const i=[a];for(let u=1;u<=e.length;u++)i[u]=Math.min(s[u]+1,i[u-1]+1,s[u-1]+(t[a-1]===e[u-1]?0:1)),a>1&&u>1&&t[a-1]===e[u-2]&&t[a-2]===e[u-1]&&(i[u]=Math.min(i[u],n[u-2]+1));if(Math.min(...i)>2)return 3;n=s,s=i}return s[e.length]}function ft(t,e){const s=f(t).split(/[^a-z0-9']+/).filter(a=>a.length>1);let n=null;if(!s.length)return null;for(const a of e){const i=f(a).split(/[^a-z0-9']+/).filter(Boolean);let u=(i.length-s.length)*.1;if(!(u<0)){for(const m of s){const r=Math.min(...i.map(l=>l===m?0:l.startsWith(m)&&m.length>2?.3:m.length<3?3:dt(m,l)));if(r>(m.length<5?1:2)){u=99;break}u+=r}u<99&&(!n||u<n[0])&&(n=[u,a])}}return n&&n[1]}const Pt=()=>T(`https://api.scryfall.com/cards/random?q=${encodeURIComponent("game:paper -is:funny")}`),jt=async t=>((await T(`https://api.scryfall.com/cards/${t}/rulings`)).data??[]).map(e=>({date:e.published_at,text:e.comment})),N={W:"White",U:"Blue",B:"Black",R:"Red",G:"Green",C:"Colorless"},B=t=>t.split(",").map(e=>e.trim()).filter(Boolean),q=(t,e)=>B(t).filter(s=>s!==e).join(", "),k=(t,e=s=>s)=>v(t)?`Not ${e(K(t))}`:e(t),C=t=>t.charAt(0).toUpperCase()+t.slice(1),ht={"=":"","!=":"not ","<":"below ",">":"above ","<=":"up to ",">=":"at least "},$=(t,e,s=n=>n)=>{const n=e.a.trim(),a=e.b.trim();return e.op!=="range"?n?`${t} ${ht[e.op]}${s(n)}`:null:n&&a?n===a?`${t} ${s(n)}`:`${t} ${s(n)} to ${s(a)}`:n?`${t} at least ${s(n)}`:a?`${t} up to ${s(a)}`:null};function gt(t,e=s=>s.toUpperCase()){const s=G(),n=[],a=(r,l)=>{r&&n.push({key:`${n.length}${r}`,says:r,off:l})},i=(...r)=>l=>({...l,...Object.fromEntries(r.map(c=>[c,s[c]]))}),u=(r,l)=>{const c=r.map(o=>N[o]).join(", ");return l==="exact"?`Only ${c.toLowerCase()}`:l==="atmost"?`At most ${c.toLowerCase()}`:c};a(t.colors.length>0&&u(t.colors,t.colorMode),i("colors","colorMode")),a(t.identity.length>0&&`Identity: ${u(t.identity,t.identityMode).toLowerCase()}`,i("identity","identityMode"));for(const r of[...t.supertypes])a(k(r),l=>({...l,supertypes:l.supertypes.filter(c=>c!==r)}));const m=t.cardTypes.filter(r=>!v(r));if(m.length>1&&t.cardTypeMode==="any")a(m.join(" or "),r=>({...r,cardTypes:r.cardTypes.filter(v)}));else for(const r of m)a(r,l=>({...l,cardTypes:l.cardTypes.filter(c=>c!==r)}));for(const r of t.cardTypes.filter(v))a(k(r),l=>({...l,cardTypes:l.cardTypes.filter(c=>c!==r)}));for(const r of B(t.subtypes))a(k(r,C),l=>({...l,subtypes:q(l.subtypes,r)}));a($("Mana value",t.mv),i("mv")),a(t.manaCost.trim()&&`${t.costExact?"Costs":"Cost with"} ${t.manaCost.trim()}`,i("manaCost","costExact")),a(t.produces.length>0&&`Makes ${t.produces.map(r=>N[r].toLowerCase()).join(", ")} mana`,i("produces"));for(const r of t.traits??[])a(k(r,lt),l=>({...l,traits:(l.traits??[]).filter(c=>c!==r)}));t.isCommander&&a("Can be a commander",i("isCommander")),a(t.name.trim()&&`Named “${t.name.trim()}”`,i("name")),a(t.oracle.trim()&&`Says “${t.oracle.trim()}”`,i("oracle","loose"));for(const r of B(t.keywords))a(k(r,C),l=>({...l,keywords:q(l.keywords,r)}));a(t.flavor.trim()&&`Flavor “${t.flavor.trim()}”`,i("flavor")),a(!!t.lore?.trim()&&`About ${t.lore.trim()}`,i("lore")),a($("Power",t.power),i("power")),a($("Toughness",t.toughness),i("toughness")),a($("Loyalty",t.loyalty),i("loyalty")),a(t.rarities.length>0&&t.rarities.map(C).join(" or "),i("rarities"));for(const r of t.sets.split(/[\s,]+/).filter(Boolean))a(k(r,e),l=>({...l,sets:l.sets.split(/[\s,]+/).filter(c=>c&&c!==r).join(", ")}));a($("Year",t.year),i("year")),a(t.artist.trim()&&`Art by ${t.artist.trim()}`,i("artist")),a(!!t.lang&&(pt.find(([r])=>r===t.lang)?.[1]??t.lang),i("lang"));for(const r of t.legalities)r.format&&a(`${C(r.status)} in ${A(r.format)}`,l=>({...l,legalities:l.legalities.filter(c=>c!==r&&!(c.format===r.format&&c.status===r.status))}));return a($("Price",t.usd,r=>et(Number(r))),i("usd")),a($("Euros",t.eur),i("eur")),a(t.games.length>0&&`On ${t.games.map(r=>({paper:"paper",arena:"Arena",mtgo:"MTGO"})[r]??r).join(" or ")}`,i("games")),a(t.raw.trim()||null,i("raw")),n}const Y=7*864e5,yt=(t=!1)=>U("sets-all",12*36e5,async()=>((await T("https://api.scryfall.com/sets")).data??[]).map(e=>({code:e.code,name:e.name,date:e.released_at??"",icon:e.icon_svg_uri??null,type:e.set_type,cards:e.card_count??0,...e.block?{block:e.block,blockCode:e.block_code}:{},...e.digital?{digital:!0}:{},...e.parent_set_code?{parent:e.parent_set_code}:{}})).sort((e,s)=>s.date.localeCompare(e.date)),t,!0),O=async t=>(await T(`https://api.scryfall.com/catalog/${t}`)).data??[];async function Et(){const t=await yt();return{...await U("facts",2*Y,async()=>{const s=[],n=[];for(const a of["creature-types","planeswalker-types","land-types","artifact-types","enchantment-types","spell-types","battle-types"])s.push(...await O(a));for(const a of["keyword-abilities","keyword-actions","ability-words"])n.push(...await O(a));return{types:[...new Set(s)],words:[...new Set(n)],artists:await O("artist-names")}}),sets:t}}const wt={azorius:"WU",dimir:"UB",rakdos:"BR",gruul:"RG",selesnya:"WG",orzhov:"WB",izzet:"UR",golgari:"BG",boros:"WR",simic:"UG",bant:"WUG",esper:"WUB",grixis:"UBR",jund:"BRG",naya:"WRG",abzan:"WBG",jeskai:"WUR",sultai:"UBG",mardu:"WBR",temur:"URG"},$t=["Creature","Instant","Sorcery","Artifact","Enchantment","Planeswalker","Land","Battle","Kindred"],kt=["Legendary","Basic","Snow","World"],E=(t,e)=>B(t).some(s=>f(s)===f(e))?t:[...B(t),e].join(", "),R=(t,e)=>t.includes(e)?t:[...t,e];function Ct(t,e){const s=f(e);return s===t?0:s.startsWith(t)?1:s.includes(` ${t}`)||s.includes(`-${t}`)?2:9}function At(t,e,s=[]){if(!mt(t))return[];const n=f(t.trim()),a=n.split(/\s+/).pop(),i=[];if(n.length<2)return[];const u=(r,l)=>{const c=(o,p,h,Z,b=2)=>{r.length<b||o.map(d=>[Ct(r,p(d)),d]).filter(([d])=>d<(l?2:9)).sort((d,M)=>d[0]-M[0]||p(d[1]).length-p(M[1]).length).slice(0,h).forEach(([d,M])=>{const j=Z(M);i.push([d+l,{...j,key:`${j.note}:${j.name}`,takes:r}])})};c(Object.entries(N),o=>o[1],1,([o,p])=>({name:p,note:"color",set:h=>({...h,colors:R(h.colors,o)})}),3),c(Object.entries(wt),o=>o[0],1,([o,p])=>({name:C(o),note:"colors",set:h=>({...h,identity:[...p],identityMode:"atmost"})}),3),c($t,o=>o,1,o=>({name:o,note:"type",set:p=>({...p,cardTypes:R(p.cardTypes,o)})}),3),c(kt,o=>o,1,o=>({name:o,note:"type",set:p=>({...p,supertypes:R(p.supertypes,o)})}),3),c(ct(),o=>o.name,2,o=>({name:o.name,note:o.term.startsWith("otag")?"what it does":"kind",set:p=>({...p,traits:R(p.traits??[],o.term)})}),3),c(at,A,1,o=>({name:A(o),note:"format",set:p=>p.legalities.some(h=>h.format===o)?p:{...p,legalities:[...p.legalities,{status:"legal",format:o}]}}),3),e&&(c(e.types,o=>o,2,o=>({name:o,note:"type",set:p=>({...p,subtypes:E(p.subtypes,o)})})),c(e.words,o=>o,2,o=>({name:C(o),note:"ability",set:p=>({...p,keywords:E(p.keywords,o)})}),3),c(e.sets.filter(o=>!o.parent&&!o.digital),o=>o.name,2,o=>({name:o.name,note:`set, ${o.date.slice(0,4)}`,icon:o.icon,set:p=>({...p,sets:E(p.sets,o.code)})}),3),c(e.artists,o=>o,1,o=>({name:o,note:"artist",set:p=>({...p,artist:o})}),4)),c(s,o=>`${o.name} ${o.also??""}`,3,o=>({name:o.name,note:o.note,to:o.to}),3)};u(n,0),a!==n&&a.length>2&&u(a,.5);const m=new Set;return i.sort((r,l)=>r[0]-l[0]).map(([,r])=>r).filter(r=>!m.has(r.key)&&m.add(r.key)).slice(0,10)}const Wt=(t,e)=>{const s=t.trim(),n=f(s).lastIndexOf(e.takes);return n<0?"":s.slice(0,n).trim()},Q="stm.search",z="stm.searches",V=(t,e)=>{try{return JSON.parse(localStorage.getItem(t)??"")??e}catch{return e}},_=(t,e)=>{try{localStorage.setItem(t,JSON.stringify(e))}catch{}},X=t=>({...ut(),...t,b:{...G(),...t?.b}}),Nt=()=>X(V(Q,null)),Ut=t=>_(Q,t),vt=t=>!L(t),Gt=(t,e)=>[t.text.trim(),...gt(t.b,e).map(s=>s.says)].filter(Boolean).join(", "),St=()=>V(z,[]).map(X);function zt(t){if(vt(t))return;const e=L(t);_(z,[t,...St().filter(s=>L(s)!==e)].slice(0,8))}const _t=()=>_(z,[]);export{rt as D,ot as K,pt as L,x as O,it as P,Mt as S,yt as a,G as b,gt as c,L as d,ut as e,_t as f,Wt as g,At as h,vt as i,Pt as j,Ut as k,Nt as l,Lt as m,mt as n,jt as o,St as p,Rt as q,zt as r,Ot as s,Gt as t,Tt as u,Et as v,nt as w,v as x,Ct as y,K as z};
