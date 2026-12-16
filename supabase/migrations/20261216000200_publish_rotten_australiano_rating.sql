create function public.rotten_australiano_publish_rating(
  p_film_title text,
  p_reviewer_name text,
  p_scores smallint[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
begin
  if caller_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  insert into public.rotten_australiano_ratings (user_id, film_title, reviewer_name, scores)
  values (caller_id, p_film_title, p_reviewer_name, p_scores)
  on conflict (user_id, film_key) do update set
    film_title = excluded.film_title,
    reviewer_name = excluded.reviewer_name,
    scores = excluded.scores;
end;
$$;

revoke all on function public.rotten_australiano_publish_rating(text, text, smallint[])
  from public, anon, authenticated;
grant execute on function public.rotten_australiano_publish_rating(text, text, smallint[])
  to authenticated;
revoke select (user_id, film_key),
  insert (user_id, film_title, reviewer_name, scores),
  update (user_id, film_title, reviewer_name, scores)
  on public.rotten_australiano_ratings from authenticated;
revoke usage on sequence public.rotten_australiano_ratings_id_seq from authenticated;
drop policy "Accounts can publish their own ratings" on public.rotten_australiano_ratings;
drop policy "Accounts can update their own ratings" on public.rotten_australiano_ratings;
