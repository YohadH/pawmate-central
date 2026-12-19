-- PawMate — POSTCHECK STEP 1 (PAW-DEPLOY-1), right after 2026-12-18-catchup.sql
-- HOW TO RUN: paste into the Supabase dashboard SQL editor and press Run, AFTER the
-- catch-up bundle and BEFORE deploying the new app. Also confirms both the old and the
-- new app can still read providers as anon. The anon lockdown (step 4) is not checked here.
-- READ-ONLY: one SELECT, changes nothing.
-- The first row "== ALL OK ==" must show ok = true. Any row with ok = false is listed
-- right under it, with a detail when there is one.
-- (Generated from the object list in 2026-12-18-precheck.sql, so both check the same objects.)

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
data_ok as (
  select 'data: the 3 subscription plans exist' as item, '20260321_growth' as src,
    exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'marketplace_subscription_plans')
    and substring(query_to_xml($q$select count(*) as n from public.marketplace_subscription_plans where key in ('pilot-free','starter','pro')$q$, false, true, '')::text from '<n>(\d+)</n>') = '3' as ok,
    null::text as detail
  union all
  select 'data: no analytics row without visitor_key', '20260321_unique_analytics',
    substring(query_to_xml('select count(*) as n from public.analytics_events where visitor_key is null', false, true, '')::text from '<n>(\d+)</n>') = '0',
    null
  union all
  select 'data: no old comma blog slugs left', '20260818_blog_slug',
    not exists (select 1 from public.blog_articles
      where slug in ('פנסיון, פנסיון אילוף, פנסיון ביתי', 'אילוף כלבים, מאלף כלבים, מאלפת כלבים',
                     'אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת', 'אילוף גורים, חינוך גורים, גור כלבים', 'חנות חיות')),
    null
  union all
  select 'data: slug constraint is fully validated', '20260818_blog_slug',
    coalesce((select bool_and(convalidated) from pg_constraint where conname = 'blog_articles_slug_no_comma_or_space'), false),
    (select 'bad slugs still present: ' || string_agg(slug, ' | ') from public.blog_articles where slug ~ '[,\s]')
  union all
  select 'data: demo providers are unpublished', '20260818_unpublish_demo',
    not exists (select 1 from public.marketplace_providers
      where (name in ('דני המאלף', 'פנסיון גן עדן', 'ד״ר שרה וטרינרית', 'מיכל הדוג ווקרית',
                      'ספא לכלבים - ברבי', 'יוסי הצלם', 'WOOF', 'בית הכלב - מוסד לימודי') or slug = 'אאאא')
        and is_published),
    null
  union all
  select 'grant: anon can read every provider column the NEW app selects (PUBLIC_PROVIDER_COLUMNS)', 'app/new',
    not exists (
      select 1 from unnest(array[
        'id', 'slug', 'name', 'business_logo', 'profile_image', 'contact_name', 'first_name',
        'last_name', 'slogan', 'category_id', 'city', 'region', 'short_description', 'full_description',
        'phone', 'whatsapp', 'first_meeting_price', 'price_range_label', 'pricing_options',
        'cover_image', 'gallery_images', 'tags', 'client_tags', 'service_types', 'features',
        'embedded_videos', 'feature_access', 'plan_key', 'pilot_free_until', 'hide_availability',
        'is_verified', 'is_featured', 'is_recommended_in_city', 'is_published', 'instagram_embed',
        'youtube_embed', 'recommended_order', 'created_at', 'accepts_dog_sizes', 'accepts_energy_levels',
        'accepts_reactivity_levels', 'accepts_aggression', 'accepts_puppies', 'accepts_unneutered',
        'accepts_anxious_dogs', 'avoids_dog_types', 'claim_status', 'source', 'source_ref',
        'claimed_at']) col
      where not exists (select 1 from information_schema.columns c
                        where c.table_schema = 'public' and c.table_name = 'marketplace_providers' and c.column_name = col)
         or not has_column_privilege('anon', 'public.marketplace_providers', col, 'SELECT')),
    (select 'missing or not readable by anon: ' || string_agg(col, ', ')
       from unnest(array[
        'id', 'slug', 'name', 'business_logo', 'profile_image', 'contact_name', 'first_name',
        'last_name', 'slogan', 'category_id', 'city', 'region', 'short_description', 'full_description',
        'phone', 'whatsapp', 'first_meeting_price', 'price_range_label', 'pricing_options',
        'cover_image', 'gallery_images', 'tags', 'client_tags', 'service_types', 'features',
        'embedded_videos', 'feature_access', 'plan_key', 'pilot_free_until', 'hide_availability',
        'is_verified', 'is_featured', 'is_recommended_in_city', 'is_published', 'instagram_embed',
        'youtube_embed', 'recommended_order', 'created_at', 'accepts_dog_sizes', 'accepts_energy_levels',
        'accepts_reactivity_levels', 'accepts_aggression', 'accepts_puppies', 'accepts_unneutered',
        'accepts_anxious_dogs', 'avoids_dog_types', 'claim_status', 'source', 'source_ref',
        'claimed_at']) col
       where not exists (select 1 from information_schema.columns c
                         where c.table_schema = 'public' and c.table_name = 'marketplace_providers' and c.column_name = col)
          or not has_column_privilege('anon', 'public.marketplace_providers', col, 'SELECT'))
  union all
  select 'grant: anon can still run the OLD app''s select("*") on providers', 'app/old',
    has_table_privilege('anon', 'public.marketplace_providers', 'SELECT'),
    case when not has_table_privilege('anon', 'public.marketplace_providers', 'SELECT')
      then '20260819 had ALREADY been applied before this deploy, so the old app was already unable to list providers. Not caused by step 2; go on to deploy the new app.' end
  union all
  select 'grant: anon has no direct access to marketplace_leads', '20261218_leads',
    not has_table_privilege('anon', 'public.marketplace_leads', 'SELECT')
    and not has_table_privilege('anon', 'public.marketplace_leads', 'INSERT'),
    null
  union all
  select 'grant: anon can call record_lead', '20261218_leads',
    has_function_privilege('anon', 'public.record_lead(text, text, jsonb, text)', 'EXECUTE'),
    null
  union all
  select 'data: the 8 categories exist with the canonical slug and search_mode', 'seed/pawmate-categories',
    (select count(*) = 8 from public.marketplace_categories c
      join (values ('training','region'), ('boarding','region'), ('health-rehab','city'), ('sport','region'),
                   ('grooming','city'), ('exhibitions','region'), ('walker','city'), ('pet-sitter','city')) v(id, sm)
        on c.id = v.id and c.slug = v.id and c.search_mode = v.sm and c.is_active),
    (select 'missing or different: ' || string_agg(v.id, ', ')
       from (values ('training','region'), ('boarding','region'), ('health-rehab','city'), ('sport','region'),
                    ('grooming','city'), ('exhibitions','region'), ('walker','city'), ('pet-sitter','city')) v(id, sm)
       where not exists (select 1 from public.marketplace_categories c
                         where c.id = v.id and c.slug = v.id and c.search_mode = v.sm and c.is_active))
),
all_rows as (
  select item, present as ok, src as migration, null::text as detail from objects
  union all
  select item, present, src, null from logic
  where src <> '20260819'  -- the anon lockdown is step 4, checked in postcheck-final
  union all
  select item, ok, src, detail from data_ok
)
select * from (
  select '== ALL OK ==' as item,
    bool_and(ok) as ok,
    'summary' as migration,
    count(*) filter (where not ok)::text || ' of ' || count(*)::text || ' checks failed' as detail
  from all_rows
  union all
  select item, ok, migration, detail from all_rows
) r
order by (migration <> 'summary'), ok, migration, item;
