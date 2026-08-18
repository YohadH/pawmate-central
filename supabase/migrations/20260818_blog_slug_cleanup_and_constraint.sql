-- PAW-SEO-SLUGS: migrate keyword-stuffed comma/space Hebrew blog slugs to clean
-- single-topic ASCII slugs, fix the homepage featured-slugs reference, and add a
-- CHECK constraint so keyword-stuffed comma/space slugs can never recur.
--
-- Context: blog_articles.slug is the PRIMARY KEY and is used as the public URL
-- (/blog/<slug>). No foreign key references it, so updating the PK in place is safe.
-- Old→new URL redirects are handled client-side in src/App.tsx (React Router
-- <Navigate replace>), following the existing /blog/summer-origin-story pattern.
--
-- Slug map (old keyword-stuffed → new clean single-topic):
--   'פנסיון, פנסיון אילוף, פנסיון ביתי'                         -> 'dog-boarding'
--   'אילוף כלבים, מאלף כלבים, מאלפת כלבים'                       -> 'choosing-dog-trainer'
--   'אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת'      -> 'training-methods'
--   'אילוף גורים, חינוך גורים, גור כלבים'                       -> 'puppy-training'
--   'חנות חיות'                                                  -> 'choosing-pet-store'

begin;

-- 1) Migrate the article slugs (PK update in place).
update public.blog_articles set slug = 'dog-boarding'         where slug = 'פנסיון, פנסיון אילוף, פנסיון ביתי';
update public.blog_articles set slug = 'choosing-dog-trainer' where slug = 'אילוף כלבים, מאלף כלבים, מאלפת כלבים';
update public.blog_articles set slug = 'training-methods'      where slug = 'אילוף חיובי, אילוף שלילי אילוף משולב , השיטה המשולבת';
update public.blog_articles set slug = 'puppy-training'        where slug = 'אילוף גורים, חינוך גורים, גור כלבים';
update public.blog_articles set slug = 'choosing-pet-store'    where slug = 'חנות חיות';

-- 2) Rewrite the homepage featured-article slug list (site_content) so the
--    homepage cards keep pointing at real articles after the rename. This also
--    drops the orphan 'פנסיון' entry (never matched any article slug) and dedupes.
update public.site_content
set value = to_jsonb(array[
  'dog-boarding',
  'choosing-dog-trainer',
  'training-methods',
  'puppy-training',
  'choosing-pet-store',
  'וטרינר'
]::text[])
where key = 'homepage_article_slugs';

-- 3) Prevent recurrence: reject slugs containing a comma or any whitespace.
--    (URL-safe slugs never contain ',' or spaces.) Non-ASCII single-word Hebrew
--    slugs like 'וטרינר' remain allowed — this constraint only blocks the
--    keyword-stuffed / multi-word pattern that PAW-SEO-SLUGS targets.
alter table public.blog_articles
  drop constraint if exists blog_articles_slug_no_comma_or_space;
alter table public.blog_articles
  add constraint blog_articles_slug_no_comma_or_space
  check (slug !~ '[,\s]');

commit;
