create schema if not exists prayer_private;
revoke all on schema prayer_private from public, anon, authenticated;

create table prayer_private.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  kind text not null check (kind in ('personal', 'group')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table prayer_private.memberships (
  board_id uuid not null references prayer_private.boards(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'moderator', 'member')),
  primary key (board_id, user_id)
);

create table prayer_private.prayers (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references prayer_private.boards(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  category text not null check (char_length(btrim(category)) between 1 and 100),
  body text not null check (char_length(btrim(body)) between 1 and 250),
  anonymous boolean not null,
  status text not null check (status in ('pending', 'approved', 'answered')),
  created_at timestamptz not null default now()
);

create table prayer_private.prayer_acknowledgements (
  prayer_id uuid not null references prayer_private.prayers(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (prayer_id, user_id)
);

revoke all on all tables in schema prayer_private from public, anon, authenticated;
alter table prayer_private.boards enable row level security;
alter table prayer_private.memberships enable row level security;
alter table prayer_private.prayers enable row level security;
alter table prayer_private.prayer_acknowledgements enable row level security;

create function public.create_prayer_board(board_name text, board_kind text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  new_board_id uuid;
begin
  if caller is null then raise exception 'Authentication required'; end if;
  if board_name is null or char_length(btrim(board_name)) not between 1 and 100
     or board_kind is null or board_kind not in ('personal', 'group') then
    raise exception 'Invalid board';
  end if;
  insert into prayer_private.boards (name, kind, created_by)
    values (btrim(board_name), board_kind, caller) returning id into new_board_id;
  insert into prayer_private.memberships (board_id, user_id, role)
    values (new_board_id, caller, 'admin');
  return new_board_id;
end;
$$;

create function public.list_prayer_boards()
returns table (id uuid, name text, kind text, role text)
language sql stable security definer set search_path = ''
as $$
  select b.id, b.name, b.kind, m.role
  from prayer_private.boards b
  join prayer_private.memberships m on m.board_id = b.id
  where m.user_id = auth.uid()
  order by b.created_at, b.id;
$$;

create function public.add_prayer_board_member(target_board uuid, target_user uuid, member_role text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from prayer_private.memberships m
    join prayer_private.boards b on b.id = m.board_id
    where m.board_id = target_board and m.user_id = auth.uid()
      and m.role = 'admin' and b.kind = 'group'
  ) then raise exception 'Not authorized'; end if;
  if member_role is null or member_role not in ('member', 'moderator') then
    raise exception 'Invalid member role';
  end if;
  insert into prayer_private.memberships (board_id, user_id, role)
    values (target_board, target_user, member_role);
end;
$$;

create function public.submit_prayer(target_board uuid, prayer_category text, generalized_text text, is_anonymous boolean, privacy_confirmed boolean)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  board_kind text;
  new_prayer_id uuid;
begin
  select b.kind into board_kind
    from prayer_private.boards b
    join prayer_private.memberships m on m.board_id = b.id
    where b.id = target_board and m.user_id = caller;
  if board_kind is null then raise exception 'Not authorized'; end if;
  if privacy_confirmed is distinct from true or is_anonymous is null
     or generalized_text is null or char_length(btrim(generalized_text)) not between 1 and 250
     or cardinality(regexp_split_to_array(btrim(generalized_text), '\s+')) > 25
     or prayer_category is null or char_length(btrim(prayer_category)) not between 1 and 100 then
    raise exception 'Invalid prayer or privacy confirmation';
  end if;
  insert into prayer_private.prayers (board_id, author_id, category, body, anonymous, status)
    values (target_board, caller, btrim(prayer_category), btrim(generalized_text), is_anonymous,
      case when board_kind = 'personal' then 'approved' else 'pending' end)
    returning id into new_prayer_id;
  return new_prayer_id;
end;
$$;

create function public.prayer_board_feed(target_board uuid)
returns table (id uuid, category text, body text, anonymous boolean, status text,
               author_id uuid, is_mine boolean, prayed_count bigint, i_prayed boolean, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.category, p.body, p.anonymous, p.status,
    case when not p.anonymous or p.author_id = auth.uid() or m.role in ('admin', 'moderator')
      then p.author_id else null end,
    p.author_id = auth.uid(),
    (select count(*) from prayer_private.prayer_acknowledgements a where a.prayer_id = p.id),
    exists (select 1 from prayer_private.prayer_acknowledgements a where a.prayer_id = p.id and a.user_id = auth.uid()),
    p.created_at
  from prayer_private.prayers p
  join prayer_private.memberships m on m.board_id = p.board_id and m.user_id = auth.uid()
  where p.board_id = target_board
    and (p.status <> 'pending' or p.author_id = auth.uid() or m.role in ('admin', 'moderator'))
  order by p.created_at desc, p.id;
$$;

create function public.review_prayer(target_prayer uuid, approve boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if approve is distinct from true then raise exception 'Approval required'; end if;
  update prayer_private.prayers p set status = 'approved'
  where p.id = target_prayer and p.status = 'pending'
    and exists (select 1 from prayer_private.memberships m
      where m.board_id = p.board_id and m.user_id = auth.uid() and m.role in ('admin', 'moderator'));
  if not found then raise exception 'Not authorized or prayer is not pending'; end if;
end;
$$;

create function public.mark_prayer_answered(target_prayer uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  update prayer_private.prayers p set status = 'answered'
  where p.id = target_prayer and p.status = 'approved' and p.author_id = auth.uid()
    and exists (select 1 from prayer_private.memberships m where m.board_id = p.board_id and m.user_id = auth.uid());
  if not found then raise exception 'Not authorized or prayer is not active'; end if;
end;
$$;

create function public.set_prayer_acknowledgement(target_prayer uuid, prayed boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if prayed is null or not exists (
    select 1 from prayer_private.prayers p
    join prayer_private.memberships m on m.board_id = p.board_id and m.user_id = auth.uid()
    where p.id = target_prayer and p.status = 'approved'
  ) then raise exception 'Not authorized or prayer is not active'; end if;
  if prayed then
    insert into prayer_private.prayer_acknowledgements (prayer_id, user_id)
      values (target_prayer, auth.uid()) on conflict do nothing;
  else
    delete from prayer_private.prayer_acknowledgements
      where prayer_id = target_prayer and user_id = auth.uid();
  end if;
end;
$$;

revoke all on function public.create_prayer_board(text, text) from public, anon;
revoke all on function public.list_prayer_boards() from public, anon;
revoke all on function public.add_prayer_board_member(uuid, uuid, text) from public, anon;
revoke all on function public.submit_prayer(uuid, text, text, boolean, boolean) from public, anon;
revoke all on function public.prayer_board_feed(uuid) from public, anon;
revoke all on function public.review_prayer(uuid, boolean) from public, anon;
revoke all on function public.mark_prayer_answered(uuid) from public, anon;
revoke all on function public.set_prayer_acknowledgement(uuid, boolean) from public, anon;
grant execute on function public.create_prayer_board(text, text) to authenticated;
grant execute on function public.list_prayer_boards() to authenticated;
grant execute on function public.add_prayer_board_member(uuid, uuid, text) to authenticated;
grant execute on function public.submit_prayer(uuid, text, text, boolean, boolean) to authenticated;
grant execute on function public.prayer_board_feed(uuid) to authenticated;
grant execute on function public.review_prayer(uuid, boolean) to authenticated;
grant execute on function public.mark_prayer_answered(uuid) to authenticated;
grant execute on function public.set_prayer_acknowledgement(uuid, boolean) to authenticated;
