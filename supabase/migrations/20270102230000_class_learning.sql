-- Teacher classes move to Cloudflare D1 (decision #94). Battles stay here, so two things stay here with them:
-- - counting a student's right answers for the quests their teacher set, asked by the students themselves, never by the teacher;
-- - asking open quest topics more often in the student's battles.
-- Adds to what is there and removes nothing: the functions of 20261118120000_teacher_mode.sql go on working.

-- The open class quests of each player, as their classes said the last time the player opened Home or finished a battle.
create table public.quest_topics (
  user_id uuid not null references auth.users (id) on delete cascade,
  quest_id uuid not null,
  subject_id text not null,
  topic text not null,
  tp int check (tp between 1 and 6),
  target int not null check (target between 5 and 30),
  since timestamptz not null,
  due_on date not null,
  primary key (user_id, quest_id)
);
revoke all on public.quest_topics from anon, authenticated;
alter table public.quest_topics enable row level security;

-- Right battle answers on the topic since the quest was set (at its TP or above when it has one): the rule of quest_progress().
create or replace function public.topic_answers(p_user uuid, p_subject text, p_topic text, p_tp int, p_since timestamptz) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int
  from public.question_attempts a
  join public.questions q on q.id = a.question_id and q.subject_id = p_subject and q.topic = p_topic and (p_tp is null or q.tp >= p_tp)
  where a.user_id = p_user and a.correct and a.created_at >= p_since
$$;

-- What a player's teacher may see of their learning, for the player themself: this week's totals and the progress of these quests.
-- It also remembers the quests, for quest_boost(). A player who calls this with quests of their own only changes their own questions.
create or replace function public.my_class_learning(p_quests jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_week date := date_trunc('week', now())::date;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if jsonb_typeof(p_quests) is distinct from 'array' or jsonb_array_length(p_quests) > 100 then raise exception 'Too many quests' using errcode = '22023'; end if;
  delete from public.quest_topics where user_id = v_uid;
  insert into public.quest_topics (user_id, quest_id, subject_id, topic, tp, target, since, due_on)
  select v_uid, q.id, q.subject, q.topic, q.tp, q.target, q.since, q.due_on
  from jsonb_to_recordset(p_quests) as q (id uuid, subject text, topic text, tp int, target int, since timestamptz, due_on date)
  on conflict do nothing;
  return jsonb_build_object(
    'name', (select name from public.characters where user_id = v_uid),
    'today', public.local_today(v_uid),
    'week', v_week,
    'days', (select count(*) from public.learning_days where user_id = v_uid and day >= v_week),
    'questions', (select count(*) from public.question_attempts where user_id = v_uid and created_at >= v_week),
    'correct', (select count(*) from public.question_attempts where user_id = v_uid and created_at >= v_week and correct),
    'quests', (select coalesce(jsonb_agg(jsonb_build_object('id', quest_id, 'island', public.topic_island(subject_id),
                 'progress', public.topic_answers(v_uid, subject_id, topic, tp, since))), '[]'::jsonb)
               from public.quest_topics where user_id = v_uid));
end $$;

-- As before, and also for the quests of classes kept in Cloudflare.
create or replace function public.quest_boost(p_user uuid, p_subject text, p_topic text) returns numeric
language sql stable security definer set search_path = '' as $$
  select case when exists (
    select 1 from public.class_members m
    join public.classes c on c.id = m.class_id and c.archived_at is null
    join public.class_quests cq on cq.class_id = m.class_id
    where m.student_id = p_user and cq.subject_id = p_subject and cq.topic = p_topic
      and cq.due_on >= public.local_today(p_user)
      and public.quest_progress(p_user, cq.id) < cq.target
  ) or exists (
    select 1 from public.quest_topics t
    where t.user_id = p_user and t.subject_id = p_subject and t.topic = p_topic
      and t.due_on >= public.local_today(p_user)
      and public.topic_answers(p_user, t.subject_id, t.topic, t.tp, t.since) < t.target
  ) then 4 else 1 end
$$;

-- As before, with the highest TP of each topic: Cloudflare refuses a quest that no question could count for.
create or replace function public.quest_catalog() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('subject', subject_id, 'topic', topic, 'questions', n, 'curriculum', curriculum, 'max_tp', max_tp)
    order by subject_id, topic), '[]'::jsonb)
  from (
    select q.subject_id, q.topic, count(*) as n, (array_agg(q.curriculum) filter (where q.curriculum is not null))[1] as curriculum, max(q.tp) as max_tp
    from public.questions q
    where q.status = 'published' or (coalesce((select allow_draft_questions from public.app_settings), false) and q.status in ('in_review', 'approved'))
    group by q.subject_id, q.topic
  ) t
$$;

revoke execute on function public.topic_answers(uuid, text, text, int, timestamptz) from public, anon, authenticated;
revoke execute on function public.my_class_learning(jsonb) from public, anon;
grant execute on function public.my_class_learning(jsonb) to authenticated;
