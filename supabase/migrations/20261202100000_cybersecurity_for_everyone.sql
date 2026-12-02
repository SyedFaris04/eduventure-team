-- Team copy (decision #83): every battle asks cybersecurity, so the subject is offered at every education level.
-- supabase/seed.sql (scripts/gen-seed.mjs) has the same list for fresh databases.
update public.subjects
set level_ids = array['early_childhood','primary','lower_secondary','upper_secondary','pre_university','diploma','undergraduate','postgraduate','doctoral','vocational','lifelong']::text[]
where id = 'cybersecurity';
