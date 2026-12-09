import { supabase } from './supabase';

async function currentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

// ── Sessions ──────────────────────────────────────────────────────────────────

export async function getSessions() {
  const user = await currentUser();
  if (!user) return [];
  const { data } = await supabase
    .from('training_sessions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(100);
  return data ?? [];
}

export async function saveSession({ scenarioId, scenarioLabel, turnCount, stats }) {
  const user = await currentUser();
  if (!user) return;
  const { error } = await supabase.from('training_sessions').insert({
    user_id:              user.id,
    scenario_id:          scenarioId,
    scenario_label:       scenarioLabel,
    grade:                stats.grade              ?? null,
    avg_confidence:       stats.avgConfidence      ?? null,
    avg_clarity:          stats.avgClarity         ?? null,
    avg_energy:           stats.avgEnergy          ?? null,
    avg_specificity:      stats.avgSpecificity     ?? null,
    avg_active_listening: stats.avgActiveListening ?? null,
    total_fillers:        stats.totalFillers       ?? 0,
    avg_response_time:    stats.avgResponseTime    ?? null,
    turn_count:           turnCount,
    overall_assessment:   stats.overallAssessment  ?? null,
    stats_json:           stats,
  });
  if (error) throw error;
}

// ── Challenges ────────────────────────────────────────────────────────────────

export async function getCompletedChallenges() {
  const user = await currentUser();
  if (!user) return [];
  const { data } = await supabase
    .from('completed_challenges')
    .select('challenge_id, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function markChallengeComplete(challengeId) {
  const user = await currentUser();
  if (!user) throw new Error('Not authenticated');
  const { error } = await supabase
    .from('completed_challenges')
    .insert({ user_id: user.id, challenge_id: challengeId });
  if (error) throw error;
}

// ── AI ────────────────────────────────────────────────────────────────────────
// Every OpenAI call goes through the `chat` Edge Function
// (supabase/functions/chat), which holds the API key. The app never sees it.
// Returns OpenAI's chat completion response unchanged.

export async function askAI(messages, model = 'gpt-4o', maxTokens = 200) {
  const { data, error } = await supabase.functions.invoke('chat', {
    body: { messages, model, maxTokens },
  });
  if (error) {
    let message = error.message;
    try {
      const body = await error.context.json();
      if (body?.error) message = body.error;
    } catch {}
    throw new Error(message);
  }
  return data;
}
