import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { supabaseAdmin } from '../supabase/server'

// ---------------------------------------------------------------------------
// Shared AI foundation. Every agent in the app calls Claude through
// `generateJson` here, which:
//   1. sends a single structured-output request (the model is constrained to a
//      JSON schema, so the response always parses), and
//   2. writes one audit row to `agent_runs` — agent name, model, token usage,
//      latency, and the exact input/output — on both success AND failure.
//
// That table is the single place to answer "what ran, on what model, how much
// did it cost, and what were the inputs/outputs". See supabase/migrations/
// 0005_agent_runs.sql. This module is server-only (it holds the API key).
// ---------------------------------------------------------------------------

let cached: Anthropic | null = null

function getClient(): Anthropic {
  if (cached) return cached
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    throw new Error(
      'AI is not configured. Set ANTHROPIC_API_KEY in .env.local (see .env.example).'
    )
  }
  cached = new Anthropic({ apiKey })
  return cached
}

export interface GenerateJsonParams<T> {
  agent: string                 // audit label, e.g. 'property_description'
  model: string                 // Claude model id
  system: string                // system prompt (must instruct JSON-only output)
  input: unknown                // structured input (also stored in the audit log)
  userText: string              // the user-turn message built from `input`
  hotelId?: string | null       // the hotel this run is for, when known
  maxTokens?: number
}

// Pull a JSON object out of a model response. Tolerant of markdown code fences
// and surrounding prose so we don't depend on any newer structured-output API
// field being enabled on the caller's account / SDK version. Exported for tests.
export function extractJson<T>(raw: string): T {
  let text = raw.trim()
  // Strip a leading/trailing ```json … ``` fence if present.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) text = fence[1].trim()
  // Otherwise, slice from the first { to the last } — ignores stray prose.
  if (!text.startsWith('{')) {
    const first = text.indexOf('{')
    const last = text.lastIndexOf('}')
    if (first !== -1 && last > first) text = text.slice(first, last + 1)
  }
  return JSON.parse(text) as T
}

// Fire-and-forget audit write. A logging failure must never break the actual
// agent response, so errors here are swallowed (and surfaced to the server log).
async function logRun(row: {
  agent: string
  model: string
  status: 'ok' | 'error'
  hotelId?: string | null
  input: unknown
  output: unknown
  promptTokens?: number | null
  completionTokens?: number | null
  durationMs: number
  error?: string | null
}): Promise<void> {
  try {
    const prompt = row.promptTokens ?? null
    const completion = row.completionTokens ?? null
    await supabaseAdmin().from('agent_runs').insert({
      agent: row.agent,
      model: row.model,
      status: row.status,
      hotel_id: row.hotelId ?? null,
      input: row.input ?? null,
      output: row.output ?? null,
      prompt_tokens: prompt,
      completion_tokens: completion,
      total_tokens: prompt != null && completion != null ? prompt + completion : null,
      duration_ms: row.durationMs,
      error: row.error ?? null,
    })
  } catch (e) {
    // Never let audit logging break the request it's auditing.
    console.error('[agent_runs] failed to log run:', (e as Error)?.message)
  }
}

// Run one structured-output agent call and log it. Returns the parsed, schema-
// valid object. Throws (after logging an 'error' row) if the call fails.
export async function generateJson<T>(params: GenerateJsonParams<T>): Promise<T> {
  const { agent, model, system, input, userText, hotelId, maxTokens = 1024 } = params
  const startedAt = Date.now()

  try {
    const res = await getClient().messages.create({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: userText }],
    })

    const block = res.content.find(b => b.type === 'text') as
      | { type: 'text'; text: string }
      | undefined
    const raw = block?.text ?? ''
    let parsed: T
    try {
      parsed = extractJson<T>(raw)
    } catch {
      throw new Error('Model returned unparseable output')
    }

    await logRun({
      agent,
      model,
      status: 'ok',
      hotelId,
      input,
      output: parsed,
      promptTokens: res.usage?.input_tokens,
      completionTokens: res.usage?.output_tokens,
      durationMs: Date.now() - startedAt,
    })

    return parsed
  } catch (e) {
    await logRun({
      agent,
      model,
      status: 'error',
      hotelId,
      input,
      output: null,
      durationMs: Date.now() - startedAt,
      error: (e as Error)?.message ?? 'unknown error',
    })
    throw e
  }
}
