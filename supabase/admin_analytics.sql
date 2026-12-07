-- Anonymous site and gallery analytics. Run once in the Supabase SQL editor.
-- Stores random visitor/session IDs only; no names, email addresses, or phone numbers.
create table if not exists public.site_analytics_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('page_view', 'photo_view', 'download')),
  event_key text not null,
  visitor_id uuid not null,
  session_id uuid not null,
  created_at timestamptz not null default now(),
  dedupe_key text unique
);

alter table public.site_analytics_events enable row level security;
revoke all on public.site_analytics_events from anon, authenticated;

create or replace function public.record_site_analytics(
  p_event_type text,
  p_event_key text,
  p_visitor_id uuid,
  p_session_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  safe_key text;
  once_key text;
begin
  if p_event_type not in ('page_view', 'photo_view', 'download') then
    raise exception 'Invalid analytics event';
  end if;
  if p_event_type = 'page_view' and p_event_key not in ('/', '/galerie', '/le-debat', '/chrono', '/bureau') then
    raise exception 'Invalid page';
  end if;
  if p_event_type in ('photo_view', 'download') and p_event_key !~ '^uemf-talks-s4-(0[1-9]|1[0-9]|2[0-8])$' then
    raise exception 'Invalid photo';
  end if;

  safe_key := p_event_key;
  once_key := case when p_event_type = 'download' then null
    else p_event_type || ':' || safe_key || ':' || p_session_id::text end;

  insert into public.site_analytics_events(event_type, event_key, visitor_id, session_id, dedupe_key)
  values (p_event_type, safe_key, p_visitor_id, p_session_id, once_key)
  on conflict (dedupe_key) do nothing;
end;
$$;

create or replace function public.get_admin_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare result jsonb;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    raise exception 'Not authorized';
  end if;
  select jsonb_build_object(
    'page_views', (select count(*) from public.site_analytics_events where event_type = 'page_view'),
    'unique_visitors', (select count(distinct visitor_id) from public.site_analytics_events),
    'photo_views', (select count(*) from public.site_analytics_events where event_type = 'photo_view'),
    'downloads', (select count(*) from public.site_analytics_events where event_type = 'download'),
    'photos', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'photo_id', photos.photo_id,
        'likes', coalesce(likes.like_count, 0),
        'views', coalesce(events.views, 0),
        'downloads', coalesce(events.downloads, 0)
      ) order by photos.photo_id), '[]'::jsonb)
      from (select format('uemf-talks-s4-%s', lpad(n::text, 2, '0')) as photo_id from generate_series(1,28) n) photos
      left join public.gallery_photo_likes likes on likes.photo_id = photos.photo_id
      left join (
        select event_key,
          count(*) filter (where event_type = 'photo_view') as views,
          count(*) filter (where event_type = 'download') as downloads
        from public.site_analytics_events
        where event_type in ('photo_view', 'download')
        group by event_key
      ) events on events.event_key = photos.photo_id
    )
  ) into result;
  return result;
end;
$$;

grant execute on function public.record_site_analytics(text, text, uuid, uuid) to anon, authenticated;
grant execute on function public.get_admin_analytics() to authenticated;
