-- Shared photo likes for the UEMF Talks gallery.
-- Run this once in Supabase Dashboard > SQL Editor.

create table if not exists public.gallery_photo_likes (
  photo_id text primary key check (photo_id ~ '^uemf-talks-s4-(0[1-9]|1[0-9]|2[0-8])$'),
  like_count bigint not null default 0 check (like_count >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery_photo_votes (
  photo_id text not null references public.gallery_photo_likes(photo_id) on delete cascade,
  visitor_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (photo_id, visitor_id)
);

alter table public.gallery_photo_likes enable row level security;
alter table public.gallery_photo_votes enable row level security;

drop policy if exists "Anyone can read gallery like counts" on public.gallery_photo_likes;
create policy "Anyone can read gallery like counts"
  on public.gallery_photo_likes for select to anon, authenticated using (true);

grant select on public.gallery_photo_likes to anon, authenticated;
revoke all on public.gallery_photo_votes from anon, authenticated;

create or replace function public.get_gallery_like_state(p_visitor_id uuid)
returns table (photo_id text, like_count bigint, liked boolean)
language sql
stable
security definer
set search_path = public
as $$
  select format('uemf-talks-s4-%s', lpad(n::text, 2, '0')),
         coalesce(counts.like_count, 0),
         (votes.visitor_id is not null)
  from generate_series(1, 28) as series(n)
  left join public.gallery_photo_likes as counts
    on counts.photo_id = format('uemf-talks-s4-%s', lpad(n::text, 2, '0'))
  left join public.gallery_photo_votes as votes
    on votes.photo_id = format('uemf-talks-s4-%s', lpad(n::text, 2, '0'))
   and votes.visitor_id = p_visitor_id
  order by n;
$$;

create or replace function public.set_gallery_like(
  p_photo_id text,
  p_visitor_id uuid,
  p_liked boolean
)
returns table (photo_id text, liked boolean, like_count bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  changed_rows integer;
begin
  if p_photo_id !~ '^uemf-talks-s4-(0[1-9]|1[0-9]|2[0-8])$' then
    raise exception 'Unknown gallery photo';
  end if;

  insert into public.gallery_photo_likes (photo_id)
  values (p_photo_id)
  on conflict on constraint gallery_photo_likes_pkey do nothing;

  if p_liked then
    insert into public.gallery_photo_votes (photo_id, visitor_id)
    values (p_photo_id, p_visitor_id)
    on conflict on constraint gallery_photo_votes_pkey do nothing;
    get diagnostics changed_rows = row_count;

    if changed_rows > 0 then
      update public.gallery_photo_likes
      set like_count = gallery_photo_likes.like_count + 1, updated_at = now()
      where gallery_photo_likes.photo_id = p_photo_id;
    end if;
  else
    delete from public.gallery_photo_votes
    where gallery_photo_votes.photo_id = p_photo_id
      and gallery_photo_votes.visitor_id = p_visitor_id;
    get diagnostics changed_rows = row_count;

    if changed_rows > 0 then
      update public.gallery_photo_likes
      set like_count = greatest(gallery_photo_likes.like_count - 1, 0), updated_at = now()
      where gallery_photo_likes.photo_id = p_photo_id;
    end if;
  end if;

  return query
    select gallery_photo_likes.photo_id,
           exists (
             select 1 from public.gallery_photo_votes
             where gallery_photo_votes.photo_id = p_photo_id
               and gallery_photo_votes.visitor_id = p_visitor_id
           ),
           gallery_photo_likes.like_count
    from public.gallery_photo_likes
    where gallery_photo_likes.photo_id = p_photo_id;
end;
$$;

revoke all on function public.get_gallery_like_state(uuid) from public;
revoke all on function public.set_gallery_like(text, uuid, boolean) from public;
grant execute on function public.get_gallery_like_state(uuid) to anon, authenticated;
grant execute on function public.set_gallery_like(text, uuid, boolean) to anon, authenticated;

-- Enable realtime updates when the Supabase realtime publication is available.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'gallery_photo_likes'
     ) then
    alter publication supabase_realtime add table public.gallery_photo_likes;
  end if;
end;
$$;
