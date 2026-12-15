create table if not exists public.nexo_ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scope text not null check (scope in ('joao','laura','home')),
  title text not null default 'Nova conversa',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nexo_ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.nexo_ai_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  response_json jsonb,
  created_at timestamptz not null default now()
);

create index if not exists nexo_ai_conversations_user_updated_idx
  on public.nexo_ai_conversations(user_id, updated_at desc);
create index if not exists nexo_ai_messages_conversation_created_idx
  on public.nexo_ai_messages(conversation_id, created_at);

alter table public.nexo_ai_conversations enable row level security;
alter table public.nexo_ai_messages enable row level security;

drop policy if exists nexo_ai_conversations_select on public.nexo_ai_conversations;
create policy nexo_ai_conversations_select on public.nexo_ai_conversations
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists nexo_ai_conversations_insert on public.nexo_ai_conversations;
create policy nexo_ai_conversations_insert on public.nexo_ai_conversations
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists nexo_ai_conversations_update on public.nexo_ai_conversations;
create policy nexo_ai_conversations_update on public.nexo_ai_conversations
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists nexo_ai_conversations_delete on public.nexo_ai_conversations;
create policy nexo_ai_conversations_delete on public.nexo_ai_conversations
  for delete to authenticated using (user_id = (select auth.uid()));
drop policy if exists nexo_ai_messages_select on public.nexo_ai_messages;
create policy nexo_ai_messages_select on public.nexo_ai_messages
  for select to authenticated using (
    exists (select 1 from public.nexo_ai_conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid()))
  );
drop policy if exists nexo_ai_messages_insert on public.nexo_ai_messages;
create policy nexo_ai_messages_insert on public.nexo_ai_messages
  for insert to authenticated with check (
    exists (select 1 from public.nexo_ai_conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid()))
  );

grant select, insert, update, delete on public.nexo_ai_conversations to authenticated;
grant select, insert on public.nexo_ai_messages to authenticated;