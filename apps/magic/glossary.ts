import type { Card } from './api';

/**
 * What the words on cards mean, in one plain sentence each (December 2026). Written by hand and
 * checked against the reminder text Wizards prints most often for each word, so it needs no
 * connection. N is the number written after the word. The first block is the words everybody at the
 * table knows: they can be looked up, but a card's sheet does not list them.
 */
const EVERYDAY = `
Flying: Only creatures with flying or reach can block it.
Reach: It can block creatures with flying.
Trample: Damage beyond what its blockers can take goes to the player or planeswalker it attacks.
Haste: It can attack and use its {T} abilities the turn it comes under your control.
Vigilance: Attacking doesn’t tap it.
Lifelink: Damage it deals also gains you that much life.
Deathtouch: Any damage it deals to a creature is enough to destroy it.
First strike: It deals its combat damage before creatures without first strike.
Double strike: It deals combat damage twice: with the first strikers, then again with everyone else.
Menace: It can’t be blocked except by two or more creatures.
Flash: You may cast it any time you could cast an instant.
Defender: It can’t attack.
Equip: Pay the cost to attach it to a creature you control, when you could cast a sorcery.
`;
const REST = `
Adapt: If the creature has no +1/+1 counters on it, put N on it.
Affinity: It costs {1} less to cast for each permanent of that kind you control.
Afflict: Whenever it becomes blocked, the defending player loses N life.
Afterlife: When it dies, create N 1/1 white and black Spirits with flying.
Aftermath: You can cast this half only from your graveyard; then it is exiled.
Airbend: Exile it. While it’s exiled, its owner may cast it for {2} instead of its mana cost.
Amass: Put N +1/+1 counters on an Army you control, which also becomes the kind named. If you have no Army, create a 0/0 one first.
Annihilator: Whenever it attacks, the defending player sacrifices N permanents of their choice.
Ascend: Once you control ten or more permanents, you have the city’s blessing for the rest of the game.
Awaken: Cast for this cost, it also puts N +1/+1 counters on a land you control, which becomes a 0/0 Elemental with haste that is still a land.
Backup: When it enters, put N +1/+1 counters on a creature. If that’s another creature, it gains the abilities listed after backup until end of turn.
Bargain: You may sacrifice an artifact, enchantment or token as you cast it, for the extra effect.
Battle cry: Whenever it attacks, each other attacking creature gets +1/+0 until end of turn.
Bestow: Cast for this cost, it’s an Aura on a creature. It becomes a creature again once it isn’t attached.
Blitz: Cast for this cost, it has haste and draws a card when it dies, and it’s sacrificed at the beginning of the next end step.
Blood: An artifact token with “{1}, {T}, discard a card, sacrifice this: draw a card.”
Bloodthirst: If an opponent was dealt damage this turn, it enters with N +1/+1 counters on it.
Boast: An ability to use once a turn, only if the creature attacked this turn.
Bolster: Put N +1/+1 counters on the creature you control with the least toughness.
Bushido: Whenever it blocks or becomes blocked, it gets +N/+N until end of turn.
Buyback: Pay this as well and the card goes back to your hand as it resolves.
Cascade: When you cast it, exile cards from the top of your library until you exile a nonland card that costs less. You may cast that card for free; the rest go to the bottom in a random order.
Casualty: As you cast it, you may sacrifice a creature with power N or more to copy it.
Champion: When it enters, sacrifice it unless you exile another creature of that kind you control. That card comes back when this leaves.
Changeling: It is every creature type.
Choose a Background: You can have a Background as a second commander.
City’s blessing: Yours for the rest of the game once an ascend card sees ten or more permanents you control.
Clash: You and an opponent each reveal the top card of your library, then put it on the top or the bottom. You win if yours has the greater mana value.
Cleave: Cast for this cost, the words in square brackets are left out.
Cloak: Put the card onto the battlefield face down as a 2/2 creature with ward {2}. A creature card can be turned up any time for its mana cost.
Clue: An artifact token with “{2}, sacrifice this: draw a card.”
Collect evidence: Exile cards with total mana value N or more from your graveyard.
Commit a crime: Targeting an opponent, anything they control or a card in their graveyard.
Companion: If it’s your chosen companion, you may pay {3} as a sorcery to put it into your hand from outside the game.
Connive: Draw a card, then discard a card. If you discarded a nonland card, the creature gets a +1/+1 counter.
Conspire: As you cast it, you may tap two untapped creatures you control that share a color with it to copy it.
Convoke: Your creatures can help cast it: each one you tap pays for {1} or one mana of its color.
Craft: Pay the cost, exile it and the materials named from among your permanents and your graveyard, and it returns turned over. Only when you could cast a sorcery.
Crew: Tap any number of creatures you control with total power N or more: the Vehicle is a creature until end of turn.
Cumulative upkeep: At each of your upkeeps it gets an age counter; pay its cost once for each of them or sacrifice it.
Cycling: Pay the cost and discard this card to draw a card.
Dash: Cast for this cost, it has haste and goes back to your hand at the beginning of the next end step.
Daybound: It turns to its night side when it becomes night: that happens after a turn in which the player whose turn it was cast no spells.
Decayed: It can’t block, and when it attacks it is sacrificed at end of combat.
Delve: Each card you exile from your graveyard while casting it pays for {1}.
Demonstrate: When you cast it you may copy it. If you do, an opponent of your choice copies it too.
Descend: You descended if a permanent card was put into your graveyard this turn, from anywhere.
Detain: Until your next turn it can’t attack, block or use activated abilities.
Dethrone: Whenever it attacks a player with the most life, or tied for it, it gets a +1/+1 counter.
Devoid: It has no color.
Devour: As it enters, you may sacrifice any number of creatures. It gets N +1/+1 counters for each.
Discover: Exile cards from the top of your library until you exile a nonland card with mana value N or less. Cast it for free or put it into your hand; the rest go to the bottom in a random order.
Disguise: You may cast it face down for {3} as a 2/2 creature with ward {2}, and turn it up any time for its disguise cost.
Disturb: You may cast it from your graveyard, turned over, for its disturb cost.
Doctor’s companion: You can have two commanders if the other is the Doctor.
Dredge: When you would draw a card, you may mill N cards instead and return this card from your graveyard to your hand.
Earthbend: Target land you control becomes a 0/0 creature with haste that is still a land, with N +1/+1 counters on it. When it dies or is exiled, it comes back tapped.
Echo: At your first upkeep after it came under your control, pay its echo cost or sacrifice it.
Embalm: Pay the cost and exile it from your graveyard to create a token copy of it that’s a white Zombie with no mana cost. Only when you could cast a sorcery.
Emerge: You may cast it for its emerge cost by sacrificing a creature, whose mana value comes off the cost.
Encore: Exile it from your graveyard: for each opponent, create a token copy that attacks them this turn if able. The tokens have haste and are sacrificed at the next end step.
Endure: Put N +1/+1 counters on it, or create an N/N white Spirit.
Enlist: As it attacks, you may tap a creature that isn’t attacking and didn’t just arrive to add its power to this one until end of turn.
Entwine: Pay this as well to choose both.
Escalate: Pay this for each choice after the first.
Escape: You may cast it from your graveyard for its escape cost.
Eternalize: Pay the cost and exile it from your graveyard to create a token copy of it that’s a 4/4 black Zombie. Only when you could cast a sorcery.
Evoke: You may cast it for its evoke cost. It still enters, then it’s sacrificed.
Evolve: Whenever a creature you control enters with greater power or toughness than this one, this one gets a +1/+1 counter.
Exalted: Whenever a creature you control attacks alone, it gets +1/+1 until end of turn.
Exert: An exerted creature won’t untap during your next untap step.
Exhaust: Each exhaust ability can be used only once.
Exploit: When it enters, you may sacrifice a creature.
Explore: Reveal the top card of your library. A land goes to your hand; for anything else the creature gets a +1/+1 counter, and you put the card back or into your graveyard.
Extort: Whenever you cast a spell, you may pay {W/B}. If you do, each opponent loses 1 life and you gain that much.
Fabricate: When it enters, put N +1/+1 counters on it or create N 1/1 Servos.
Fading: It enters with N fade counters and loses one at each of your upkeeps. When it can’t, it’s sacrificed.
Fear: It can’t be blocked except by artifact creatures and black creatures.
Fight: Each of the two creatures deals damage equal to its power to the other.
Finality counter: If the creature would die, exile it instead.
Firebending: Whenever it attacks, add N {R}. This mana lasts until end of combat.
Flanking: Whenever a creature without flanking blocks it, the blocker gets -1/-1 until end of turn.
Flashback: You may cast it from your graveyard for its flashback cost; then it is exiled.
Food: An artifact token with “{2}, {T}, sacrifice this: you gain 3 life.”
For Mirrodin!: When it enters, create a 2/2 red Rebel and attach this to it.
Forage: Exile three cards from your graveyard or sacrifice a Food.
Foretell: During your turn, pay {2} to exile it face down from your hand. On a later turn, cast it for its foretell cost.
Fuse: You may cast one half or both halves of the card from your hand.
Gift: You may promise an opponent the gift as you cast it. If you do, they get it before the spell’s other effects.
Goad: Until your next turn, that creature attacks each combat if able, and attacks a player other than you if able.
Graft: It enters with N +1/+1 counters. Whenever another creature enters, you may move one of them onto it.
Harmonize: You may cast it from your graveyard for its harmonize cost, tapping a creature to take its power off that cost; then it is exiled.
Hexproof: Opponents can’t target it with spells or abilities.
Hideaway: When it enters, look at the top N cards of your library, exile one face down and put the rest on the bottom in a random order.
Historic: Artifacts, legendary cards and Sagas are historic.
Horsemanship: It can’t be blocked except by creatures with horsemanship.
Impending: Cast for this cost, it enters with N time counters and isn’t a creature until the last is gone. One goes at each of your end steps.
Improvise: Your artifacts can help cast it: each one you tap pays for {1}.
Incubate: Create an Incubator token with N +1/+1 counters on it. For {2} it turns into a 0/0 Phyrexian artifact creature.
Indestructible: Lethal damage and effects that say “destroy” don’t destroy it.
Infect: It deals damage to creatures as -1/-1 counters and to players as poison counters.
Initiative: When you take it, and at each of your upkeeps while you have it, you go one room further into Undercity. A creature that deals combat damage to you takes it for its player.
Intimidate: It can’t be blocked except by artifact creatures and creatures that share a color with it.
Investigate: Create a Clue: an artifact with “{2}, sacrifice this: draw a card.”
Job select: When it enters, create a 1/1 Hero and attach this to it.
Jump-start: You may cast it from your graveyard by also discarding a card; then it is exiled.
Junk: An artifact token with “{T}, sacrifice this: exile the top card of your library. You may play it this turn.” Only when you could cast a sorcery.
Kicker: You may pay this extra cost as you cast it, for the extra effect.
Lander: An artifact token with “{2}, {T}, sacrifice this: put a basic land from your library onto the battlefield tapped.”
Landcycling: Pay the cost and discard this card to search your library for a land card of that kind and put it into your hand.
Landwalk: It can’t be blocked while the defending player controls a land of that kind.
Learn: Put a Lesson card you own from outside the game into your hand, or discard a card to draw a card.
Level up: Pay the cost to put a level counter on it, when you could cast a sorcery.
Living metal: During your turn, the Vehicle is also a creature.
Living weapon: When it enters, create a 0/0 black Germ and attach this to it.
Madness: If you discard it, you may cast it for its madness cost instead of putting it into your graveyard.
Manifest: Put the card onto the battlefield face down as a 2/2 creature. A creature card can be turned up any time for its mana cost.
Manifest dread: Look at the top two cards of your library. Manifest one and put the other into your graveyard.
Map: An artifact token with “{1}, {T}, sacrifice this: a creature you control explores.” Only when you could cast a sorcery.
Max speed: What this unlocks once your speed is 4.
Mayhem: You may cast it from your graveyard for its mayhem cost if you discarded it this turn.
Megamorph: You may cast it face down as a 2/2 creature for {3}. Turning it up for its megamorph cost also puts a +1/+1 counter on it.
Melee: Whenever it attacks, it gets +1/+1 until end of turn for each opponent you attacked this combat.
Mentor: Whenever it attacks, put a +1/+1 counter on an attacking creature with less power.
Mill: Put the top N cards of the library into the graveyard.
Miracle: You may cast it for its miracle cost as you draw it, if it’s the first card you drew this turn.
Mobilize: Whenever it attacks, create N tapped and attacking 1/1 red Warriors, sacrificed at the next end step.
Modified: A creature with a counter on it, an Equipment on it, or an Aura of its controller’s on it.
Modular: It enters with N +1/+1 counters. When it dies, you may put them on an artifact creature.
Monarch: The monarch draws a card at the end of their turn. A creature that deals combat damage to the monarch makes its player the monarch.
Monstrosity: If it isn’t monstrous yet, put N +1/+1 counters on it and it becomes monstrous.
Morph: You may cast it face down as a 2/2 creature for {3}, and turn it up any time for its morph cost.
Multikicker: You may pay this extra cost as many times as you like as you cast it.
Mutate: Cast for this cost, it goes over or under a non-Human creature you own. They become one creature: the one on top, with all the abilities.
Myriad: Whenever it attacks, for each other opponent you may create a token copy that’s tapped and attacking them. The tokens are exiled at end of combat.
Nightbound: The night side of a daybound card. It becomes day again after a turn in which the player whose turn it was cast two or more spells.
Ninjutsu: Pay the cost and return an unblocked attacker you control to your hand to put this card onto the battlefield tapped and attacking.
Offspring: Pay this extra cost and, when it enters, you also get a 1/1 token copy of it.
Outlast: Pay the cost and tap it to put a +1/+1 counter on it, when you could cast a sorcery.
Outlaw: Assassins, Mercenaries, Pirates, Rogues and Warlocks are outlaws.
Overload: Cast for this cost, every “target” in its text reads “each”.
Partner: You can have two commanders if both have partner.
Partner with: The two can be your commanders together. When one enters, a player may put the other from their library into their hand.
Party: Up to one Cleric, one Rogue, one Warrior and one Wizard among your creatures.
Persist: When it dies without a -1/-1 counter on it, it comes back with one.
Phase out: Until its controller’s next turn, treat it and anything attached to it as though they don’t exist.
Plot: Pay this and exile it from your hand. On a later turn you may cast it for free, when you could cast a sorcery.
Populate: Create a copy of a creature token you control.
Power-up: Each power-up ability can be used only once. It costs less by the creature’s mana cost the turn it entered.
Powerstone: An artifact token with “{T}: add {C}”, which can’t pay for nonartifact spells.
Prepared: While it’s prepared, you may cast a copy of its spell; doing so unprepares it.
Proliferate: Choose any number of players and permanents with counters, and give each another counter of each kind it already has.
Protection: Nothing of that kind can block it, target it, deal damage to it, enchant it or equip it.
Prototype: You may cast it for the smaller cost, in that color and size. It keeps its abilities and types.
Provoke: Whenever it attacks, you may untap a creature the defending player controls and have it block this one if able.
Prowess: Whenever you cast a noncreature spell, it gets +1/+1 until end of turn.
Prowl: You may cast it for its prowl cost if a creature of that kind you control dealt combat damage to a player this turn.
Rad counter: At the start of your main phase, mill a card for each rad counter you have. For each nonland card milled, you lose 1 life and one rad counter.
Ravenous: It enters with X +1/+1 counters. If X is 5 or more, draw a card.
Read ahead: Choose the chapter the Saga starts on. The ones before it are skipped.
Rebound: Cast from your hand, it’s exiled as it resolves, and you may cast it again for free at your next upkeep.
Reconfigure: Pay the cost to attach it to a creature you control or to take it off. While attached, it isn’t a creature.
Recruit: Draw a card, then discard a card. If you discarded a nonland card, create a 1/1 white Human Soldier.
Regenerate: The next time it would be destroyed this turn, it’s tapped, taken out of combat and healed instead.
Reinforce: Pay the cost and discard this card to put N +1/+1 counters on a creature.
Renown: The first time it deals combat damage to a player, it gets N +1/+1 counters and becomes renowned.
Replicate: When you cast it, copy it for each time you paid its replicate cost.
Retrace: You may cast it from your graveyard by also discarding a land card.
Riot: It enters with your choice of a +1/+1 counter or haste.
Role: An Aura token. A creature keeps only the newest Role each player put on it.
Saddle: Tap any number of other creatures you control with total power N or more: the Mount is saddled until end of turn. Only when you could cast a sorcery.
Scavenge: Pay the cost and exile it from your graveyard to put +1/+1 counters equal to its power on a creature. Only when you could cast a sorcery.
Scry: Look at the top N cards of your library. Put any of them on the bottom and the rest back on top in any order.
Shadow: It can block and be blocked only by creatures with shadow.
Shield counter: If the permanent would be dealt damage or destroyed, remove a shield counter from it instead.
Shroud: It can’t be the target of any spell or ability, yours included.
Skulk: It can’t be blocked by creatures with greater power.
Soulbond: When it or another creature you control enters, you may pair the two. Both have the bonus for as long as you control both.
Spectacle: You may cast it for its spectacle cost if an opponent lost life this turn.
Splice: As you cast a spell of that kind, you may reveal this card and pay its splice cost to add its text to that spell.
Split second: While it’s on the stack, nobody can cast spells or use abilities other than mana abilities.
Spree: Choose one or more of the effects and pay the extra cost of each.
Squad: Pay this extra cost as many times as you like: that many token copies enter with it.
Start your engines!: Your speed starts at 1 and goes up once on each of your turns when an opponent loses life, up to 4.
Station: Tap another creature you control to put charge counters equal to its power on this, when you could cast a sorcery. It gains what is written beside each number once it has that many.
Storm: When you cast it, copy it for each spell cast before it this turn.
Stun counter: If the permanent would untap, remove a stun counter from it instead.
Sunburst: It enters with a counter for each color of mana spent to cast it.
Support: Put a +1/+1 counter on each of up to N target creatures.
Surge: You may cast it for its surge cost if you or a teammate cast another spell this turn.
Surveil: Look at the top N cards of your library. Put any of them into your graveyard and the rest back on top in any order.
Suspect: A suspected creature has menace and can’t block.
Suspend: Pay the suspend cost to exile it from your hand with N time counters. One goes at each of your upkeeps; after the last, you may cast it for free, and a creature has haste.
The Ring tempts you: Choose a creature as your Ring-bearer. Each time, the Ring gives it one more ability, up to four.
Time travel: For each suspended card you own and each permanent you control with a time counter, you may add or remove one.
Toxic: Players it deals combat damage to also get N poison counters.
Training: Whenever it attacks together with a creature of greater power, it gets a +1/+1 counter.
Transmute: Pay the cost and discard it to search your library for a card with the same mana value. Only when you could cast a sorcery.
Treasure: An artifact token with “{T}, sacrifice this: add one mana of any color.”
Tribute: As it enters, an opponent of your choice may put N +1/+1 counters on it.
Umbra armor: If the enchanted creature would be destroyed, remove all damage from it and destroy this Aura instead.
Undaunted: It costs {1} less to cast for each opponent.
Undying: When it dies without a +1/+1 counter on it, it comes back with one.
Unearth: Pay the cost to return it from your graveyard to the battlefield with haste, when you could cast a sorcery. It’s exiled at the next end step, or if it would leave.
Unleash: It may enter with a +1/+1 counter. It can’t block while it has one.
Vanishing: It enters with N time counters and loses one at each of your upkeeps. When the last goes, it’s sacrificed.
Venture into the dungeon: Enter the first room of a dungeon, or go on to the next room of yours.
Ward: Whenever it becomes the target of an opponent’s spell or ability, that is countered unless they pay the ward cost.
Warp: You may cast it from your hand for its warp cost. It’s exiled at the next end step, and you may cast it from exile on a later turn.
Waterbend: Your artifacts and creatures can help pay a waterbend cost: each one you tap pays for {1}.
Wither: It deals damage to creatures as -1/-1 counters.
`;
/** Words that only name what the same line of the card then says in full: to look up, never listed on a card's sheet. */
const LABELS = `
Adamant: Extra if you spent at least three mana of one color to cast it.
Addendum: Extra if you cast it during your own main phase.
Alliance: Something happens whenever another creature enters under your control.
Battalion: Something happens whenever it attacks with at least two other creatures.
Battlefront: It counts the opponents you attacked this turn.
Bloodrush: Pay and discard this card from your hand to give an attacking creature a boost.
Celebration: Extra once two or more nonland permanents have entered under your control this turn.
Channel: Pay and discard this card from your hand for an effect.
Chroma: It counts the mana symbols of one color in mana costs.
Cohort: Tap it and another untapped Ally you control for an effect.
Constellation: Something happens whenever an enchantment enters under your control.
Converge: It counts the colors of mana spent to cast it.
Corrupted: Extra while an opponent has three or more poison counters.
Council’s dilemma: Each player votes, and every vote counts.
Coven: Extra if you control three or more creatures with different powers.
Delirium: Extra while your graveyard has four or more card types among its cards.
Disappear: Extra if a permanent left the battlefield under your control this turn.
Domain: It counts the basic land types among your lands, up to five.
Eerie: Something happens whenever an enchantment enters under your control, or you fully unlock a Room.
Eminence: It works from the command zone too, not only on the battlefield.
Enrage: Something happens whenever this creature is dealt damage.
Fateful hour: Extra while you have 5 or less life.
Fathomless descent: It counts the permanent cards in your graveyard.
Federation: It counts the creature types among the creatures you control, Borg left out.
Ferocious: Extra if you control a creature with power 4 or greater.
Flurry: Something happens whenever you cast your second spell in a turn.
Formidable: Extra if your creatures have total power 8 or greater.
Grandeur: Discard another card with the same name for an effect.
Hellbent: Extra while you have no cards in hand.
Heroic: Something happens whenever you cast a spell that targets this creature.
Imprint: It exiles a card, and what it does depends on that card.
Infusion: Extra if you gained life this turn.
Inspired: Something happens whenever this creature becomes untapped.
Join forces: Each player may pay any amount of mana, and the effect is as large as all of it together.
Kinship: At your upkeep, look at your top card; if it shares a creature type with this one, you may reveal it for an effect.
Landfall: Something happens whenever a land enters under your control.
Lieutenant: Extra while you control your commander.
Magecraft: Something happens whenever you cast or copy an instant or sorcery.
Metalcraft: Extra while you control three or more artifacts.
Morbid: Extra if a creature died this turn.
Opus: Something happens whenever you cast an instant or sorcery, and more if five or more mana was spent on it.
Pack tactics: Something happens when it attacks, if the creatures you attacked with have total power 6 or greater.
Paradox: Something happens whenever you cast a spell from anywhere other than your hand.
Parley: Each player reveals the top card of their library, and the effect counts what was revealed.
Radiance: It also affects every other one that shares a color with its target.
Raid: Extra if you attacked this turn.
Rally: Something happens whenever this or another Ally enters under your control.
Renew: Pay and exile this card from your graveyard to put counters on a creature, when you could cast a sorcery.
Repartee: Something happens whenever you cast an instant or sorcery that targets a creature.
Revolt: Extra if a permanent left the battlefield under your control this turn.
Secret council: Each player votes in secret, then all votes are revealed.
Seek out: Something happens whenever you draw your second card in a turn.
Spell mastery: Extra if your graveyard has two or more instants or sorceries.
Strange new worlds: It counts the lands you control with different names.
Strive: It can have any number of targets, and costs more for each one beyond the first.
Survival: Something happens at the beginning of your second main phase if this creature is tapped.
Sweep: Return any number of one kind of land you control to your hand; the effect counts them.
Tempting offer: You get something, then each opponent may take the same; you get it again for each one who does.
Threshold: Extra while your graveyard has seven or more cards.
Undergrowth: It counts the creature cards in your graveyard.
Valiant: Something happens the first time each turn that you target this creature with a spell or ability.
Vivid: It counts the colors among the permanents you control.
Void: Extra if a nonland permanent left the battlefield this turn, or a spell was warped.
Will of the council: Each player votes, and only the choice with the most votes happens.
`;

/** `everyday`: known at any table, or explained by the card itself. */
export interface Word { name: string; text: string; everyday: boolean }
const read = (list: string, everyday: boolean): Word[] =>
  list.trim().split('\n').map((l) => { const k = l.indexOf(': '); return { name: l.slice(0, k), text: l.slice(k + 2), everyday }; });
export const WORDS: Word[] = [...read(EVERYDAY, true), ...read(LABELS, true), ...read(REST, false)].sort((a, b) => a.name.localeCompare(b.name));

/** How a word shows up on cards, where that is more than the word itself with an ending. */
const FORMS: Record<string, string> = {
  Landwalk: '(?:land|plains|island|swamp|mountain|forest|desert)walk',
  Landcycling: '(?:basic land|land|plains|island|swamp|mountain|forest)cycling',
  Cycling: '(?<![a-z])cycling',
  'City’s blessing': 'city[’\']s blessing',
  'Doctor’s companion': 'doctor[’\']s companion',
  'Commit a crime': 'commit(?:s|ted)? a crime',
  Descend: 'descended',
  Initiative: 'the initiative',
  Monarch: 'the monarch',
  Modified: 'modified',
  Historic: 'historic',
  Outlaw: 'outlaws?',
  Party: 'your party|full party',
  'Phase out': 'phases? out|phased out',
  Station: 'station(?= \\(|$)',
  Gift: 'gift an?|gift was promised',
  Role: 'role tokens?',
  Map: 'map tokens?', Junk: 'junk tokens?', Blood: 'blood tokens?', Lander: 'lander tokens?', Food: 'foods?', Powerstone: 'powerstones?',
  Suspect: 'suspect(?:s|ed)?',
  Prepared: 'prepared',
  'Start your engines!': 'start your engines!',
  'For Mirrodin!': 'for mirrodin!',
  Shadow: '(?<!the )shadow',
  Fight: 'fights?',
  Support: 'support \\d',
  Champion: 'champion an?',
  Splice: 'splice onto',
  Protection: 'protection from',
  Partner: 'partner(?! with)',
  Manifest: 'manifests?(?! dread)|manifested',
  Exploit: 'exploit',
  Echo: 'echo(?=[ —])',
  Storm: 'storm(?! )',
  Fuse: 'fuse',
};
const PLAIN = /[.*+?^${}()|[\]\\]/g;
const forms = new Map<string, RegExp>();
const form = (w: Word) => {
  let r = forms.get(w.name);
  if (!r) {
    const own = FORMS[w.name];
    // A word that ends in "!" has no word edge after it.
    r = new RegExp(`(?<![\\p{L}-])(?:${own ?? `${w.name.replace(PLAIN, '\\$&')}(?:e?s|e?d|ing|ting|d)?`})${/!$/.test(w.name) ? '' : '(?![\\p{L}-])'}`, 'iu');
    forms.set(w.name, r);
  }
  return r;
};

/** The less common words on a card that the card does not explain itself (in brackets on the same line). */
export function wordsOn(card: Card): Word[] {
  const names = [card.name, ...(card.faces ?? []).map((f) => f.name)].flatMap((n) => n.split(' // '));
  let text = card.faces?.some((f) => f.oracleText) ? card.faces.map((f) => f.oracleText ?? '').join('\n') : card.oracleText ?? '';
  for (const n of names) text = text.split(n).join('~').split(n.split(',')[0]).join('~');
  const lines = text.split('\n');
  return WORDS.filter((w) => {
    if (w.everyday) return false;
    const re = form(w);
    let on = false;
    for (const l of lines) {
      const said = l.replace(/\([^)]*\)/g, ' ');
      if (!re.test(said)) continue;
      on = true;
      // Explained right here: nothing to add.
      if (/\([^)]{12,}\)/.test(l.slice(l.search(re)))) return false;
    }
    return on;
  });
}

/** Words by name, the closest first; a few letters are enough. */
export const findWords = (q: string): Word[] => {
  const t = q.trim().toLowerCase().replace(/’/g, "'");
  if (!t) return [];
  const name = (w: Word) => w.name.toLowerCase().replace(/’/g, "'");
  const rank = (w: Word) => (name(w) === t ? 0 : name(w).startsWith(t) ? 1 : name(w).split(/[ -]/).some((p) => p.startsWith(t)) ? 2 : 9);
  return WORDS.filter((w) => rank(w) < 9).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
};
