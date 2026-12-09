import { CHALLENGES } from '../constants/challenges';

export function getBadgeStats({ sessions, completedIds, streak, levelIndex }) {
  const byDiff = d => CHALLENGES.filter(c => c.difficulty === d);
  return {
    sessions,
    streak,
    completedCount:  completedIds.size,
    totalChallenges: CHALLENGES.length,
    easyDone:    byDiff('Easy').filter(c => completedIds.has(c.id)).length,
    easyTotal:   byDiff('Easy').length,
    mediumDone:  byDiff('Medium').filter(c => completedIds.has(c.id)).length,
    mediumTotal: byDiff('Medium').length,
    hardDone:    byDiff('Hard').filter(c => completedIds.has(c.id)).length,
    hardTotal:   byDiff('Hard').length,
    levelIndex,
  };
}
