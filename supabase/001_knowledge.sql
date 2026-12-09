-- Standalone Study Solver project. Do not install in the Attendance project.
-- Expose public (not study_private) under Settings > Data API. All content is
-- public original curricular material, not student input or model output.
create schema study_private;
revoke all on schema study_private from public, anon, authenticated, service_role;
grant usage on schema study_private to anon, authenticated, service_role;

create table study_private.knowledge_documents (
  slug text primary key check (slug ~ '^[a-z0-9-]{3,80}$'),
  language text not null check (language in ('en','ta')),
  title text not null check (char_length(trim(title)) between 1 and 180),
  body text not null check (char_length(trim(body)) between 1 and 720),
  keywords text not null check (char_length(trim(keywords)) between 1 and 400),
  source_title text not null check (char_length(trim(source_title)) between 1 and 200),
  source_url text not null check (source_url ~ '^https://[^[:space:]]+$' and char_length(source_url)<=498),
  approved_at timestamptz,
  published_at timestamptz,
  check (published_at is null or (approved_at is not null and published_at >= approved_at))
);
alter table study_private.knowledge_documents enable row level security;
revoke all on table study_private.knowledge_documents from public, anon, authenticated, service_role;
grant select on table study_private.knowledge_documents to anon, authenticated;
grant select, insert, update, delete on table study_private.knowledge_documents to service_role;
create policy study_read_approved_public_notes on study_private.knowledge_documents
  for select to anon, authenticated using (
    approved_at is not null and approved_at <= statement_timestamp()
    and published_at is not null and published_at <= statement_timestamp()
  );
create index study_notes_language on study_private.knowledge_documents(language)
  where approved_at is not null and published_at is not null;

-- An invoker function retains the approved-only RLS checks. No dynamic SQL.
create function public.study_search_knowledge(
  p_terms text[], p_language text, p_limit integer default 4
) returns table(title text, excerpt text, source_title text, source_url text, language text)
language sql stable security invoker set search_path=pg_catalog as $$
  with terms as (
    select distinct lower(trim(v)) as term
    from unnest(coalesce(p_terms[1:8], array[]::text[])) as x(v)
    where char_length(trim(v)) between 2 and 48 and p_language in ('en','ta')
  )
  select n.title,n.body,n.source_title,n.source_url,n.language
  from study_private.knowledge_documents n
  cross join lateral (
    select sum(case
      when strpos(lower(n.title), t.term)>0 then 7
      when strpos(lower(n.keywords),t.term)>0 then 4
      when strpos(lower(n.body),t.term)>0 then 1 else 0 end) as score
    from terms t
  ) ranked
  where n.language=p_language and ranked.score>0
    and n.approved_at is not null and n.approved_at<=statement_timestamp()
    and n.published_at is not null and n.published_at<=statement_timestamp()
  order by ranked.score desc, n.slug
  limit least(4,greatest(1,coalesce(p_limit,4)))
$$;
revoke all on function public.study_search_knowledge(text[],text,integer) from public, anon, authenticated, service_role;
grant execute on function public.study_search_knowledge(text[],text,integer) to anon, authenticated;
