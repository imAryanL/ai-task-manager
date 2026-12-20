-- Creates the tasks table and the security rules (RLS) for it.
-- RLS means each user can only see and change their own tasks.

-- the allowed values for status and priority
create type task_status as enum ('todo', 'done');
create type task_priority as enum ('low', 'medium', 'high');

-- the tasks table, one row per task
create table tasks (
  id uuid primary key default gen_random_uuid(),
  -- the owner, filled in automatically from the logged in user
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  status task_status not null default 'todo',
  priority task_priority not null default 'medium',
  -- optional, can be empty
  deadline date,
  created_at timestamptz not null default now()
);

-- turn on row level security
alter table tasks enable row level security;

-- users can read only their own tasks
create policy "Users can read their own tasks"
  on tasks for select
  using (auth.uid() = user_id);

-- users can add tasks only for themselves
create policy "Users can add their own tasks"
  on tasks for insert
  with check (auth.uid() = user_id);

-- users can edit only their own tasks
create policy "Users can edit their own tasks"
  on tasks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- users can delete only their own tasks
create policy "Users can delete their own tasks"
  on tasks for delete
  using (auth.uid() = user_id);
