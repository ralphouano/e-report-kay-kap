-- Enable Row Level Security (RLS)
alter table public.reports enable row level security;
alter table public.hotlines enable row level security;

-- Reports select and insert policies
create policy "Users can insert their own reports"
on public.reports for insert
with check (auth.uid() = user_id);

create policy "Users can read own reports or addressed public reports"
on public.reports for select
using (
  auth.uid() = user_id 
  or (status = 'addressed' and flagged_for_review = false)
);

-- Hotlines read-only policy for users, manage policy for officials
create policy "Anyone can read hotlines"
on public.hotlines for select
using (true);

create policy "Officials can manage hotlines"
on public.hotlines for all
using (auth.jwt() -> 'app_metadata' ->> 'role' = 'official');

-- Private Storage Bucket RLS
create policy "Users can read media if they can read the report"
on storage.objects for select
using (
  bucket_id = 'incident-media' 
  and split_part(name, '/', 2) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  and exists (
    select 1 from public.reports
    where id = (split_part(name, '/', 2))::uuid
    and (auth.uid() = user_id or status = 'addressed')
  )
);

-- Realtime Publication for reports table
begin;
  drop publication if exists supabase_realtime;
  create publication supabase_realtime;
commit;
alter publication supabase_realtime add table public.reports;
