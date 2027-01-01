-- HACKSTATION — Production PostgreSQL + RLS Schema for Supabase
-- Run this migration in your Supabase SQL editor (or via apply_migration).

create extension if not exists "pgcrypto";

-- 1. User Profiles (Travel Passes)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text not null,
  avatar_url text,
  college text default '',
  location text default '',
  bio text default '',
  skills text[] default '{}',
  experience_level text default 'Intermediate' check (experience_level in ('Beginner', 'Intermediate', 'Advanced', 'Veteran')),
  interests text[] default '{}',
  projects jsonb default '[]'::jsonb,
  achievements text[] default '{}',
  github_url text default '',
  linkedin_url text default '',
  portfolio_url text default '',
  preferred_tech text[] default '{}',
  available_hours int default 10 check (available_hours between 1 and 80),
  preferred_themes text[] default '{}',
  looking_status text default 'looking_for_team' check (looking_status in ('looking_for_team', 'looking_for_teammates', 'not_looking')),
  participated_hackathons text[] default '{}',
  role text default 'builder' check (role in ('builder', 'organizer', 'admin')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;
create policy "Public read profiles" on public.profiles for select using (true);
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

-- 2. Crews (Teams)
create table if not exists public.crews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  logo_url text,
  hackathon_id text,
  hackathon_title text default '',
  required_skills text[] default '{}',
  max_size int not null default 4 check (max_size between 2 and 10),
  visibility text default 'public' check (visibility in ('public', 'invite_only')),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default now()
);

alter table public.crews enable row level security;
create policy "Read public crews or own" on public.crews for select using (
  visibility = 'public' or owner_id = auth.uid()
);
create policy "Authenticated create crew" on public.crews for insert with check (auth.uid() = owner_id);
create policy "Owner update crew" on public.crews for update using (auth.uid() = owner_id);
create policy "Owner delete crew" on public.crews for delete using (auth.uid() = owner_id);

-- 3. Crew Members
create table if not exists public.crew_members (
  crew_id uuid references public.crews(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  member_role text default 'member' check (member_role in ('captain', 'member')),
  joined_at timestamptz default now(),
  primary key (crew_id, user_id)
);

alter table public.crew_members enable row level security;
create policy "Read crew members" on public.crew_members for select using (true);
create policy "Insert crew member" on public.crew_members for insert with check (
  auth.uid() = user_id
  or exists (select 1 from public.crews c where c.id = crew_id and c.owner_id = auth.uid())
);
create policy "Leave or captain remove" on public.crew_members for delete using (
  auth.uid() = user_id
  or exists (select 1 from public.crews c where c.id = crew_id and c.owner_id = auth.uid())
);

-- 4. Crew Requests & Invitations
create table if not exists public.crew_requests (
  id uuid primary key default gen_random_uuid(),
  crew_id uuid not null references public.crews(id) on delete cascade,
  kind text not null check (kind in ('request', 'invite')),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  message text default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.crew_requests enable row level security;
create policy "Participants view crew requests" on public.crew_requests for select using (
  auth.uid() = sender_id or auth.uid() = receiver_id
  or exists (select 1 from public.crews c where c.id = crew_id and c.owner_id = auth.uid())
);
create policy "Send crew request" on public.crew_requests for insert with check (auth.uid() = sender_id);
create policy "Update crew request" on public.crew_requests for update using (
  auth.uid() = sender_id or auth.uid() = receiver_id
  or exists (select 1 from public.crews c where c.id = crew_id and c.owner_id = auth.uid())
);

-- 5. Connections
create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz default now(),
  unique (requester_id, receiver_id)
);

alter table public.connections enable row level security;
create policy "Participants view connections" on public.connections for select using (
  auth.uid() = requester_id or auth.uid() = receiver_id
);
create policy "Send connection" on public.connections for insert with check (auth.uid() = requester_id);
create policy "Respond connection" on public.connections for update using (
  auth.uid() = receiver_id or auth.uid() = requester_id
);

-- 6. Private Messages & Crew Discussions
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid references public.profiles(id) on delete cascade,
  crew_id uuid references public.crews(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  read boolean default false,
  created_at timestamptz default now(),
  check ((recipient_id is not null) <> (crew_id is not null))
);

alter table public.messages enable row level security;
create policy "Read permitted messages" on public.messages for select using (
  auth.uid() = sender_id
  or auth.uid() = recipient_id
  or (crew_id is not null and exists (
    select 1 from public.crew_members m where m.crew_id = messages.crew_id and m.user_id = auth.uid()
  ))
);
create policy "Send permitted messages" on public.messages for insert with check (
  auth.uid() = sender_id and (
    (crew_id is not null and exists (
      select 1 from public.crew_members m where m.crew_id = messages.crew_id and m.user_id = auth.uid()
    ))
    or (recipient_id is not null and exists (
      select 1 from public.connections cn
      where cn.status = 'accepted'
        and ((cn.requester_id = auth.uid() and cn.receiver_id = recipient_id)
          or (cn.receiver_id = auth.uid() and cn.requester_id = recipient_id))
    ))
  )
);

-- 7. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text default '',
  link_view text default 'tickets',
  read boolean default false,
  created_at timestamptz default now()
);

alter table public.notifications enable row level security;
create policy "Own notifications read" on public.notifications for select using (auth.uid() = user_id);
create policy "Own notifications update" on public.notifications for update using (auth.uid() = user_id);
create policy "Create notifications" on public.notifications for insert with check (auth.uid() is not null);

-- 8. Saved & Registered Tickets (Bookmarks / Registrations)
create table if not exists public.tickets (
  user_id uuid not null references public.profiles(id) on delete cascade,
  destination_id text not null,
  saved boolean default false,
  registered boolean default false,
  updated_at timestamptz default now(),
  primary key (user_id, destination_id)
);

alter table public.tickets enable row level security;
create policy "Own tickets" on public.tickets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 9. Organizer Event / Hackathon Submissions
create table if not exists public.event_submissions (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  banner_url text default '',
  organizer text not null,
  kind text not null check (kind in ('hackathon', 'workshop', 'conference', 'meetup', 'webinar', 'competition', 'talk', 'startup')),
  mode text not null check (mode in ('online', 'offline', 'hybrid')),
  location text default 'Online',
  registration_url text not null,
  event_start date,
  event_end date,
  deadline date,
  prize_pool text default '',
  entry_fee text default 'Free',
  eligibility text default 'Open to Students',
  team_size text default '1–4 members',
  technologies text[] default '{}',
  rules text default '',
  status text default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz default now()
);

alter table public.event_submissions enable row level security;
create policy "Public read approved or own submissions" on public.event_submissions for select using (
  status = 'approved' or submitted_by = auth.uid()
);
create policy "Authenticated submit event" on public.event_submissions for insert with check (
  auth.uid() = submitted_by
);
