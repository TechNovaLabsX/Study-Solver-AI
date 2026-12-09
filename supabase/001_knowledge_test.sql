-- Disposable Study Solver Supabase database; first apply migration only.
-- psql -v ON_ERROR_STOP=1 -f study-knowledge-rls.test.sql
begin;
insert into study_private.knowledge_documents
(slug,language,title,body,keywords,source_title,source_url,approved_at,published_at)
values
('rls-test-approved','en','Sample xylophone','Approved public sample.','sample xylophone','Synthetic source','https://example.invalid/sample',statement_timestamp(),statement_timestamp()),
('rls-test-draft','en','Draft xylophone','Draft sample.','sample xylophone','Synthetic source','https://example.invalid/draft',null,null),
('rls-test-future','en','Scheduled xylophone','Not public yet.','sample xylophone','Synthetic source','https://example.invalid/future',statement_timestamp(),statement_timestamp()+interval '1 day'),
('rls-test-ta','ta','Xylophone Tamil fixture','Separate language sample.','sample xylophone','Synthetic source','https://example.invalid/ta',statement_timestamp(),statement_timestamp());
set local role anon;
do $$
begin
  if (select count(*) from public.study_search_knowledge(array['xylophone'],'en',40)) <> 1 then
    raise exception 'Anon must see only one approved published matching English row';
  end if;
  if exists (select 1 from public.study_search_knowledge(array['xylophone'],'xx',4)) then
    raise exception 'Invalid language must return no results';
  end if;
  if exists (select 1 from study_private.knowledge_documents where slug in ('rls-test-draft','rls-test-future')) then
    raise exception 'Direct database select must respect RLS too';
  end if;
  begin
    update study_private.knowledge_documents set title='unauthorized' where slug='rls-test-approved';
    raise exception 'Anon update unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;
set local role authenticated;
do $$
begin
  if (select count(*) from public.study_search_knowledge(array['xylophone'],'ta',4)) <> 1 then
    raise exception 'Authenticated retrieval must respect the requested language';
  end if;
  begin
    delete from study_private.knowledge_documents where slug='rls-test-approved';
    raise exception 'Authenticated delete unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;
rollback;
