-- ============================================================
-- NIHONGO NOTEBOOK — COMPLETE POSTGRESQL DATABASE SCHEMA
-- 13 Tables + Relationships + Triggers + Indexes + RLS
-- Safe to run in Supabase SQL Editor
-- ============================================================

-- 1. Helper trigger function: auto-update updated_at on any row edit
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================
-- TABLE 1: profiles (linked 1-to-1 with Supabase Auth users)
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  daily_goal integer not null default 20 check (daily_goal > 0),
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_study_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically create a profile row whenever a new user registers
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============================================================
-- TABLE 2: vocabulary (Kanji is optional!)
-- ============================================================
create table if not exists public.vocabulary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  japanese_word text not null,
  hiragana text not null,
  primary_meaning text not null,
  kanji text,
  romaji text,
  marathi_meaning text,
  word_type text not null default 'noun' check (
    word_type in ('noun', 'verb', 'i-adjective', 'na-adjective', 'adverb', 'particle', 'expression', 'other')
  ),
  jlpt_level text check (jlpt_level is null or jlpt_level in ('N5', 'N4', 'N3', 'N2', 'N1')),
  example_sentence text,
  example_translation text,
  notes text,
  tags text[] not null default '{}',
  status text not null default 'learning' check (status in ('learning', 'learned', 'difficult')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_vocabulary_updated_at on public.vocabulary;
create trigger set_vocabulary_updated_at
  before update on public.vocabulary
  for each row execute function public.set_updated_at();

-- ============================================================
-- TABLE 3: vocabulary_meanings (Multiple meanings per word)
-- ============================================================
create table if not exists public.vocabulary_meanings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  vocabulary_id uuid not null references public.vocabulary(id) on delete cascade,
  meaning text not null,
  language text not null default 'en' check (language in ('en', 'mr')),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- TABLE 4: kanji (Independent Kanji learning module)
-- ============================================================
create table if not exists public.kanji (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  character text not null,
  primary_meaning text not null,
  stroke_count integer check (stroke_count is null or stroke_count > 0),
  radical text,
  jlpt_level text check (jlpt_level is null or jlpt_level in ('N5', 'N4', 'N3', 'N2', 'N1')),
  example_sentences text,
  stroke_order_url text,
  notes text,
  status text not null default 'learning' check (status in ('learning', 'learned', 'difficult')),
  last_studied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, character)
);

drop trigger if exists set_kanji_updated_at on public.kanji;
create trigger set_kanji_updated_at
  before update on public.kanji
  for each row execute function public.set_updated_at();

-- ============================================================
-- TABLE 5: kanji_meanings (Additional meanings per Kanji)
-- ============================================================
create table if not exists public.kanji_meanings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kanji_id uuid not null references public.kanji(id) on delete cascade,
  meaning text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- TABLE 6: kanji_readings (Multiple Onyomi & Kunyomi readings)
-- ============================================================
create table if not exists public.kanji_readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kanji_id uuid not null references public.kanji(id) on delete cascade,
  reading_type text not null check (reading_type in ('onyomi', 'kunyomi')),
  reading text not null,
  hiragana text,
  romaji text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- TABLE 7: vocabulary_kanji (Many-to-Many: Vocabulary <-> Kanji)
-- ============================================================
create table if not exists public.vocabulary_kanji (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  vocabulary_id uuid not null references public.vocabulary(id) on delete cascade,
  kanji_id uuid not null references public.kanji(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (vocabulary_id, kanji_id)
);

-- ============================================================
-- TABLE 8: sentences (Saved Japanese sentences)
-- ============================================================
create table if not exists public.sentences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  japanese_sentence text not null,
  hiragana text,
  romaji text,
  english_translation text not null,
  marathi_translation text,
  grammar_explanation text,
  notes text,
  difficulty_level text not null default 'beginner' check (
    difficulty_level in ('beginner', 'intermediate', 'advanced')
  ),
  jlpt_level text check (jlpt_level is null or jlpt_level in ('N5', 'N4', 'N3', 'N2', 'N1')),
  status text not null default 'learning' check (status in ('learning', 'learned', 'difficult')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_sentences_updated_at on public.sentences;
create trigger set_sentences_updated_at
  before update on public.sentences
  for each row execute function public.set_updated_at();

-- ============================================================
-- TABLE 9: grammar (Grammar patterns notebook)
-- ============================================================
create table if not exists public.grammar (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pattern text not null,
  meaning text not null,
  explanation text,
  structure text,
  positive_examples jsonb not null default '[]'::jsonb,
  negative_examples jsonb not null default '[]'::jsonb,
  past_examples jsonb not null default '[]'::jsonb,
  related_grammar text,
  jlpt_level text check (jlpt_level is null or jlpt_level in ('N5', 'N4', 'N3', 'N2', 'N1')),
  notes text,
  status text not null default 'learning' check (status in ('learning', 'learned', 'difficult')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_grammar_updated_at on public.grammar;
create trigger set_grammar_updated_at
  before update on public.grammar
  for each row execute function public.set_updated_at();

-- ============================================================
-- TABLE 10: sentence_vocabulary (Many-to-Many: Sentences <-> Vocabulary)
-- ============================================================
create table if not exists public.sentence_vocabulary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sentence_id uuid not null references public.sentences(id) on delete cascade,
  vocabulary_id uuid not null references public.vocabulary(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (sentence_id, vocabulary_id)
);

-- ============================================================
-- TABLE 11: sentence_grammar (Many-to-Many: Sentences <-> Grammar)
-- ============================================================
create table if not exists public.sentence_grammar (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sentence_id uuid not null references public.sentences(id) on delete cascade,
  grammar_id uuid not null references public.grammar(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (sentence_id, grammar_id)
);

-- ============================================================
-- TABLE 12: learning_progress (Spaced repetition schedule per item)
-- ============================================================
create table if not exists public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('vocabulary', 'kanji', 'sentence', 'grammar')),
  item_id uuid not null,
  ease_factor numeric(4,2) not null default 2.50,
  interval_days integer not null default 0,
  repetitions integer not null default 0,
  lapses integer not null default 0,
  next_review_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

drop trigger if exists set_learning_progress_updated_at on public.learning_progress;
create trigger set_learning_progress_updated_at
  before update on public.learning_progress
  for each row execute function public.set_updated_at();

-- ============================================================
-- TABLE 13: revision_history (Log of every flashcard review)
-- ============================================================
create table if not exists public.revision_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('vocabulary', 'kanji', 'sentence', 'grammar')),
  item_id uuid not null,
  rating text not null check (rating in ('again', 'hard', 'good', 'easy')),
  previous_interval integer not null default 0,
  new_interval integer not null default 0,
  reviewed_at timestamptz not null default now()
);

-- ============================================================
-- PERFORMANCE INDEXES
-- ============================================================
create index if not exists idx_vocabulary_user_id on public.vocabulary (user_id);
create index if not exists idx_vocabulary_meanings_vocab_id on public.vocabulary_meanings (vocabulary_id);
create index if not exists idx_kanji_user_id on public.kanji (user_id);
create index if not exists idx_kanji_meanings_kanji_id on public.kanji_meanings (kanji_id);
create index if not exists idx_kanji_readings_kanji_id on public.kanji_readings (kanji_id);
create index if not exists idx_vocabulary_kanji_vocab_id on public.vocabulary_kanji (vocabulary_id);
create index if not exists idx_vocabulary_kanji_kanji_id on public.vocabulary_kanji (kanji_id);
create index if not exists idx_sentences_user_id on public.sentences (user_id);
create index if not exists idx_grammar_user_id on public.grammar (user_id);
create index if not exists idx_sentence_vocabulary_sentence_id on public.sentence_vocabulary (sentence_id);
create index if not exists idx_sentence_grammar_sentence_id on public.sentence_grammar (sentence_id);
create index if not exists idx_learning_progress_due on public.learning_progress (user_id, next_review_at);
create index if not exists idx_revision_history_user_date on public.revision_history (user_id, reviewed_at desc);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Users can ONLY read, insert, update, and delete their own rows
-- ============================================================
alter table public.profiles enable row level security;
alter table public.vocabulary enable row level security;
alter table public.vocabulary_meanings enable row level security;
alter table public.kanji enable row level security;
alter table public.kanji_meanings enable row level security;
alter table public.kanji_readings enable row level security;
alter table public.vocabulary_kanji enable row level security;
alter table public.sentences enable row level security;
alter table public.grammar enable row level security;
alter table public.sentence_vocabulary enable row level security;
alter table public.sentence_grammar enable row level security;
alter table public.learning_progress enable row level security;
alter table public.revision_history enable row level security;

-- Profiles policy (uses id = auth.uid())
drop policy if exists "Users manage own profile" on public.profiles;
create policy "Users manage own profile"
  on public.profiles
  for all
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Private data policies for all other 12 tables (uses user_id = auth.uid())
drop policy if exists "Users manage own vocabulary" on public.vocabulary;
create policy "Users manage own vocabulary"
  on public.vocabulary for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own vocabulary_meanings" on public.vocabulary_meanings;
create policy "Users manage own vocabulary_meanings"
  on public.vocabulary_meanings for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own kanji" on public.kanji;
create policy "Users manage own kanji"
  on public.kanji for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own kanji_meanings" on public.kanji_meanings;
create policy "Users manage own kanji_meanings"
  on public.kanji_meanings for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own kanji_readings" on public.kanji_readings;
create policy "Users manage own kanji_readings"
  on public.kanji_readings for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own vocabulary_kanji" on public.vocabulary_kanji;
create policy "Users manage own vocabulary_kanji"
  on public.vocabulary_kanji for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own sentences" on public.sentences;
create policy "Users manage own sentences"
  on public.sentences for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own grammar" on public.grammar;
create policy "Users manage own grammar"
  on public.grammar for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own sentence_vocabulary" on public.sentence_vocabulary;
create policy "Users manage own sentence_vocabulary"
  on public.sentence_vocabulary for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own sentence_grammar" on public.sentence_grammar;
create policy "Users manage own sentence_grammar"
  on public.sentence_grammar for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own learning_progress" on public.learning_progress;
create policy "Users manage own learning_progress"
  on public.learning_progress for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own revision_history" on public.revision_history;
create policy "Users manage own revision_history"
  on public.revision_history for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

  -- Allow signed-in users to query our tables (Row Level Security still limits every user to their own rows)
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;