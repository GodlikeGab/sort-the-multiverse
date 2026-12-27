/**
 * What Scryfall can answer with yes or no about a card, each tried there. What a card does is what its
 * players wrote on it at Scryfall (`otag:`); a word it does not know as a tag finds nothing, so try a new one first.
 */
export interface Trait { term: string; name: string }
const of = (s: string): Trait[] => s.trim().split('\n').map((l) => { const [term, name] = l.trim().split(' | '); return { term, name }; });

export const DOES = of(`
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
  otag:extra-combat | Extra combat`);

export const KINDS = of(`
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
  is:funny | Just for fun`);

export const LANDS = of(`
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
  is:storageland | Storage`);

export const PRINTS = of(`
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
  is:etched | Etched foil`);

const NAMES = new Map([...DOES, ...KINDS, ...LANDS.map((t) => ({ ...t, name: `${t.name} land` })), ...PRINTS].map((t) => [t.term, t.name]));
export const traitName = (term: string) => NAMES.get(term) ?? term;
export const allTraits = (): Trait[] => [...NAMES].map(([term, name]) => ({ term, name }));

export const LANGS: [string, string][] = [['en', 'English'], ['fr', 'French'], ['de', 'German'], ['es', 'Spanish'], ['it', 'Italian'], ['pt', 'Portuguese'], ['ja', 'Japanese'], ['ko', 'Korean'], ['ru', 'Russian'], ['zhs', 'Simplified Chinese'], ['zht', 'Traditional Chinese'], ['la', 'Latin'], ['grc', 'Ancient Greek'], ['he', 'Hebrew'], ['ar', 'Arabic'], ['sa', 'Sanskrit'], ['ph', 'Phyrexian']];
