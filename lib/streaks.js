export function calcStreaks(sessions) {
  if (!sessions.length) return { current: 0, longest: 0 };

  const days     = new Set(sessions.map(s => s.created_at.slice(0, 10)));
  const now      = new Date();
  const localStr = dt => `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
  const today    = localStr(now);

  let current = 0;
  const d = new Date();
  if (!days.has(today)) d.setDate(d.getDate() - 1);
  while (days.has(localStr(d))) { current++; d.setDate(d.getDate() - 1); }

  let longest = 0, streak = 0, prev = null;
  for (const day of Array.from(days).sort()) {
    const cur = new Date(day + 'T12:00:00');
    streak = prev && Math.round((cur - prev) / 86400000) === 1 ? streak + 1 : 1;
    if (streak > longest) longest = streak;
    prev = cur;
  }

  return { current, longest };
}

export function streakColor(n) {
  if (n === 0) return '#94A3B8';
  if (n < 3)   return '#FB923C';
  if (n < 7)   return '#F97316';
  if (n < 14)  return '#EF4444';
  if (n < 30)  return '#DC2626';
  return '#7F1D1D';
}
