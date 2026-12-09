// Supabase Edge Function: chat
//
// The app's only route to OpenAI. The API key lives here as a server secret
// (OPENAI_API_KEY), so it never ships inside the app bundle.
//
// Guards, so this can't be used as a free general-purpose proxy:
//   1. A signed-in user is required. The gateway's JWT check alone is not
//      enough: the public anon key is itself a valid JWT.
//   2. Only the models the app uses are allowed.
//   3. Response length, message count, and request size are capped.
//
// Deploy: npx supabase functions deploy chat --project-ref <ref>
// Secret: npx supabase secrets set OPENAI_API_KEY=<key> --project-ref <ref>

import { createClient } from 'npm:@supabase/supabase-js@2';

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';
const MODELS = new Set(['gpt-4o', 'gpt-4o-audio-preview']);
const MAX_TOKENS = 1500;           // the longest call (session results) asks for 1400
const MAX_MESSAGES = 80;
const MAX_BODY_CHARS = 6_000_000;  // a 60 second recording is about 2.6 MB as base64

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function respond(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return respond(405, { error: 'Use POST.' });

  // 1. Who is calling? Ask Supabase Auth to resolve the token to a real user.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!);
  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) return respond(401, { error: 'Sign in to use the trainer.' });

  const key = Deno.env.get('OPENAI_API_KEY');
  if (!key) return respond(500, { error: 'The server is missing its OpenAI key.' });

  // 2. Is the request one the app would make?
  const raw = await req.text();
  if (raw.length > MAX_BODY_CHARS) return respond(413, { error: 'That recording is too long.' });

  let body: { messages?: unknown; model?: unknown; maxTokens?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return respond(400, { error: 'Request body must be JSON.' });
  }

  const model = typeof body.model === 'string' ? body.model : 'gpt-4o';
  if (!MODELS.has(model)) return respond(400, { error: `Model not allowed: ${model}` });

  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return respond(400, { error: `Send between 1 and ${MAX_MESSAGES} messages.` });
  }

  const maxTokens = Math.min(Math.max(1, Math.floor(Number(body.maxTokens) || 200)), MAX_TOKENS);

  // 3. Forward to OpenAI with the server's key.
  const res = await fetch(OPENAI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens }),
  });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // Log the status and OpenAI's message only: never the user's audio or words.
    console.error('OpenAI error', res.status, data?.error?.message);
    return respond(502, { error: `OpenAI ${res.status}: ${data?.error?.message ?? 'unknown error'}` });
  }
  return respond(200, data);
});
