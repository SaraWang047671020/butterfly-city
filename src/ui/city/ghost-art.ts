// The drawn ghosts of night-ghosts (approved Design_Proposal 2026-11-30, section 5 "The ghosts, drawn"). One source for
// the 3D city (sprites drawn from these SVGs) and the dialogs. Every figure is a standalone SVG string with its own
// gradient ids (prefixed), so several can sit in one document. Shapes, not colour alone, tell the kinds apart.

export type FigureId =
  | 'model'
  | 'mission'
  | 'memory'
  | 'passenger'
  | 'fog'
  | 'dog'
  | 'shopkeeper'
  | 'saucer'
  | 'wind'
  | 'patrol'
  | 'lamp'
  | 'rumour'
  | 'shadow'
  | 'redhouse'
  | 'projectionist'
  | 'oldwoman'
  | 'wanderer'
  | 'hillman'
  | 'neighbour'
  /** city-memory: a resident not in the database (the night marker of an Anomaly at absence or later). */
  | 'record';

/** The figure of each Kind A or B place of the Scene_Database (ids of scenes.json). */
export const SCENE_FIGURE: Readonly<Record<string, FigureId>> = {
  '5.1': 'saucer',
  '5.2': 'passenger',
  '5.3.4': 'wind',
  '5.3.6': 'dog',
  '5.3.7': 'patrol',
  '5.3.13': 'lamp',
  '5.3.19': 'rumour',
  '5.3.20': 'shadow',
  '5.3.21': 'redhouse',
  '5.3.22': 'projectionist',
  '5.3.23': 'oldwoman',
  '5.3.24': 'fog',
  '5.3.25': 'wanderer',
  '4.3': 'shopkeeper',
  '4.5': 'hillman',
  '4.6': 'neighbour',
};

/** Width and height of each drawing's viewBox. */
export const FIGURE_SIZE: Readonly<Record<FigureId, readonly [number, number]>> = {
  model: [60, 84],
  mission: [64, 112],
  memory: [40, 100],
  passenger: [60, 104],
  fog: [100, 60],
  dog: [80, 70],
  shopkeeper: [60, 104],
  saucer: [90, 64],
  wind: [90, 70],
  patrol: [60, 104],
  lamp: [50, 70],
  rumour: [80, 76],
  shadow: [70, 84],
  redhouse: [64, 90],
  projectionist: [70, 104],
  oldwoman: [60, 100],
  wanderer: [70, 104],
  hillman: [64, 104],
  neighbour: [60, 104],
  record: [40, 100],
};

const glow = (p: string, sd = 2.2) =>
  `<filter id="${p}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const fade = (p: string, id: string, top: string, mid: string, a0 = 0.9, a1 = 0.55) =>
  `<linearGradient id="${p}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}" stop-opacity="${a0}"/><stop offset=".6" stop-color="${mid}" stop-opacity="${a1}"/><stop offset="1" stop-color="${mid}" stop-opacity="0"/></linearGradient>`;
/** A robed body that fades towards the ground (used by the person-like figures). */
const body = (fill: string) => `<path d="M30 35c-10 0-15 6-16 14l-3 30q9 22 19 24 10-2 19-24l-3-30c-1-8-6-14-16-14Z" fill="${fill}"/>`;
const calmEyes = (y: number, c: string) =>
  `<path d="M25.5 ${y}q2 1.4 4 0M30.5 ${y}q2 1.4 4 0" stroke="${c}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
const dotEyes = (x1: number, x2: number, y: number, c: string, r = 2.6) =>
  `<ellipse cx="${x1}" cy="${y}" rx="${r}" ry="${r * 1.3}" fill="${c}"/><ellipse cx="${x2}" cy="${y}" rx="${r}" ry="${r * 1.3}" fill="${c}"/>`;

function inner(id: FigureId, p: string): string {
  switch (id) {
    case 'model':
      return `<defs>${glow(p)}<radialGradient id="${p}f" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".97"/><stop offset=".55" stop-color="#dfe6ff" stop-opacity=".85"/><stop offset="1" stop-color="#a9b8f5" stop-opacity=".35"/></radialGradient></defs>
<ellipse cx="30" cy="80" rx="15" ry="2.5" fill="#000" opacity=".25"/>
<g filter="url(#${p}g)"><path d="M30 4C15 4 8 17 8 32V64q3 9 7.5 2.5T23 69t7 3 7-3 7.5-2.5T52 64V32C52 17 45 4 30 4Z" fill="url(#${p}f)"/><path d="M9 40q-6 4-4 10 4-3 5-4M51 40q6 4 4 10-4-3-5-4" fill="#dfe6ff" opacity=".8"/></g>
${dotEyes(23, 37, 30, '#1e2550', 3.2)}<circle cx="24" cy="28.6" r="1" fill="#fff"/><circle cx="38" cy="28.6" r="1" fill="#fff"/>
<ellipse cx="18" cy="37" rx="3" ry="1.6" fill="#ffb7c8" opacity=".45"/><ellipse cx="42" cy="37" rx="3" ry="1.6" fill="#ffb7c8" opacity=".45"/>
<path d="M27 39q3 2.6 6 0" stroke="#1e2550" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/>`;
    case 'mission':
      return `<defs>${glow(p)}<radialGradient id="${p}l" cx="45%" cy="42%" r="62%"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".3" stop-color="#ff9b4a"/><stop offset=".7" stop-color="#e2432b"/><stop offset="1" stop-color="#a51f1a"/></radialGradient>
<radialGradient id="${p}h" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<linearGradient id="${p}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3f7a"/><stop offset=".55" stop-color="#262a58" stop-opacity=".95"/><stop offset="1" stop-color="#1b1e44" stop-opacity="0"/></linearGradient></defs>
<circle cx="32" cy="30" r="31" fill="url(#${p}h)"/>
<path d="M32 50c-10 0-16 5-18 14l-7 20q6-2 9 2l-3 20q5-4 9-1 4-5 10-3 6-2 10 3 4-3 9 1l-3-20q3-4 9-2l-7-20c-2-9-8-14-18-14Z" fill="url(#${p}r)"/>
<path d="M24 58q8 5 16 0" stroke="#ffb347" stroke-opacity=".45" stroke-width="1.1" fill="none"/>
<path d="M30.5 2h3v6h-3Z" fill="#7a4a1c"/><rect x="23" y="7" width="18" height="5" rx="1.5" fill="#d9a441"/>
<path d="M22 12h20c6 4 8 10 8 17s-2 13-8 17H22c-6-4-8-10-8-17s2-13 8-17Z" fill="url(#${p}l)" filter="url(#${p}g)"/>
<g stroke="#7d1712" stroke-opacity=".45" stroke-width=".8" fill="none"><path d="M32 12v34M25 12.5q-5 16.5 0 33M39 12.5q5 16.5 0 33M19 15q-6 14 0 28M45 15q6 14 0 28"/></g>
<path d="M24.5 26.5q3-3.6 6 0q-3 1.6-6 0ZM33.5 26.5q3-3.6 6 0q-3 1.6-6 0Z" fill="#fff1b8"/>
<path d="M28 34q4 2.6 8 0" stroke="#fff1b8" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".9"/>
<rect x="23" y="45" width="18" height="5" rx="1.5" fill="#d9a441"/>
<path d="M41 50q2 6 0 13M41 63l-2 6M41 63l2 6" stroke="#d6312a" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    case 'memory':
      return `<defs>${fade(p, 'm', '#f3e8cc', '#e8dcc0', 0.7, 0.35)}</defs>
<circle cx="20" cy="15" r="8" fill="url(#${p}m)"/><path d="M20 25c-8 0-12 5-13 12L5 70q3 18 15 28 12-10 15-28l-2-33c-1-7-5-12-13-12Z" fill="url(#${p}m)"/>`;
    case 'record':
      return `<defs>${fade(p, 'r', '#c9b8ff', '#9c8bd6', 0.55, 0.25)}</defs>
<circle cx="20" cy="15" r="8" fill="url(#${p}r)" stroke="#c9b8ff" stroke-width="1.2" stroke-dasharray="3 2"/>
<path d="M20 25c-8 0-12 5-13 12L5 70q3 18 15 28 12-10 15-28l-2-33c-1-7-5-12-13-12Z" fill="url(#${p}r)" stroke="#c9b8ff" stroke-width="1.2" stroke-dasharray="3 2" stroke-opacity=".8"/>
<text x="20" y="58" text-anchor="middle" font-size="9" fill="#e9e1ff" font-family="monospace">404</text>`;
    case 'passenger':
      return `<defs>${glow(p)}${fade(p, 't', '#d8fbf6', '#8fe3d8')}</defs>
<g filter="url(#${p}g)"><path d="M23 12c-6 2-8 9-7 15l-2 16q5 2 8-2l2-14h12l2 14q3 4 8 2l-2-16c1-6-1-13-7-15-5-1.5-9-1.5-14 0Z" fill="#2c3b66" opacity=".85"/>
<ellipse cx="30" cy="22" rx="8.5" ry="10" fill="url(#${p}t)"/>${body(`url(#${p}t)`)}
<path d="M42 44q8-10 9-24" stroke="#c8f6f0" stroke-opacity=".85" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="51.5" cy="18.5" r="3" fill="#d8fbf6" opacity=".9"/></g>
${calmEyes(22.5, '#24405a')}`;
    case 'fog':
      return `<defs>${glow(p)}<radialGradient id="${p}f" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#eef0ff" stop-opacity=".9"/><stop offset=".7" stop-color="#c3c8e8" stop-opacity=".55"/><stop offset="1" stop-color="#a4abd6" stop-opacity="0"/></radialGradient></defs>
<path d="M14 44c-8 0-11-10-4-14-2-10 10-16 17-10 3-9 18-12 24-3 7-6 20-2 20 8 9-1 16 9 9 16 4 6-1 12-8 11H20c-3 0-5-3-6-8Z" fill="url(#${p}f)" filter="url(#${p}g)"/>
${dotEyes(42, 57, 34, '#3c4372')}<path d="M46 42q3.5 2 7 0" stroke="#3c4372" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".6"/>`;
    case 'dog':
      return `<defs>${glow(p)}</defs><ellipse cx="40" cy="64" rx="26" ry="3" fill="#000" opacity=".3"/>
<g filter="url(#${p}g)"><path d="M20 62c-2-12 1-24 9-30l-3-12q-1-6 4-7l5 6h8l5-6q5 1 4 7l-3 12c8 6 11 18 9 30-6 1-10-1-12-4-3 2-11 2-14 0-2 3-6 5-12 4Z" fill="#20222e" stroke="#ffd27a" stroke-opacity=".55" stroke-width="1.4"/>
<path d="M58 56q12-2 12-14" stroke="#20222e" stroke-width="5" fill="none" stroke-linecap="round"/></g>
<path d="M30 36q10 6 20 0l-1 4q-9 5-18 0Z" fill="#c8312b"/><circle cx="40" cy="41" r="2.4" fill="#ffd27a"/>
<ellipse cx="34" cy="25" rx="2.2" ry="2.6" fill="#ffd27a"/><ellipse cx="46" cy="25" rx="2.2" ry="2.6" fill="#ffd27a"/><ellipse cx="40" cy="31" rx="2.4" ry="1.6" fill="#0d0e14"/>`;
    case 'shopkeeper':
      return `<defs>${glow(p)}${fade(p, 's', '#f1dcb4', '#cfa979')}</defs>
<g filter="url(#${p}g)"><path d="M19 14q11-9 22 0l1 4H18Z" fill="#7d6243" opacity=".85"/><ellipse cx="30" cy="24" rx="9" ry="10" fill="url(#${p}s)"/>${body(`url(#${p}s)`)}
<path d="M22 44h16v26q-8 4-16 0Z" fill="#8a6a45" opacity=".45"/><rect x="36" y="52" width="14" height="10" rx="2" fill="#6f5638" opacity=".8"/>
<circle cx="40" cy="57" r="2.6" fill="#f1dcb4" opacity=".8"/><path d="M44 55h4M44 58h4" stroke="#f1dcb4" stroke-opacity=".7" stroke-width="1"/><path d="M48 52l3-6" stroke="#6f5638" stroke-width="1.2"/></g>
${calmEyes(24, '#5a4129')}<path d="M26 29q4 2.4 8 0" stroke="#5a4129" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
    case 'saucer':
      return `<defs>${glow(p)}<linearGradient id="${p}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f3ff"/><stop offset="1" stop-color="#8fb4e8"/></linearGradient></defs>
<path d="M28 30q17-26 34 0Z" fill="#bfe8ff" opacity=".75" filter="url(#${p}g)"/>
<ellipse cx="45" cy="34" rx="40" ry="11" fill="url(#${p}d)" filter="url(#${p}g)"/>
${[17, 31, 45, 59, 73].map((x) => `<circle cx="${x}" cy="35" r="2.2" fill="#ffe28a"/>`).join('')}
${dotEyes(40, 50, 22, '#27406b', 2.2)}<path d="M20 46l-4 14M45 46v16M70 46l4 14" stroke="#bfe8ff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>`;
    case 'wind':
      return `<defs>${glow(p, 1.6)}</defs><g fill="none" stroke-linecap="round" filter="url(#${p}g)">
<path d="M8 30q22-14 44-2t32-6" stroke="#bff5e6" stroke-opacity=".85" stroke-width="6"/>
<path d="M14 44q20-10 40 0t28-2" stroke="#9fe6d2" stroke-opacity=".6" stroke-width="4"/>
<path d="M22 56q14-6 30 0" stroke="#9fe6d2" stroke-opacity=".4" stroke-width="3"/><path d="M70 18q10 2 8 12" stroke="#bff5e6" stroke-opacity=".7" stroke-width="3"/></g>
${dotEyes(40, 50, 30, '#2d5a52', 2.2)}`;
    case 'patrol':
      return `<defs>${glow(p)}${fade(p, 'w', '#f4f1ea', '#c9c3b5')}</defs>
<g filter="url(#${p}g)"><path d="M20 15q10-7 20 0" stroke="#2b2b33" stroke-width="5" fill="none"/><ellipse cx="30" cy="22" rx="8.5" ry="9.5" fill="url(#${p}w)"/>${body(`url(#${p}w)`)}
<path d="M14 58q-6 6-4 14" stroke="#9aa3b5" stroke-width="1.6" stroke-dasharray="3 2" fill="none"/>
<path d="M44 50l8 4" stroke="#c9c3b5" stroke-width="3" stroke-linecap="round"/><path d="M52 44v4" stroke="#7a4a1c" stroke-width="1.2"/>
<ellipse cx="52" cy="58" rx="5" ry="7" fill="#fff4c9" opacity=".95"/><path d="M47 52h10M47 64h10" stroke="#d9a441" stroke-width="1.6"/></g>
${calmEyes(22.5, '#3b3b46')}`;
    case 'lamp':
      return `<defs>${glow(p, 3)}<radialGradient id="${p}f" cx="50%" cy="60%" r="60%"><stop offset="0" stop-color="#fff7d6"/><stop offset=".5" stop-color="#ffcf6b"/><stop offset="1" stop-color="#ff8a3c" stop-opacity=".2"/></radialGradient></defs>
<path d="M25 6q12 14 8 28q-2 8-8 8t-8-8q-4-14 8-28Z" fill="url(#${p}f)" filter="url(#${p}g)"/>
${dotEyes(22, 28, 30, '#7a3b12', 1.6)}<path d="M23 35q2 1.4 4 0" stroke="#7a3b12" stroke-width="1" fill="none"/>
<path d="M10 46h30l-4 8H14Z" fill="#8a6a45"/><path d="M8 46h34" stroke="#c9a46a" stroke-width="2"/><ellipse cx="25" cy="62" rx="14" ry="3" fill="#000" opacity=".25"/>`;
    case 'rumour':
      return `<defs>${glow(p)}<linearGradient id="${p}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f1ff" stop-opacity=".95"/><stop offset="1" stop-color="#c7b8f0" stop-opacity=".6"/></linearGradient></defs>
<g filter="url(#${p}g)"><path d="M10 10h60q6 0 6 6v30q0 6-6 6H38l-14 14 2-14H10q-6 0-6-6V16q0-6 6-6Z" fill="url(#${p}b)"/></g>
${dotEyes(32, 48, 28, '#3a2f63', 2.8)}<path d="M36 38q4 3 8 0" stroke="#3a2f63" stroke-width="1.4" fill="none" stroke-linecap="round"/>
<circle cx="64" cy="18" r="2" fill="#a48ee0"/><circle cx="58" cy="18" r="2" fill="#a48ee0"/><circle cx="52" cy="18" r="2" fill="#a48ee0"/>`;
    case 'shadow':
      return `<defs>${glow(p, 3)}<radialGradient id="${p}s" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#2a2d45" stop-opacity=".95"/><stop offset=".7" stop-color="#171a2e" stop-opacity=".8"/><stop offset="1" stop-color="#0b0d1a" stop-opacity="0"/></radialGradient></defs>
<path d="M35 6C18 6 10 20 10 36v30q6 14 25 16 19-2 25-16V36C60 20 52 6 35 6Z" fill="url(#${p}s)" filter="url(#${p}g)"/>
<ellipse cx="28" cy="34" rx="3" ry="4" fill="#cfd4ff" opacity=".9"/><ellipse cx="42" cy="34" rx="3" ry="4" fill="#cfd4ff" opacity=".9"/>`;
    case 'redhouse':
      return `<defs>${glow(p)}${fade(p, 'r', '#ffd1c4', '#e08a72')}</defs>
<g filter="url(#${p}g)"><path d="M20 4h24l8 8v6H12v-6Z" fill="#b5462e"/><path d="M24 8h16" stroke="#f3c7a0" stroke-width="1.2"/>
<path d="M32 18C18 18 12 28 12 40V72q4 8 8 2t6 2 6 4 6-4 6-2 8-2V40c0-12-6-22-20-22Z" fill="url(#${p}r)"/></g>
${dotEyes(26, 38, 38, '#6b1f12', 2.6)}<path d="M29 47q3 2 6 0" stroke="#6b1f12" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
    case 'projectionist':
      return `<defs>${glow(p)}${fade(p, 'p', '#e7ecf5', '#a9b4c8')}<radialGradient id="${p}beam" cx="0%" cy="50%" r="100%"><stop offset="0" stop-color="#fff6c9" stop-opacity=".7"/><stop offset="1" stop-color="#fff6c9" stop-opacity="0"/></radialGradient></defs>
<path d="M44 30L70 14v34Z" fill="url(#${p}beam)"/>
<g filter="url(#${p}g)"><path d="M21 13h18l-2 5H23Z" fill="#3b3f52"/><ellipse cx="30" cy="22" rx="8.5" ry="9.5" fill="url(#${p}p)"/>${body(`url(#${p}p)`)}
<circle cx="18" cy="56" r="9" fill="none" stroke="#3b3f52" stroke-width="2.4"/><circle cx="18" cy="56" r="2" fill="#3b3f52"/>
${[0, 72, 144, 216, 288].map((a) => `<circle cx="${18 + 5 * Math.cos((a * Math.PI) / 180)}" cy="${56 + 5 * Math.sin((a * Math.PI) / 180)}" r="1.6" fill="#3b3f52"/>`).join('')}</g>
${calmEyes(22.5, '#3b3f52')}`;
    case 'oldwoman':
      return `<defs>${glow(p)}${fade(p, 'o', '#eef2f0', '#b7c4c0')}</defs>
<g filter="url(#${p}g)"><path d="M18 22q0-14 13-14t13 14l-2 10H20Z" fill="#6c6f86" opacity=".85"/><ellipse cx="31" cy="24" rx="8" ry="9" fill="url(#${p}o)"/>
<path d="M31 34c-10 0-15 7-17 15l-4 28q9 20 20 22 11-2 20-22l-4-28c-2-8-6-15-15-15Z" fill="url(#${p}o)"/>
<path d="M46 52l6 30" stroke="#8a7a62" stroke-width="2.2" stroke-linecap="round"/></g>
<path d="M26.5 24q2 1.4 4 0M31.5 24q2 1.4 4 0" stroke="#4b4f60" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M28 29q3 1.8 6 0" stroke="#4b4f60" stroke-width="1" fill="none"/>`;
    case 'wanderer':
      return `<defs>${glow(p)}${fade(p, 'v', '#e2f2ff', '#9cc6e8')}</defs>
<g filter="url(#${p}g)"><ellipse cx="34" cy="22" rx="8.5" ry="9.5" fill="url(#${p}v)"/><path d="M34 35c-10 0-15 6-16 14l-3 30q9 22 19 24 10-2 19-24l-3-30c-1-8-6-14-16-14Z" fill="url(#${p}v)"/>
<path d="M28 33q14 2 22-4 10-4 18 2-8 0-14 6-6 4-16 2" fill="#5aa0d8" opacity=".75"/></g>
<path d="M29.5 22.5q2 1.4 4 0M34.5 22.5q2 1.4 4 0" stroke="#2c4d6b" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
    case 'hillman':
      return `<defs>${glow(p)}${fade(p, 'h', '#f1dcb4', '#cfa979')}</defs>
<g filter="url(#${p}g)"><ellipse cx="30" cy="22" rx="9" ry="10" fill="url(#${p}h)"/>${body(`url(#${p}h)`)}
<path d="M48 48l6 40" stroke="#6f5638" stroke-width="2.6" stroke-linecap="round"/><path d="M44 48q6-4 8 2" stroke="#6f5638" stroke-width="2.4" fill="none"/>
<rect x="14" y="60" width="10" height="7" fill="#8a6a45" opacity=".7"/><rect x="16" y="54" width="8" height="6" fill="#8a6a45" opacity=".55"/></g>
${calmEyes(22, '#5a4129')}<path d="M24 28q6 4 12 0" stroke="#f1dcb4" stroke-opacity=".6" stroke-width="2" fill="none"/>`;
    case 'neighbour':
      return `<defs>${glow(p)}${fade(p, 'n', '#f1dcb4', '#cfa979')}</defs>
<g filter="url(#${p}g)"><path d="M21 18q0-10 9-10t9 10q0 4-2 6H23q-2-2-2-6Z" fill="#7d6243" opacity=".8"/><ellipse cx="30" cy="22" rx="8.5" ry="9.5" fill="url(#${p}n)"/>${body(`url(#${p}n)`)}
<path d="M40 50l12-8q2 6-2 12Z" fill="#c9a46a" opacity=".85"/><path d="M41 50l9-4M42 51l9-1M42 52l8 2" stroke="#8a6a45" stroke-width=".8"/></g>
${calmEyes(22.5, '#5a4129')}<path d="M27 28q3 1.8 6 0" stroke="#5a4129" stroke-width="1" fill="none"/>`;
  }
}

/** The standalone SVG of a figure; `prefix` keeps its gradient ids unique in a document. */
export function figureSvg(id: FigureId, prefix = `f-${id}-`): string {
  const [w, h] = FIGURE_SIZE[id];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${inner(id, prefix)}</svg>`;
}

let counter = 0;
/** An inline SVG element of a figure at a height (decorative: hidden from assistive technology). */
export function figureElement(doc: Document, id: FigureId, height: number): HTMLElement {
  const [w, h] = FIGURE_SIZE[id];
  const span = doc.createElement('span');
  span.className = 'night-figure';
  span.setAttribute('aria-hidden', 'true');
  counter += 1;
  span.innerHTML = figureSvg(id, `n${counter}-`);
  const svg = span.firstElementChild as SVGElement | null;
  svg?.setAttribute('width', String(Math.round((w / h) * height)));
  svg?.setAttribute('height', String(height));
  return span;
}
