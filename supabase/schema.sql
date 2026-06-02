-- DashMetrics initial schema for Supabase PostgreSQL.
-- Apply this file in the Supabase SQL editor or with `supabase db push`.

create extension if not exists pgcrypto;

create table if not exists public.dashboards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0 and char_length(name) <= 120),
  description text,
  color text not null default '#2563eb' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  share_token text not null unique default encode(gen_random_bytes(24), 'hex'),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.metrics (
  id uuid primary key default gen_random_uuid(),
  dashboard_id uuid not null references public.dashboards(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0 and char_length(name) <= 120),
  unit text not null default '',
  color text not null default '#2563eb' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (dashboard_id, name)
);

create table if not exists public.data_points (
  id uuid primary key default gen_random_uuid(),
  metric_id uuid not null references public.metrics(id) on delete cascade,
  date date not null,
  value numeric(18, 4) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (metric_id, date)
);

create index if not exists dashboards_user_id_idx on public.dashboards(user_id);
create index if not exists dashboards_share_token_idx on public.dashboards(share_token);
create index if not exists metrics_dashboard_id_idx on public.metrics(dashboard_id);
create index if not exists data_points_metric_id_date_idx on public.data_points(metric_id, date);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists dashboards_set_updated_at on public.dashboards;
create trigger dashboards_set_updated_at
before update on public.dashboards
for each row execute function public.set_updated_at();

drop trigger if exists metrics_set_updated_at on public.metrics;
create trigger metrics_set_updated_at
before update on public.metrics
for each row execute function public.set_updated_at();

drop trigger if exists data_points_set_updated_at on public.data_points;
create trigger data_points_set_updated_at
before update on public.data_points
for each row execute function public.set_updated_at();

alter table public.dashboards enable row level security;
alter table public.metrics enable row level security;
alter table public.data_points enable row level security;

drop policy if exists "Dashboard owners can read" on public.dashboards;
create policy "Dashboard owners can read"
on public.dashboards
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "Dashboard owners can insert" on public.dashboards;
create policy "Dashboard owners can insert"
on public.dashboards
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "Dashboard owners can update" on public.dashboards;
create policy "Dashboard owners can update"
on public.dashboards
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "Dashboard owners can delete" on public.dashboards;
create policy "Dashboard owners can delete"
on public.dashboards
for delete
to authenticated
using (user_id = auth.uid());

drop policy if exists "Dashboard owners can read metrics" on public.metrics;
create policy "Dashboard owners can read metrics"
on public.metrics
for select
to authenticated
using (
  exists (
    select 1
    from public.dashboards dashboards
    where dashboards.id = metrics.dashboard_id
      and dashboards.user_id = auth.uid()
  )
);

drop policy if exists "Dashboard owners can insert metrics" on public.metrics;
create policy "Dashboard owners can insert metrics"
on public.metrics
for insert
to authenticated
with check (
  exists (
    select 1
    from public.dashboards dashboards
    where dashboards.id = metrics.dashboard_id
      and dashboards.user_id = auth.uid()
  )
);

drop policy if exists "Dashboard owners can update metrics" on public.metrics;
create policy "Dashboard owners can update metrics"
on public.metrics
for update
to authenticated
using (
  exists (
    select 1
    from public.dashboards dashboards
    where dashboards.id = metrics.dashboard_id
      and dashboards.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.dashboards dashboards
    where dashboards.id = metrics.dashboard_id
      and dashboards.user_id = auth.uid()
  )
);

drop policy if exists "Dashboard owners can delete metrics" on public.metrics;
create policy "Dashboard owners can delete metrics"
on public.metrics
for delete
to authenticated
using (
  exists (
    select 1
    from public.dashboards dashboards
    where dashboards.id = metrics.dashboard_id
      and dashboards.user_id = auth.uid()
  )
);

drop policy if exists "Dashboard owners can read data points" on public.data_points;
create policy "Dashboard owners can read data points"
on public.data_points
for select
to authenticated
using (
  exists (
    select 1
    from public.metrics metrics
    join public.dashboards dashboards on dashboards.id = metrics.dashboard_id
    where metrics.id = data_points.metric_id
      and dashboards.user_id = auth.uid()
  )
);

drop policy if exists "Dashboard owners can insert data points" on public.data_points;
create policy "Dashboard owners can insert data points"
on public.data_points
for insert
to authenticated
with check (
  exists (
    select 1
    from public.metrics metrics
    join public.dashboards dashboards on dashboards.id = metrics.dashboard_id
    where metrics.id = data_points.metric_id
      and dashboards.user_id = auth.uid()
  )
);

drop policy if exists "Dashboard owners can update data points" on public.data_points;
create policy "Dashboard owners can update data points"
on public.data_points
for update
to authenticated
using (
  exists (
    select 1
    from public.metrics metrics
    join public.dashboards dashboards on dashboards.id = metrics.dashboard_id
    where metrics.id = data_points.metric_id
      and dashboards.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.metrics metrics
    join public.dashboards dashboards on dashboards.id = metrics.dashboard_id
    where metrics.id = data_points.metric_id
      and dashboards.user_id = auth.uid()
  )
);

drop policy if exists "Dashboard owners can delete data points" on public.data_points;
create policy "Dashboard owners can delete data points"
on public.data_points
for delete
to authenticated
using (
  exists (
    select 1
    from public.metrics metrics
    join public.dashboards dashboards on dashboards.id = metrics.dashboard_id
    where metrics.id = data_points.metric_id
      and dashboards.user_id = auth.uid()
  )
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.dashboards to authenticated;
grant select, insert, update, delete on public.metrics to authenticated;
grant select, insert, update, delete on public.data_points to authenticated;

-- Public sharing is exposed only through this token-gated read-only function.
-- RLS policies above do not make all public dashboards directly selectable by anon.
create or replace function public.get_public_dashboard(p_share_token text)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'dashboard', jsonb_build_object(
          'id', dashboards.id,
          'name', dashboards.name,
          'description', dashboards.description,
          'color', dashboards.color,
          'shareToken', dashboards.share_token,
          'isPublic', dashboards.is_public
        ),
        'series', coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'metric', jsonb_build_object(
                  'id', metrics.id,
                  'dashboardId', metrics.dashboard_id,
                  'name', metrics.name,
                  'unit', metrics.unit,
                  'color', metrics.color
                ),
                'points', coalesce(
                  (
                    select jsonb_agg(
                      jsonb_build_object(
                        'id', data_points.id,
                        'metricId', data_points.metric_id,
                        'date', data_points.date,
                        'value', data_points.value
                      )
                      order by data_points.date
                    )
                    from public.data_points
                    where data_points.metric_id = metrics.id
                  ),
                  '[]'::jsonb
                )
              )
              order by metrics.created_at
            )
            from public.metrics
            where metrics.dashboard_id = dashboards.id
          ),
          '[]'::jsonb
        )
      )
      from public.dashboards
      where dashboards.share_token = p_share_token
        and dashboards.is_public = true
      limit 1
    ),
    '{}'::jsonb
  );
$$;

revoke all on function public.get_public_dashboard(text) from public;
grant execute on function public.get_public_dashboard(text) to anon, authenticated;

notify pgrst, 'reload schema';
