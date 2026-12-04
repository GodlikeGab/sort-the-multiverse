import type { ReactElement } from 'react';
import type { Section } from './sections';

/**
 * One logo per section, in the style of the app logo: a dark grey shape behind
 * a cyan one, tilted apart. Magic uses the app logo itself.
 */
const GREY = '#3a3a3a';
const CYAN = '#00e5ff';
const INK = '#000';

function Magic() {
  return <>
    <rect x="15" y="15.5" width="22" height="31" rx="3.5" fill={GREY} transform="rotate(-12 26 31)" />
    <rect x="27" y="17.5" width="22" height="31" rx="3.5" fill={CYAN} transform="rotate(8 38 33)" />
  </>;
}

/** A game controller: body, grips, d-pad and two buttons. */
const PAD = 'M17 22h30c6.6 0 11.6 5.9 10.5 12.4l-2.2 12.2a5.6 5.6 0 0 1-9.8 2.6L41 44H23l-4.5 5.2a5.6 5.6 0 0 1-9.8-2.6L6.5 34.4C5.4 27.9 10.4 22 17 22Z';
function Games() {
  return <>
    <path d={PAD} fill={GREY} transform="rotate(-12 32 34) translate(-3 -6)" />
    <g transform="rotate(7 32 36) translate(1 2)">
      <path d={PAD} fill={CYAN} />
      <path d="M17.5 29v9M13 33.5h9" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="43" cy="30.5" r="2.6" fill={INK} />
      <circle cx="48.5" cy="36" r="2.6" fill={INK} />
    </g>
  </>;
}

/** A dumbbell in front of a weight plate. */
function Health() {
  return <>
    <circle cx="26" cy="27" r="16" fill={GREY} />
    <circle cx="26" cy="27" r="4.5" fill={INK} />
    <g transform="rotate(-28 36 38)">
      <rect x="20" y="35.5" width="32" height="5" rx="2.5" fill={CYAN} />
      <rect x="13" y="27" width="8" height="22" rx="3" fill={CYAN} />
      <rect x="51" y="27" width="8" height="22" rx="3" fill={CYAN} />
      <rect x="8" y="31" width="5" height="14" rx="2.5" fill={CYAN} />
      <rect x="59" y="31" width="5" height="14" rx="2.5" fill={CYAN} />
    </g>
  </>;
}

/** A football behind a basketball. */
function Sports() {
  return <>
    <g transform="rotate(-35 22 23)">
      <ellipse cx="22" cy="23" rx="18" ry="11" fill={GREY} />
      <path d="M13 23h12M16 20v6M19.5 20v6M23 20v6" stroke={INK} strokeWidth="2" strokeLinecap="round" />
    </g>
    <circle cx="42" cy="42" r="15" fill={CYAN} />
    <g fill="none" stroke={INK} strokeWidth="2.4">
      <path d="M27 42h30M42 27v30" />
      <path d="M31.5 31.5c4.5 3.5 4.5 17.5 0 21M52.5 31.5c-4.5 3.5-4.5 17.5 0 21" />
    </g>
  </>;
}

const LOGOS: Record<Section['id'], () => ReactElement> = { magic: Magic, games: Games, health: Health, sports: Sports };

export function SectionLogo({ id, size = 40, className }: { id: Section['id']; size?: number; className?: string }) {
  const L = LOGOS[id];
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <L />
    </svg>
  );
}
