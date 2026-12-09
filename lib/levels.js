export const LEVELS = [
  { threshold: 0,   title: 'Wallflower',    color: '#94A3B8', cardBg: '#0F172A' },
  { threshold: 50,  title: 'Ice Breaker',   color: '#60A5FA', cardBg: '#080F1E' },
  { threshold: 150, title: 'Explorer',      color: '#34D399', cardBg: '#041510' },
  { threshold: 300, title: 'Connector',     color: '#A78BFA', cardBg: '#100820' },
  { threshold: 500, title: 'Champion',      color: '#F59E0B', cardBg: '#160E00' },
  { threshold: 750, title: 'Social Master', color: '#F43F5E', cardBg: '#160306' },
];

export function getLevel(xp) {
  let level = LEVELS[0];
  for (const l of LEVELS) { if (xp >= l.threshold) level = l; }
  const idx    = LEVELS.indexOf(level);
  const next   = LEVELS[idx + 1] ?? null;
  const toNext = next ? next.threshold - level.threshold : 1;
  return { ...level, index: idx, next, progress: Math.min((xp - level.threshold) / toNext, 1) };
}
