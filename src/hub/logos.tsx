import type { ReactElement } from 'react';
import type { Section } from './sections';

/**
 * One logo per section, in the style of the app logo: a dark grey shape behind
 * a cyan one, with black for details. Magic keeps the original two-card logo;
 * the hub itself has its own (`HubLogo`).
 */
const GREY = '#3a3a3a';
const CYAN = '#00e5ff';
const INK = '#000';

/** Two cards. */
function Magic() {
  return <>
    <rect x="15" y="15.5" width="22" height="31" rx="3.5" fill={GREY} transform="rotate(-12 26 31)" />
    <rect x="27" y="17.5" width="22" height="31" rx="3.5" fill={CYAN} transform="rotate(8 38 33)" />
  </>;
}

/** A sword behind a game controller (sticks, d-pad, face buttons). */
const PAD = 'M15 0h26c6.4 0 11 5.6 10 11.9l-2 12a5.4 5.4 0 0 1-9.5 2.5L35 21H21l-4.5 5.4A5.4 5.4 0 0 1 7 23.9l-2-12C4 5.6 8.6 0 15 0Z';
function Games() {
  return <>
    <g transform="translate(30 32) rotate(-135) scale(1.22)" fill={GREY}>
      <path d="M-3.6 6V-21L0 -27.5 3.6 -21V6Z" />
      <rect x="-11" y="5" width="22" height="4.6" rx="2.3" />
      <rect x="-2.4" y="9" width="4.8" height="10" rx="1.6" />
      <circle cy="21.5" r="3.4" />
    </g>
    <path d="M0 -20V4" transform="translate(30 32) rotate(-135) scale(1.22)" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
    <g transform="translate(8 33)">
      <path d={PAD} fill={CYAN} />
      <path d="M14.5 7.5v8M10.5 11.5h8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="41" cy="7.6" r="2" fill={INK} />
      <circle cx="41" cy="15.4" r="2" fill={INK} />
      <circle cx="37.1" cy="11.5" r="2" fill={INK} />
      <circle cx="44.9" cy="11.5" r="2" fill={INK} />
      <circle cx="21.5" cy="19" r="3.4" fill={INK} />
      <circle cx="34.5" cy="19" r="3.4" fill={INK} />
      <circle cx="21.5" cy="19" r="1.3" fill={CYAN} />
      <circle cx="34.5" cy="19" r="1.3" fill={CYAN} />
    </g>
  </>;
}

/** A running shoe behind a dumbbell. */
function Health() {
  return <>
    <path d="M5 30V15.5Q5 11 9.5 11H15Q17 17.5 23.5 17.5H27L39 22.5Q51 25 52.5 31.5V33Q52.5 36 49.5 36H8Q5 36 5 33Z" fill={GREY} />
    <path d="M5 31.5H52.5" stroke={INK} strokeWidth="2" />
    <path d="M26 17.5l-2.5 5M31 19.6l-2.5 5M36 21.6l-2.5 5" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
    <g transform="rotate(-22 40 45)" fill={CYAN}>
      <rect x="25" y="42.5" width="30" height="5" rx="2.5" />
      <rect x="19" y="35" width="7.5" height="20" rx="2.8" />
      <rect x="53.5" y="35" width="7.5" height="20" rx="2.8" />
      <rect x="14.5" y="38.5" width="5" height="13" rx="2.3" />
      <rect x="60.5" y="38.5" width="5" height="13" rx="2.3" />
    </g>
  </>;
}

/** A hockey puck (the Sharks) behind an American football (the Bears). */
function Sports() {
  return <>
    <g transform="rotate(-10 22 20)">
      <path d="M4 17v9a18 7 0 0 0 36 0v-9Z" fill={GREY} />
      <ellipse cx="22" cy="17" rx="18" ry="7" fill={GREY} />
      <ellipse cx="22" cy="17" rx="18" ry="7" fill="none" stroke={INK} strokeWidth="1.6" />
      <path d="M4.6 21.5a18 7 0 0 0 34.8 0" fill="none" stroke={INK} strokeWidth="1.2" strokeDasharray="2.2 2.2" />
    </g>
    <g transform="translate(38 40) rotate(-35)">
      <path d="M-23 0C-16 -14.5 16 -14.5 23 0C16 14.5 -16 14.5 -23 0Z" fill={CYAN} />
      <path d="M-15.5 -8.2Q-13.2 0 -15.5 8.2M15.5 -8.2Q13.2 0 15.5 8.2" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M-7.5 0H7.5M-5 -3V3M-1.7 -3V3M1.7 -3V3M5 -3V3" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
    </g>
  </>;
}

/** A speech bubble (say it) behind a calendar page. */
function Calendar() {
  return <>
    <path d="M10 6h26a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H22l-8 7v-7h-4a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6Z" fill={GREY} />
    <path d="M13 15.5h20M13 22.5h13" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
    <g transform="translate(22 20)">
      <rect x="0" y="4" width="38" height="36" rx="6" fill={CYAN} />
      <rect x="0" y="4" width="38" height="10" rx="6" fill={CYAN} />
      <path d="M0 14H38" stroke={INK} strokeWidth="2.4" />
      <rect x="9" y="0" width="4.4" height="9" rx="2.2" fill={INK} />
      <rect x="24.6" y="0" width="4.4" height="9" rx="2.2" fill={INK} />
      <rect x="6" y="19" width="6" height="5.4" rx="1.4" fill={INK} />
      <rect x="16" y="19" width="6" height="5.4" rx="1.4" fill={INK} />
      <rect x="26" y="19" width="6" height="5.4" rx="1.4" fill={INK} />
      <rect x="6" y="29" width="6" height="5.4" rx="1.4" fill={INK} />
      <rect x="16" y="29" width="6" height="5.4" rx="1.4" fill={INK} />
    </g>
  </>;
}

const LOGOS: Record<Section['id'], () => ReactElement> = { magic: Magic, games: Games, health: Health, sports: Sports, calendar: Calendar };

export function SectionLogo({ id, size = 40, className }: { id: Section['id']; size?: number; className?: string }) {
  const L = LOGOS[id];
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <L />
    </svg>
  );
}

/**
 * The hub's own logo, for the app as a whole (a collection of interests): a
 * grid of tiles, like the home screen, with a cyan star in front. Kept in step
 * with public/favicon.svg and the PNG icons.
 */
function HubMark() {
  return <>
    <g transform="rotate(-10 27 27)" fill={GREY}>
      <rect x="8" y="8" width="17" height="17" rx="4" />
      <rect x="29" y="8" width="17" height="17" rx="4" />
      <rect x="8" y="29" width="17" height="17" rx="4" />
      <rect x="29" y="29" width="17" height="17" rx="4" />
    </g>
    <path
      d="M42 25.5l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L42 49.1l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5Z"
      fill={CYAN} stroke={INK} strokeWidth="3" strokeLinejoin="round" paintOrder="stroke" />
  </>;
}

export function HubLogo({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <HubMark />
    </svg>
  );
}
