create function public.rotten_australiano_own_rating_ids()
returns setof bigint language sql stable security definer set search_path = ''
as $$ select id from public.rotten_australiano_ratings where user_id = (select auth.uid()) $$;
revoke all on function public.rotten_australiano_own_rating_ids() from public, anon;
grant execute on function public.rotten_australiano_own_rating_ids() to authenticated;

create function public.rotten_australiano_delete_rating(p_id bigint)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  delete from public.rotten_australiano_ratings where id = p_id and user_id = auth.uid();
  return found;
end;
$$;
revoke all on function public.rotten_australiano_delete_rating(bigint) from public, anon;
grant execute on function public.rotten_australiano_delete_rating(bigint) to authenticated;
