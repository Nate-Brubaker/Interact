export const STATS = [
  { key: 'avg_confidence',       label: 'Confidence',      color: '#3B82F6' },
  { key: 'avg_clarity',          label: 'Clarity',         color: '#10B981' },
  { key: 'avg_energy',           label: 'Energy',          color: '#F59E0B' },
  { key: 'avg_specificity',      label: 'Specificity',     color: '#8B5CF6' },
  { key: 'avg_active_listening', label: 'Active Listening', color: '#EC4899' },
  { key: 'grade',                label: 'Grade',           color: '#6366F1' },
];

const GRADE_NUM = {
  'A+': 10, 'A': 9.5, 'A-': 9,
  'B+': 8.5, 'B': 8, 'B-': 7.5,
  'C+': 7, 'C': 6.5, 'C-': 6,
  'D+': 5.5, 'D': 5, 'D-': 4.5, 'F': 3,
};

function getVal(session, key) {
  if (key === 'grade') return GRADE_NUM[session.grade] ?? null;
  return session[key] ?? null;
}

export function prepareChartData(sessions, statKey, limit = 20) {
  const ordered = [...sessions].reverse();
  const valid = ordered
    .map(s => ({ val: getVal(s, statKey), date: s.created_at.slice(0, 10) }))
    .filter(x => x.val !== null)
    .slice(-limit);

  if (valid.length < 2) return null;

  const showEvery = Math.max(1, Math.floor(valid.length / 5));
  const labels = valid.map((x, i) => {
    if (i % showEvery === 0 || i === valid.length - 1) {
      const d = new Date(x.date + 'T12:00:00');
      return `${d.getMonth() + 1}/${d.getDate()}`;
    }
    return '';
  });

  return { labels, datasets: [{ data: valid.map(x => x.val) }] };
}
