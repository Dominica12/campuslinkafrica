import { C } from './palette';
const s = { stroke: C.line, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const V = (p: { children: React.ReactNode; vb?: string }) => <svg viewBox={p.vb ?? '0 0 160 100'} fill="none" focusable="false">{p.children}</svg>;
const Ground = () => <ellipse cx="80" cy="92" rx="70" ry="6" fill={C.soft} />;

export const CampusArt = () => <V><Ground />
  <path d="M40 88V48l40-20 40 20v40Z" fill={C.paper} {...s} /><path d="M34 50l46-24 46 24" {...s} fill="none" />
  <rect x="72" y="62" width="16" height="26" rx="2" fill={C.green} />
  {[50, 100].map(x => <rect key={x} x={x} y="56" width="10" height="10" rx="1" fill={C.blue} />)}
  <path d="M80 4a9 9 0 0 1 9 9c0 7-9 15-9 15s-9-8-9-15a9 9 0 0 1 9-9Z" fill={C.gold} {...s} /><circle cx="80" cy="13" r="3" fill={C.paper} />
  <circle cx="22" cy="66" r="6" fill={C.gold} /><path d="M14 88v-8a8 8 0 0 1 16 0v8" fill={C.green} />
  <circle cx="138" cy="66" r="6" fill={C.blue} /><path d="M130 88v-8a8 8 0 0 1 16 0v8" fill={C.gold} />
</V>;

export const StoreArt = () => <V><Ground />
  <rect x="34" y="22" width="70" height="46" rx="4" fill={C.paper} {...s} /><path d="M24 74h90l-6 8H30Z" fill={C.green} />
  <rect x="42" y="30" width="30" height="5" rx="2" fill={C.blue} />
  {[42, 52, 62].map(y => <g key={y}><circle cx="46" cy={y} r="3" fill={y === 52 ? C.gold : C.soft} /><rect x="53" y={y - 2} width="34" height="4" rx="2" fill={C.soft} /></g>)}
  <rect x="116" y="70" width="34" height="8" rx="2" fill={C.blue} /><rect x="120" y="62" width="28" height="8" rx="2" fill={C.gold} /><rect x="114" y="54" width="32" height="8" rx="2" fill={C.green} />
</V>;

export const BookletArt = () => <V><Ground />
  <path d="M80 30c-14-8-34-8-50-4v58c16-4 36-4 50 4Z" fill={C.paper} {...s} /><path d="M80 30c14-8 34-8 50-4v58c-16-4-36-4-50 4Z" fill={C.paper} {...s} />
  {[42, 52, 62, 72].map(y => <g key={y}><path d={`M40 ${y}h30`} stroke={C.soft} strokeWidth="3" /><path d={`M90 ${y}h30`} stroke={y === 52 ? C.gold : C.soft} strokeWidth="3" /></g>)}
  <path d="M128 10l12 12-34 34-14 2 2-14Z" fill={C.gold} {...s} /><path d="M124 14l12 12" {...s} />
  <circle cx="44" cy="14" r="8" fill={C.green} /><path d="M40 14l3 3 5-6" stroke={C.paper} strokeWidth="2" />
</V>;

export const HomeKeyArt = () => <V><Ground />
  <path d="M30 88V52l30-24 30 24v36Z" fill={C.paper} {...s} /><path d="M24 56l36-30 36 30" {...s} fill="none" />
  <rect x="52" y="64" width="16" height="24" rx="2" fill={C.green} /><rect x="36" y="58" width="10" height="10" fill={C.blue} />
  <circle cx="112" cy="58" r="7" fill={C.gold} /><path d="M102 88v-10a10 10 0 0 1 20 0v10" fill={C.blue} />
  <circle cx="138" cy="60" r="6" fill={C.blue} /><path d="M130 88v-9a8 8 0 0 1 16 0v9" fill={C.green} />
  <circle cx="110" cy="20" r="8" fill="none" stroke={C.gold} strokeWidth="4" /><path d="M118 20h22M134 20v6M140 20v5" stroke={C.gold} strokeWidth="4" strokeLinecap="round" />
</V>;

export const MaterialsArt = () => <V><Ground />
  <path d="M26 40h28l6 6h44v42H26Z" fill={C.green} />
  <rect x="44" y="24" width="40" height="52" rx="3" fill={C.paper} {...s} transform="rotate(-8 64 50)" />
  <rect x="62" y="30" width="40" height="52" rx="3" fill={C.paper} {...s} />
  {[42, 50, 58, 66].map(y => <path key={y} d={`M70 ${y}h24`} stroke={y === 42 ? C.blue : C.soft} strokeWidth="3" strokeLinecap="round" />)}
  <circle cx="128" cy="34" r="12" fill={C.gold} {...s} /><path d="M123 48h10M124 53h8" {...s} />
  <path d="M128 12v-6M146 34h6M110 34h-6M141 21l4-4M115 21l-4-4" stroke={C.gold} strokeWidth="2" strokeLinecap="round" />
</V>;

/** 48px package icons */
const Screen = ({ children }: { children: React.ReactNode }) => <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false" className="h-12 w-12">
  <rect x="4" y="8" width="34" height="24" rx="3" fill={C.paper} {...s} /><path d="M14 38h14M21 32v6" {...s} />{children}</svg>;
export const CbtTimerIcon = () => <Screen><rect x="9" y="14" width="16" height="3" rx="1.5" fill={C.blue} /><rect x="9" y="21" width="12" height="3" rx="1.5" fill={C.soft} /><circle cx="38" cy="32" r="8" fill={C.gold} {...s} /><path d="M38 28v4l3 2" {...s} /></Screen>;
export const CbtChecklistIcon = () => <Screen><path d="M9 16l2 2 3-4M9 24l2 2 3-4" stroke={C.green} strokeWidth="2" strokeLinecap="round" /><rect x="17" y="15" width="14" height="3" rx="1.5" fill={C.blue} /><rect x="17" y="23" width="10" height="3" rx="1.5" fill={C.soft} /><rect x="32" y="26" width="14" height="16" rx="2" fill={C.green} /><path d="M36 32l2 2 4-4" stroke={C.paper} strokeWidth="2" /></Screen>;
export const PdfBadgeIcon = ({ letter }: { letter: string }) => <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false" className="h-12 w-12">
  <path d="M10 4h20l8 8v32H10Z" fill={C.paper} {...s} /><path d="M30 4v8h8" {...s} />
  {[18, 24, 30].map(y => <path key={y} d={`M16 ${y}h14`} stroke={C.soft} strokeWidth="3" strokeLinecap="round" />)}
  <circle cx="36" cy="36" r="9" fill={letter === 'J' ? C.green : C.blue} /><text x="36" y="40" textAnchor="middle" fontSize="11" fontWeight="700" fill="hsl(var(--header-foreground))">{letter}</text></svg>;
