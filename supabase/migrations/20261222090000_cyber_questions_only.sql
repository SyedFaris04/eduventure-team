-- Every battle, boss and duel asks only cybersecurity (decisions #83 and #84).
-- Only the cybersecurity questions are published, but this switch from development also let questions still in review
-- into battles, so other subjects were asked too. A question is played only after a person has approved it.
update public.app_settings set allow_draft_questions = false;
