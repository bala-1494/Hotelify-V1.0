-- 0005_agent_runs.sql — AI agent observability + audit log.
--
-- Every call the app makes to an AI agent (starting with the S1 property
-- description generator, and later the email→booking intake agent) writes one
-- row here. This is the single source of truth for "what ran, on what model,
-- how much did it cost, and what were the exact inputs/outputs" — inspect it in
-- the Supabase SQL editor, or build an admin view on top of it later.
--
-- Additive + standalone: it references no other table with a foreign key.
-- `hotel_id` is a plain (nullable) text column, NOT an FK to hotels(id),
-- because the description agent runs DURING onboarding — before the hotel row
-- exists — so there is often nothing to point at yet.

create table if not exists agent_runs (
  id                uuid primary key default gen_random_uuid(),
  agent             text not null,               -- e.g. 'property_description'
  model             text not null,               -- e.g. 'claude-haiku-4-5'
  status            text not null default 'ok',  -- 'ok' | 'error'
  hotel_id          text,                        -- the hotel this ran for, when known (no FK — see above)
  input             jsonb,                       -- exact input sent to the model
  output            jsonb,                       -- parsed model output (null on error)
  prompt_tokens     integer,                     -- usage.input_tokens
  completion_tokens integer,                     -- usage.output_tokens
  total_tokens      integer,                     -- prompt + completion
  duration_ms       integer,                     -- wall-clock latency of the call
  error             text,                        -- error message when status='error'
  created_at        timestamptz not null default now()
);

-- Recent-runs-per-agent is the common query (dashboard / cost review).
create index if not exists agent_runs_agent_created_idx
  on agent_runs (agent, created_at desc);

-- All runs for a given hotel.
create index if not exists agent_runs_hotel_idx
  on agent_runs (hotel_id) where hotel_id is not null;

-- Match the rest of the schema: RLS on, no public policies. The app only ever
-- reads/writes this table through the service-role client in API routes.
alter table agent_runs enable row level security;
