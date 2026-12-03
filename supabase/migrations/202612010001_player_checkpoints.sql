create table if not exists public.player_checkpoints (
    user_id uuid not null references auth.users(id) on delete cascade,
    episode smallint not null check (episode in (1, 2)),
    format_version integer not null check (
        (episode = 1 and format_version = 5) or (episode = 2 and format_version = 1)
    ),
    revision bigint not null default 1 check (revision > 0),
    snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
    updated_at timestamptz not null default now(),
    primary key (user_id, episode)
);

alter table public.player_checkpoints enable row level security;
revoke all on public.player_checkpoints from anon, authenticated;
grant select on public.player_checkpoints to authenticated;
create policy "read own checkpoints" on public.player_checkpoints
    for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.save_player_checkpoint(
    p_episode smallint,
    p_format_version integer,
    p_snapshot jsonb
) returns bigint
language plpgsql
-- Definer, not invoker: `authenticated` holds only the select grant and the read policy below, so an invoker-rights
-- function cannot insert or update and every save would fail with permission denied. The body is still owner-scoped,
-- because it derives the row from auth.uid() and never takes a user_id argument.
security definer
set search_path = ''
as $$
declare
    account_id uuid := auth.uid();
    next_revision bigint;
begin
    if account_id is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
    if p_episode not in (1, 2)
       or (p_episode = 1 and p_format_version <> 5)
       or (p_episode = 2 and p_format_version <> 1)
       or p_snapshot is null
       or jsonb_typeof(p_snapshot) <> 'object'
       or pg_column_size(p_snapshot) > 60000 then
        raise exception 'Invalid checkpoint.' using errcode = '22023';
    end if;
    insert into public.player_checkpoints(user_id, episode, format_version, revision, snapshot)
    values (account_id, p_episode, p_format_version, 1, p_snapshot)
    on conflict (user_id, episode) do update
        set format_version = excluded.format_version,
            revision = public.player_checkpoints.revision + 1,
            snapshot = excluded.snapshot,
            updated_at = now()
    returning revision into next_revision;
    return next_revision;
end;
$$;
revoke all on function public.save_player_checkpoint(smallint, integer, jsonb) from public, anon;
grant execute on function public.save_player_checkpoint(smallint, integer, jsonb) to authenticated;

create or replace function public.delete_player_checkpoint(p_episode smallint)
returns void
language plpgsql
-- Definer for the same reason as the save function; the delete is restricted to auth.uid()'s own row.
security definer
set search_path = ''
as $$
begin
    if auth.uid() is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
    if p_episode not in (1, 2) then raise exception 'Invalid episode.' using errcode = '22023'; end if;
    delete from public.player_checkpoints
    where user_id = auth.uid() and episode = p_episode;
end;
$$;
revoke all on function public.delete_player_checkpoint(smallint) from public, anon;
grant execute on function public.delete_player_checkpoint(smallint) to authenticated;
