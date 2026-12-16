create table public.rotten_australiano_ratings (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  film_title text not null check (char_length(btrim(film_title)) between 1 and 120),
  film_key text generated always as (
    lower(btrim(regexp_replace(normalize(film_title), '[[:space:]]+', ' ', 'g')))
  ) stored,
  reviewer_name text not null check (char_length(btrim(reviewer_name)) between 1 and 80),
  scores smallint[] not null,
  average numeric(3, 1) generated always as (
    round(
      (coalesce(scores[1], 0) + coalesce(scores[2], 0) + coalesce(scores[3], 0) +
       coalesce(scores[4], 0) + coalesce(scores[5], 0) + coalesce(scores[6], 0))::numeric /
      nullif(num_nonnulls(scores[1], scores[2], scores[3], scores[4], scores[5], scores[6]), 0),
      1
    )
  ) stored,
  constraint rotten_australiano_ratings_scores_check check (
    array_ndims(scores) = 1 and array_lower(scores, 1) = 1 and cardinality(scores) = 6
    and num_nonnulls(scores[1], scores[2], scores[3], scores[4], scores[5], scores[6]) > 0
    and 0 <= all(scores) and 10 >= all(scores)
  ),
  unique (user_id, film_key)
);

alter table public.rotten_australiano_ratings enable row level security;
revoke all on public.rotten_australiano_ratings from public, anon, authenticated;
grant select (id, film_title, reviewer_name, average)
  on public.rotten_australiano_ratings to anon, authenticated;
grant select (user_id, film_key) on public.rotten_australiano_ratings to authenticated;
grant insert (user_id, film_title, reviewer_name, scores),
  update (user_id, film_title, reviewer_name, scores)
  on public.rotten_australiano_ratings to authenticated;
grant usage on sequence public.rotten_australiano_ratings_id_seq to authenticated;

create policy "Anyone can read the published ratings"
  on public.rotten_australiano_ratings for select to anon, authenticated using (true);
create policy "Accounts can publish their own ratings"
  on public.rotten_australiano_ratings for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Accounts can update their own ratings"
  on public.rotten_australiano_ratings for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
