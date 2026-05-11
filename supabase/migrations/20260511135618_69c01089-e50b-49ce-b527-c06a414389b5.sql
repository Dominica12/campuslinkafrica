-- =========================================================
-- LISTINGS (accommodation + roommate)
-- =========================================================
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('accommodation','roommate')),
  title text not null,
  school text not null,
  location text,
  price integer not null,
  duration text,
  gender_pref text not null check (gender_pref in ('male','female','any')),
  images text[] not null default '{}',
  whatsapp text not null,
  alt_phone text,
  description text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  available boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.listings (status, available, created_at desc);
create index on public.listings (user_id);
alter table public.listings enable row level security;

create policy "Public sees approved listings"
  on public.listings for select
  to authenticated
  using (status = 'approved' and available = true);

create policy "Owners see own listings"
  on public.listings for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins see all listings"
  on public.listings for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Owners insert listings"
  on public.listings for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Owners update own listings"
  on public.listings for update
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins update any listing"
  on public.listings for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Owners delete own listings"
  on public.listings for delete
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins delete any listing"
  on public.listings for delete
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- =========================================================
-- PAST QUESTIONS
-- =========================================================
create table public.past_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  school text not null,
  course text not null,
  year text not null,
  price integer not null,
  file_path text not null,
  uploader_name text not null,
  downloads integer not null default 0,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  rejected_reason text,
  created_at timestamptz not null default now()
);
create index on public.past_questions (status, created_at desc);
create index on public.past_questions (user_id);
alter table public.past_questions enable row level security;

create policy "Public sees approved PQs"
  on public.past_questions for select
  to authenticated
  using (status = 'approved');

create policy "Owners see own PQs"
  on public.past_questions for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins see all PQs"
  on public.past_questions for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Owners insert PQs"
  on public.past_questions for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Owners update own PQs"
  on public.past_questions for update
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins update any PQ"
  on public.past_questions for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Owners delete own PQs"
  on public.past_questions for delete
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins delete any PQ"
  on public.past_questions for delete
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- =========================================================
-- PURCHASES
-- =========================================================
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade, -- buyer
  pq_id uuid not null references public.past_questions(id) on delete cascade,
  pq_course text not null,
  pq_school text not null,
  pq_year text not null,
  price integer not null,
  uploader_name text not null,
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text not null,
  proof_path text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','completed')),
  rejected_reason text,
  download_token text,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.purchases (user_id, created_at desc);
create index on public.purchases (status);
alter table public.purchases enable row level security;

create policy "Buyers see own purchases"
  on public.purchases for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins see all purchases"
  on public.purchases for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Buyers insert own purchases"
  on public.purchases for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Admins update purchases"
  on public.purchases for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- =========================================================
-- REPORTS
-- =========================================================
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('listing','roommate','past-question','user')),
  target_id text not null,
  target_name text not null,
  reason text not null,
  description text not null,
  status text not null default 'pending' check (status in ('pending','resolved')),
  admin_notes text[] not null default '{}',
  reported_user jsonb,
  related_content jsonb,
  reporter_name text not null,
  reporter_email text not null,
  reporter_phone text not null,
  created_at timestamptz not null default now()
);
create index on public.reports (status, created_at desc);
alter table public.reports enable row level security;

create policy "Reporters see own reports"
  on public.reports for select
  to authenticated
  using (auth.uid() = reporter_id);

create policy "Admins see all reports"
  on public.reports for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Authenticated users insert reports"
  on public.reports for insert
  to authenticated
  with check (auth.uid() = reporter_id);

create policy "Admins update reports"
  on public.reports for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Admins delete reports"
  on public.reports for delete
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- =========================================================
-- TRANSACTIONS (ledger)
-- =========================================================
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('earning','purchase')),
  item text not null,
  amount integer not null,
  status text not null default 'successful' check (status in ('successful','pending','failed')),
  txn_ref text not null,
  created_at timestamptz not null default now()
);
create index on public.transactions (user_id, created_at desc);
alter table public.transactions enable row level security;

create policy "Users see own transactions"
  on public.transactions for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins see all transactions"
  on public.transactions for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Users insert own transactions"
  on public.transactions for insert
  to authenticated
  with check (auth.uid() = user_id);

-- =========================================================
-- WITHDRAWALS
-- =========================================================
create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  bank text not null,
  account_number text not null,
  account_name text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index on public.withdrawals (user_id, created_at desc);
alter table public.withdrawals enable row level security;

create policy "Users see own withdrawals"
  on public.withdrawals for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins see all withdrawals"
  on public.withdrawals for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Users insert own withdrawals"
  on public.withdrawals for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Admins update withdrawals"
  on public.withdrawals for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- =========================================================
-- PROFILES: allow public/admin read of basic info
-- =========================================================
create policy "Admins view all profiles"
  on public.profiles for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- =========================================================
-- USER ROLES: admin can view all
-- =========================================================
create policy "Admins view all roles"
  on public.user_roles for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- =========================================================
-- STORAGE BUCKETS
-- =========================================================
insert into storage.buckets (id, name, public) values
  ('listing-images', 'listing-images', true),
  ('past-questions', 'past-questions', false),
  ('payment-proofs', 'payment-proofs', false);

-- listing-images: public read, owner uploads in own folder
create policy "Listing images are public"
  on storage.objects for select
  using (bucket_id = 'listing-images');

create policy "Users upload own listing images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'listing-images' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users update own listing images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'listing-images' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users delete own listing images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'listing-images' and auth.uid()::text = (storage.foldername(name))[1]);

-- past-questions: owner reads own; admin reads all; buyers (completed purchase) read
create policy "PQ owners read own files"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'past-questions' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Admins read all PQ files"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'past-questions' and public.has_role(auth.uid(), 'admin'));

create policy "Buyers read purchased PQ files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'past-questions'
    and exists (
      select 1 from public.purchases p
      where p.user_id = auth.uid()
        and p.status in ('approved','completed')
        and p.proof_path is not null
        and p.pq_id::text = (storage.foldername(name))[2]
    )
  );

create policy "Users upload own PQ files"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'past-questions' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Owners delete own PQ files"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'past-questions' and auth.uid()::text = (storage.foldername(name))[1]);

-- payment-proofs: buyer + admin only
create policy "Buyers read own proofs"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'payment-proofs' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Admins read all proofs"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'payment-proofs' and public.has_role(auth.uid(), 'admin'));

create policy "Users upload own proofs"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'payment-proofs' and auth.uid()::text = (storage.foldername(name))[1]);
