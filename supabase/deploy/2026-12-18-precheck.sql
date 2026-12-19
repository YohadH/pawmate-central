-- PawMate — PRECHECK for the 2026-12-18 catch-up bundle (PAW-DEPLOY-1)
-- HOW TO RUN: paste into the Supabase dashboard SQL editor and press Run, BEFORE the bundle.
-- READ-ONLY: one SELECT, changes nothing. Shows one row per expected object
-- (present = true/false) and, at the end, rows starting with "data:" that say which
-- rows the bundle WILL change on this database.
-- Rows starting with "prereq:" must all be true; if one is false, stop and report it.

with expected(kind, schema_name, obj, sub, src) as (
  values
  -- prerequisites from 20260316 (the bundle does not create these)
  ('prereq:table', 'auth', 'users', null, '20260316'),
  ('prereq:table', 'public', 'profiles', null, '20260316'),
  ('prereq:table', 'public', 'dog_profiles', null, '20260316'),
  ('prereq:table', 'public', 'site_content', null, '20260316'),
  ('prereq:table', 'public', 'blog_articles', null, '20260316'),
  ('prereq:table', 'public', 'marketplace_providers', null, '20260316'),
  ('prereq:table', 'public', 'marketplace_reviews', null, '20260316'),
  ('prereq:table', 'public', 'marketplace_categories', null, '20260316'),
  ('prereq:table', 'public', 'analytics_events', null, '20260316'),
  ('prereq:function', 'public', 'handle_updated_at', null, '20260316'),
  -- 20260321_growth_and_editor_fields
  ('column', 'public', 'blog_articles', 'content_html', '20260321_growth'),
  ('column', 'public', 'blog_articles', 'checklist_enabled', '20260321_growth'),
  ('column', 'public', 'blog_articles', 'checklist_label', '20260321_growth'),
  ('column', 'public', 'blog_articles', 'checklist_file_url', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'business_logo', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'profile_image', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'contact_name', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'first_name', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'last_name', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'slogan', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'first_meeting_price', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'price_range_label', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'pricing_options', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'client_tags', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'embedded_videos', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'feature_access', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'plan_key', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'pilot_free_until', '20260321_growth'),
  ('column', 'public', 'marketplace_providers', 'hide_availability', '20260321_growth'),
  ('table', 'public', 'marketplace_subscription_plans', null, '20260321_growth'),
  ('table', 'public', 'contact_submissions', null, '20260321_growth'),
  ('trigger', 'public', 'marketplace_subscription_plans', 'marketplace_subscription_plans_set_updated_at', '20260321_growth'),
  ('trigger', 'public', 'contact_submissions', 'contact_submissions_set_updated_at', '20260321_growth'),
  ('policy', 'public', 'marketplace_subscription_plans', 'marketplace_subscription_plans_public_read', '20260321_growth'),
  ('policy', 'public', 'marketplace_subscription_plans', 'marketplace_subscription_plans_admin_manage', '20260321_growth'),
  ('policy', 'public', 'contact_submissions', 'contact_submissions_public_insert', '20260321_growth'),
  ('policy', 'public', 'contact_submissions', 'contact_submissions_admin_read', '20260321_growth'),
  ('policy', 'public', 'contact_submissions', 'contact_submissions_admin_manage', '20260321_growth'),
  -- 20260321_unique_analytics
  ('column', 'public', 'analytics_events', 'visitor_key', '20260321_unique_analytics'),
  ('index', 'public', 'analytics_events', 'analytics_events_unique_visitor_event', '20260321_unique_analytics'),
  -- 20260615 / 20260616
  ('column', 'public', 'marketplace_providers', 'accepts_dog_sizes', '20260615'),
  ('column', 'public', 'marketplace_providers', 'accepts_energy_levels', '20260615'),
  ('column', 'public', 'marketplace_providers', 'accepts_reactivity_levels', '20260615'),
  ('column', 'public', 'marketplace_providers', 'accepts_aggression', '20260615'),
  ('column', 'public', 'marketplace_providers', 'accepts_puppies', '20260615'),
  ('column', 'public', 'marketplace_providers', 'accepts_unneutered', '20260615'),
  ('column', 'public', 'marketplace_providers', 'accepts_anxious_dogs', '20260615'),
  ('column', 'public', 'marketplace_providers', 'avoids_dog_types', '20260615'),
  ('column', 'public', 'dog_profiles', 'energy_level', '20260615'),
  ('column', 'public', 'dog_profiles', 'sleep_place', '20260615'),
  ('column', 'public', 'dog_profiles', 'stranger_behavior', '20260615'),
  ('column', 'public', 'dog_profiles', 'dog_behavior', '20260615'),
  ('column', 'public', 'dog_profiles', 'sensitivities', '20260615'),
  ('column', 'public', 'dog_profiles', 'main_problem', '20260615'),
  ('column', 'public', 'dog_profiles', 'neutered_spayed', '20260615'),
  ('column', 'public', 'dog_profiles', 'weight', '20260615'),
  ('column', 'public', 'dog_profiles', 'notes', '20260615'),
  ('column', 'public', 'dog_profiles', 'reactivity_level', '20260616'),
  -- 20260818
  ('column', 'public', 'analytics_events', 'category', '20260818_analytics_event_context'),
  ('column', 'public', 'analytics_events', 'city', '20260818_analytics_event_context'),
  ('constraint', 'public', 'blog_articles', 'blog_articles_slug_no_comma_or_space', '20260818_blog_slug'),
  ('function', 'public', 'enforce_profiles_role_immutable', null, '20260818_role_escalation'),
  ('trigger', 'public', 'profiles', 'profiles_enforce_role_immutable', '20260818_role_escalation'),
  ('function', 'public', 'handle_new_user', null, '20260818_role_escalation_insert'),
  ('trigger', 'auth', 'users', 'on_auth_user_created', '20260818_role_escalation_insert'),
  ('column', 'public', 'marketplace_providers', 'claim_status', '20260818_provider_claims'),
  ('column', 'public', 'marketplace_providers', 'source', '20260818_provider_claims'),
  ('column', 'public', 'marketplace_providers', 'source_ref', '20260818_provider_claims'),
  ('column', 'public', 'marketplace_providers', 'claimed_by', '20260818_provider_claims'),
  ('column', 'public', 'marketplace_providers', 'claim_token', '20260818_provider_claims'),
  ('column', 'public', 'marketplace_providers', 'claimed_at', '20260818_provider_claims'),
  ('table', 'public', 'marketplace_provider_claims', null, '20260818_provider_claims'),
  ('index', 'public', 'marketplace_provider_claims', 'marketplace_provider_claims_provider_id_idx', '20260818_provider_claims'),
  ('trigger', 'public', 'marketplace_provider_claims', 'marketplace_provider_claims_set_updated_at', '20260818_provider_claims'),
  ('policy', 'public', 'marketplace_provider_claims', 'marketplace_provider_claims_public_insert', '20260818_provider_claims'),
  ('policy', 'public', 'marketplace_provider_claims', 'marketplace_provider_claims_admin_read', '20260818_provider_claims'),
  ('policy', 'public', 'marketplace_provider_claims', 'marketplace_provider_claims_admin_manage', '20260818_provider_claims'),
  -- 20261218_pawmate_leads
  ('table', 'public', 'marketplace_leads', null, '20261218_leads'),
  ('table', 'public', 'marketplace_provider_lead_balance', null, '20261218_leads'),
  ('table', 'public', 'marketplace_lead_credit_adjustments', null, '20261218_leads'),
  ('column', 'public', 'marketplace_leads', 'needs_review', '20261218_leads'),
  ('column', 'public', 'marketplace_leads', 'review_reason', '20261218_leads'),
  ('index', 'public', 'marketplace_leads', 'marketplace_leads_provider_status_created_idx', '20261218_leads'),
  ('index', 'public', 'marketplace_leads', 'marketplace_leads_provider_created_idx', '20261218_leads'),
  ('index', 'public', 'marketplace_leads', 'marketplace_leads_dedupe_idx', '20261218_leads'),
  ('index', 'public', 'marketplace_leads', 'marketplace_leads_visitor_created_idx', '20261218_leads'),
  ('index', 'public', 'marketplace_leads', 'marketplace_leads_ip_created_idx', '20261218_leads'),
  ('index', 'public', 'marketplace_lead_credit_adjustments', 'marketplace_lead_credit_adjustments_provider_idx', '20261218_leads'),
  ('trigger', 'public', 'marketplace_leads', 'marketplace_leads_set_updated_at', '20261218_leads'),
  ('function', 'public', 'is_lead_provider_owner', null, '20261218_leads'),
  ('function', 'public', 'record_lead', null, '20261218_leads'),
  ('function', 'public', 'admin_adjust_lead_credits', null, '20261218_leads'),
  ('function', 'public', 'admin_set_provider_owner', null, '20261218_leads'),
  ('function', 'public', 'my_lead_providers', null, '20261218_leads'),
  ('function', 'public', 'lead_totals', null, '20261218_leads'),
  ('policy', 'public', 'marketplace_leads', 'marketplace_leads_owner_read', '20261218_leads'),
  ('policy', 'public', 'marketplace_leads', 'marketplace_leads_admin_read', '20261218_leads'),
  ('policy', 'public', 'marketplace_leads', 'marketplace_leads_admin_update', '20261218_leads'),
  ('policy', 'public', 'marketplace_provider_lead_balance', 'marketplace_provider_lead_balance_owner_read', '20261218_leads'),
  ('policy', 'public', 'marketplace_provider_lead_balance', 'marketplace_provider_lead_balance_admin_read', '20261218_leads'),
  ('policy', 'public', 'marketplace_lead_credit_adjustments', 'marketplace_lead_credit_adjustments_owner_read', '20261218_leads'),
  ('policy', 'public', 'marketplace_lead_credit_adjustments', 'marketplace_lead_credit_adjustments_admin_read', '20261218_leads')
),
objects as (
  select e.kind as item_kind, e.src,
    e.schema_name || '.' || e.obj || coalesce('.' || e.sub, '') as item,
    case
      when e.kind in ('table', 'prereq:table') then exists (
        select 1 from information_schema.tables t where t.table_schema = e.schema_name and t.table_name = e.obj)
      when e.kind = 'column' then exists (
        select 1 from information_schema.columns c
        where c.table_schema = e.schema_name and c.table_name = e.obj and c.column_name = e.sub)
      when e.kind in ('function', 'prereq:function') then exists (
        select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = e.schema_name and p.proname = e.obj)
      when e.kind = 'trigger' then exists (
        select 1 from pg_trigger tg join pg_class cl on cl.oid = tg.tgrelid join pg_namespace n on n.oid = cl.relnamespace
        where n.nspname = e.schema_name and cl.relname = e.obj and tg.tgname = e.sub and not tg.tgisinternal)
      when e.kind = 'policy' then exists (
        select 1 from pg_policies pp where pp.schemaname = e.schema_name and pp.tablename = e.obj and pp.policyname = e.sub)
      when e.kind = 'index' then exists (
        select 1 from pg_indexes i where i.schemaname = e.schema_name and i.tablename = e.obj and i.indexname = e.sub)
      when e.kind = 'constraint' then exists (
        select 1 from pg_constraint k join pg_class cl on cl.oid = k.conrelid join pg_namespace n on n.oid = cl.relnamespace
        where n.nspname = e.schema_name and cl.relname = e.obj and k.conname = e.sub)
    end as present
  from expected e
),
logic as (
  select 'policy rule' as item_kind, '20260822' as src,
    'public.marketplace_providers public_read limited to published rows' as item,
    exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'marketplace_providers'
            and policyname = 'marketplace_providers_public_read' and qual like '%is_published%') as present
  union all
  select 'policy rule', '20260822', 'public.marketplace_reviews public_read limited to published rows',
    exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'marketplace_reviews'
            and policyname = 'marketplace_reviews_public_read' and qual like '%published%')
  union all
  select 'function rule', '20260818_role_escalation_insert', 'public.handle_new_user ignores signup role metadata',
    exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'handle_new_user')
    and not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'handle_new_user' and p.prosrc like '%>> ''role''%')
  union all
  select 'grant rule', '20260819', 'anon has no table-level SELECT on public.marketplace_providers (step 4 lockdown; false is normal before step 4)',
    not exists (select 1 from information_schema.role_table_grants
                where table_schema = 'public' and table_name = 'marketplace_providers'
                  and grantee in ('anon', 'PUBLIC') and privilege_type = 'SELECT')
),
has_col as (
  select
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'analytics_events' and column_name = 'visitor_key') as visitor_key,
    exists (select 1 from pg_indexes where schemaname = 'public' and indexname = 'analytics_events_unique_visitor_event') as uniq_idx,
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'marketplace_providers' and column_name = 'claim_status') as claim_status,
    exists (select 1 from pg_constraint where conname = 'blog_articles_slug_no_comma_or_space') as slug_check,
    exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'marketplace_subscription_plans') as plans
),
data_rows as (
  select 'data' as item_kind, '20260321_unique_analytics' as src,
    'data: analytics duplicate rows to delete' as item,
    case
      when (select visitor_key from has_col) and not (select uniq_idx from has_col) then
        substring(query_to_xml(
          'select count(*) as n from public.analytics_events a where exists (select 1 from public.analytics_events b
             where a.provider_id = b.provider_id and a.event_type = b.event_type and a.visitor_key = b.visitor_key
               and (a.created_at > b.created_at or (a.created_at = b.created_at and a.id > b.id)))',
          false, true, '')::text from '<n>(\d+)</n>')
      else '0 (no duplicates possible in this state)'
    end as detail
  union all
  select 'data', '20260321_unique_analytics', 'data: analytics rows that get visitor_key = id',
    case when (select visitor_key from has_col) then
      substring(query_to_xml('select count(*) as n from public.analytics_events where visitor_key is null', false, true, '')::text from '<n>(\d+)</n>')
    else (select count(*)::text from public.analytics_events) || ' (column is new: all rows)' end
  union all
  select 'data', '20260321_growth', 'data: subscription plans that will be inserted (existing ones are never changed)',
    case when (select plans from has_col) then
      substring(query_to_xml($q$select count(*) as n from unnest(array['pilot-free','starter','pro']) k
        where not exists (select 1 from public.marketplace_subscription_plans p where p.key = k)$q$, false, true, '')::text from '<n>(\d+)</n>')
    else '3 (table is new)' end
  union all
  select 'data', '20260818_blog_slug', 'data: blog articles that will be renamed (old comma slugs)',
    (select count(*)::text || coalesce(': ' || string_agg(slug, ' | '), '') from public.blog_articles
     where slug in ('פנסיון, פנסיון אילוף, פנסיון ביתי', 'אילוף כלבים, מאלף כלבים, מאלפת כלבים',
                    'אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת', 'אילוף גורים, חינוך גורים, גור כלבים', 'חנות חיות'))
  union all
  select 'data', '20260818_blog_slug', 'data: homepage_article_slugs will be rewritten',
    (select case when count(*) > 0 then 'yes, current value: ' || max(value::text) else 'no' end
     from public.site_content where key = 'homepage_article_slugs' and jsonb_typeof(value) = 'array'
       and value ?| array['פנסיון, פנסיון אילוף, פנסיון ביתי', 'אילוף כלבים, מאלף כלבים, מאלפת כלבים',
                          'אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת', 'אילוף גורים, חינוך גורים, גור כלבים',
                          'חנות חיות', 'פנסיון'])
  union all
  select 'data', '20260818_blog_slug', 'data: OTHER blog slugs with comma/space (constraint goes in NOT VALID; fix by hand)',
    (select count(*)::text || coalesce(': ' || string_agg(slug, ' | '), '') from public.blog_articles
     where slug ~ '[,\s]' and not (select slug_check from has_col)
       and slug not in ('פנסיון, פנסיון אילוף, פנסיון ביתי', 'אילוף כלבים, מאלף כלבים, מאלפת כלבים',
                        'אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת', 'אילוף גורים, חינוך גורים, גור כלבים', 'חנות חיות'))
  union all
  select 'data', '20260818_provider_claims', 'data: providers that will be marked claim_status = claimed',
    case when (select claim_status from has_col) then '0 (column already exists, backfill is skipped)'
    else (select count(*)::text || ' (all existing providers)' from public.marketplace_providers) end
  union all
  select 'data', '20260818_unpublish_demo', 'data: providers that will be unpublished — CHECK NONE IS A REAL BUSINESS',
    (select count(*)::text || coalesce(': ' || string_agg(name || ' [' || slug || ', published=' || is_published || ']', ' | ' order by name), '')
     from public.marketplace_providers
     where name in ('דני המאלף', 'פנסיון גן עדן', 'ד״ר שרה וטרינרית', 'מיכל הדוג ווקרית',
                    'ספא לכלבים - ברבי', 'יוסי הצלם', 'WOOF', 'בית הכלב - מוסד לימודי') or slug = 'אאאא')
  union all
  select 'data', 'seed/pawmate-categories', 'data: categories SKIPPED because their slug is used by another id',
    (select count(*)::text || coalesce(': ' || string_agg(c.id || ' has slug ' || c.slug, ' | '), '')
     from public.marketplace_categories c
     where c.slug in ('training', 'boarding', 'health-rehab', 'sport', 'grooming', 'exhibitions', 'walker', 'pet-sitter')
       and c.id <> c.slug)
  union all
  select 'data', 'seed/pawmate-categories', 'data: categories that will be inserted or updated',
    (select count(*)::text || coalesce(' (existing that change: ' || nullif(string_agg(c.id, ', ') filter (where c.id is not null), '') || ')', '')
     from (values ('training','אילוף וחינוך','region',1), ('boarding','פנסיון ובית יום','region',2), ('health-rehab','בריאות ושיקום','city',3),
                  ('sport','ספורט ופעילות','region',4), ('grooming','טיפוח ויופי','city',5), ('exhibitions','תחרויות ותצוגות','region',6),
                  ('walker','טיולון','city',7), ('pet-sitter','מטפל ביתי (פט סיטר)','city',8)) v(id, name, search_mode, ord)
     left join public.marketplace_categories c on c.id = v.id
     where c.id is null or c.name <> v.name or c.search_mode <> v.search_mode or c.display_order <> v.ord or not c.is_active or c.slug <> v.id)
)
select item, present, migration, detail from (
  select item, present, src as migration, null::text as detail from objects
  union all
  select item, present, src, null from logic
  union all
  select item, null::boolean, src, detail from data_rows
) r
order by (item like 'data:%'), (migration not like '2026031%'), migration, item;
