-- The arena as a 3D fight (decision #88).
-- - Practice: a duel against a clearly labelled training robot, for everyone including guests. No rating, points or
--   rewards. The server plans the robot's answer when a round starts, so a client can neither see nor change it.
-- - A longer pause after a won round and before the first one, for the cutscenes.
-- - Players in a duel see each other's hero and pet, the same look other players already see on the islands.

alter table public.duels drop constraint duels_kind_check;
alter table public.duels add constraint duels_kind_check check (kind in ('friend', 'arena', 'practice'));
alter table public.duel_rounds add column bot_at timestamptz, add column bot_correct boolean;

/** How a player looks in a duel: their hero and pet, and nothing else about them. */
create or replace function public.fighter_look(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'appearance', (select c.appearance from public.characters c where c.user_id = p_user),
    'pet', (select jsonb_build_object('species', p.species, 'stage', p.stage, 'form', p.form, 'look', p.look) from public.player_pets p where p.user_id = p_user))
$$;

/** In practice the robot answers 8 to 16 seconds into a round, and is right half of the time. */
create or replace function public.duel_start_round(p_duel uuid, p_round int, p_at timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_bot boolean := (select kind = 'practice' from public.duels where id = p_duel);
  v_at timestamptz := case when p_round = 1 then greatest(p_at, now() + interval '6 seconds') else p_at end;
begin
  insert into public.duel_rounds (duel_id, round, question_id, starts_at, bot_at, bot_correct) values
    (p_duel, p_round, public.duel_pick_question(p_duel), v_at,
     case when v_bot then v_at + make_interval(secs => 8 + 8 * random()) end, case when v_bot then random() < 0.5 end);
  update public.duels set round = p_round where id = p_duel;
end $$;

/** After a round ends: the end of the duel (no lives left, or 12 rounds), or the next round, once a won blow has played. */
create or replace function public.duel_after_round(p_duel uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_d public.duels;
  v_won boolean;
begin
  select * into v_d from public.duels where id = p_duel;
  if v_d.lives_a = 0 or v_d.lives_b = 0 or v_d.round >= 12 then
    perform public.duel_finish(p_duel,
      case when v_d.lives_a > v_d.lives_b then v_d.player_a when v_d.lives_b > v_d.lives_a then v_d.player_b end, true);
  else
    select won_by is not null into v_won from public.duel_rounds where duel_id = p_duel and round = v_d.round;
    perform public.duel_start_round(p_duel, v_d.round + 1, now() + case when v_won then interval '6.5 seconds' else interval '4 seconds' end);
  end if;
end $$;

/** Marks one side's answer: the first right one wins the round and takes a life; two wrong ones end it. */
create or replace function public.duel_mark(p_duel uuid, p_round int, p_side text, p_correct boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_side = 'a' then
    update public.duel_rounds set a_answer_at = now(), a_correct = p_correct where duel_id = p_duel and round = p_round;
  else
    update public.duel_rounds set b_answer_at = now(), b_correct = p_correct where duel_id = p_duel and round = p_round;
  end if;
  if p_correct then
    update public.duel_rounds set won_by = p_side, ended_at = now() where duel_id = p_duel and round = p_round;
    if p_side = 'a' then update public.duels set lives_b = lives_b - 1 where id = p_duel;
    else update public.duels set lives_a = lives_a - 1 where id = p_duel; end if;
    perform public.duel_after_round(p_duel);
  elsif (select a_answer_at is not null and b_answer_at is not null from public.duel_rounds where duel_id = p_duel and round = p_round) then
    update public.duel_rounds set ended_at = now() where duel_id = p_duel and round = p_round;
    perform public.duel_after_round(p_duel);
  end if;
end $$;

/** Moves a duel on to now (invitations and searches run out, the robot answers, rounds time out, abandoned duels end) and locks it. */
create or replace function public.duel_tick(p_duel uuid) returns public.duels
language plpgsql security definer set search_path = '' as $$
declare
  v_d public.duels;
  v_r public.duel_rounds;
begin
  select * into v_d from public.duels where id = p_duel for update;
  if not found then raise exception 'No such duel' using errcode = 'P0002'; end if;
  if v_d.status in ('invited', 'waiting') and v_d.created_at < now() - interval '60 seconds' then
    update public.duels set status = 'expired', ended_at = now() where id = p_duel;
  elsif v_d.status = 'active' then
    select * into v_r from public.duel_rounds where duel_id = p_duel and round = v_d.round for update;
    if v_r.ended_at is null and now() > v_r.starts_at + interval '90 seconds' then
      -- Nobody has looked for over a minute: both left. It ends with no winner and doesn't count.
      update public.duel_rounds set ended_at = now() where duel_id = p_duel and round = v_r.round;
      update public.duels set status = 'expired', ended_at = now() where id = p_duel;
    elsif v_r.ended_at is null and v_r.bot_at <= now() and v_r.b_answer_at is null then
      perform public.duel_mark(p_duel, v_r.round, 'b', v_r.bot_correct);
    elsif v_r.ended_at is null and now() > v_r.starts_at + interval '20 seconds' then
      update public.duel_rounds set ended_at = v_r.starts_at + interval '20 seconds' where duel_id = p_duel and round = v_r.round;
      perform public.duel_after_round(p_duel);
    end if;
  end if;
  select * into v_d from public.duels where id = p_duel;
  return v_d;
end $$;

create or replace function public.answer_duel(p_duel uuid, p_round int, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_d public.duels;
  v_r public.duel_rounds;
  v_side text;
  v_correct boolean;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_d := public.duel_tick(p_duel);
  v_side := case v_uid when v_d.player_a then 'a' when v_d.player_b then 'b' end;
  if v_side is null then raise exception 'Not your duel' using errcode = '42501'; end if;
  if v_d.status <> 'active' then raise exception 'This duel is over' using errcode = 'P0001'; end if;
  select * into v_r from public.duel_rounds where duel_id = p_duel and round = p_round for update;
  if not found or p_round <> v_d.round or v_r.ended_at is not null then raise exception 'This round is over' using errcode = 'P0001'; end if;
  if now() < v_r.starts_at then raise exception 'Not yet' using errcode = 'P0001'; end if;
  if (v_side = 'a' and v_r.a_answer_at is not null) or (v_side = 'b' and v_r.b_answer_at is not null) then
    raise exception 'Already answered' using errcode = 'P0001';
  end if;
  select public.is_correct(q.type, k.answer, p_answer) into v_correct
  from public.questions q join public.question_keys k on k.question_id = q.id where q.id = v_r.question_id;
  v_correct := coalesce(v_correct, false);
  perform public.duel_mark(p_duel, p_round, v_side, v_correct);
  return jsonb_build_object('correct', v_correct);
end $$;

/** Withdraws a challenge or a search, declines an invitation, stops practice, or leaves a running duel (the other player wins). */
create or replace function public.cancel_duel(p_duel uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_d public.duels;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_d := public.duel_tick(p_duel);
  if v_uid not in (v_d.player_a, coalesce(v_d.player_b, v_d.player_a)) then raise exception 'Not your duel' using errcode = '42501'; end if;
  if v_d.status in ('invited', 'waiting') or (v_d.status = 'active' and v_d.kind = 'practice') then
    update public.duels set status = case when v_uid = v_d.player_b then 'declined' else 'cancelled' end, ended_at = now() where id = p_duel;
  elsif v_d.status = 'active' then
    perform public.duel_finish(p_duel, case when v_uid = v_d.player_a then v_d.player_b else v_d.player_a end, true);
  end if;
end $$;

/** Starts a practice fight against the training robot, or goes back to the one already open. */
create or replace function public.start_practice() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_open public.duels;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform public.duel_tidy(v_uid);
  select * into v_open from public.duels where id = public.open_duel_of(v_uid);
  if v_open.kind = 'practice' then return jsonb_build_object('duel_id', v_open.id); end if;
  if v_open.id is not null then raise exception 'You are already in a duel' using errcode = 'P0001'; end if;
  if (select count(*) from public.duels where player_a = v_uid and kind = 'practice' and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Too many challenges this hour' using errcode = 'P0001';
  end if;
  insert into public.duels (kind, player_a, status, started_at) values ('practice', v_uid, 'active', now()) returning id into v_id;
  perform public.duel_start_round(v_id, 1, now());
  return jsonb_build_object('duel_id', v_id);
end $$;

/** Everything a player sees of a duel now; polled about once a second while it is open. */
create or replace function public.duel_state(p_duel uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_d public.duels;
  v_me text;
  v_other uuid;
  v_r public.duel_rounds;
  v_next public.duel_rounds;
  v_round jsonb;
  v_rating jsonb;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  v_d := public.duel_tick(p_duel);
  v_me := case v_uid when v_d.player_a then 'a' when v_d.player_b then 'b' end;
  if v_me is null then raise exception 'Not your duel' using errcode = '42501'; end if;
  v_other := case v_me when 'a' then v_d.player_b else v_d.player_a end;
  -- The round on show: the latest that has started. A round waiting to start shows only as a countdown.
  select * into v_r from public.duel_rounds where duel_id = p_duel and starts_at <= now() order by round desc limit 1;
  select * into v_next from public.duel_rounds where duel_id = p_duel and starts_at > now() order by round limit 1;
  if v_r.duel_id is not null then
    v_round := jsonb_build_object(
      'round', v_r.round,
      'ends_in_ms', greatest(0, floor(extract(epoch from (v_r.starts_at + interval '20 seconds' - now())) * 1000)),
      'question', public.question_payload(v_r.question_id),
      'my_answer', case when (case v_me when 'a' then v_r.a_answer_at else v_r.b_answer_at end) is not null
                        then jsonb_build_object('correct', case v_me when 'a' then v_r.a_correct else v_r.b_correct end) end,
      'their_answered', (case v_me when 'a' then v_r.b_answer_at else v_r.a_answer_at end) is not null,
      'won_by', case when v_r.won_by is null then null when v_r.won_by = v_me then 'me' else 'them' end,
      'ended', v_r.ended_at is not null,
      'reveal', case when v_r.ended_at is not null then
        (select jsonb_build_object('answer', k.answer, 'explanation', k.explanation) from public.question_keys k where k.question_id = v_r.question_id) end);
  end if;
  if v_d.status = 'done' and v_d.rating_change is not null then
    v_rating := case v_me
      when 'a' then jsonb_build_object('before', v_d.rating_a, 'after', v_d.rating_a + v_d.rating_change, 'title', public.rank_title(v_d.rating_a + v_d.rating_change))
      else jsonb_build_object('before', v_d.rating_b, 'after', v_d.rating_b - v_d.rating_change, 'title', public.rank_title(v_d.rating_b - v_d.rating_change)) end;
  end if;
  return jsonb_build_object(
    'id', v_d.id, 'kind', v_d.kind, 'status', v_d.status,
    'me', jsonb_build_object('lives', case v_me when 'a' then v_d.lives_a else v_d.lives_b end,
                             'title', public.rank_title(public.arena_rating(v_uid))),
    -- A friend's card has their level; an arena stranger's only the name (like the multiplayer card). The robot is always marked as one.
    'opponent', case
      when v_d.kind = 'practice' then jsonb_build_object('public_id', null, 'name', null, 'bot', true, 'lives', v_d.lives_b, 'title', 'common')
      when v_other is not null then
        (case when v_d.kind = 'friend' then public.friend_card(v_uid, v_other)
              else public.friend_card(v_uid, v_other) - 'level' end) || jsonb_build_object(
        'lives', case v_me when 'a' then v_d.lives_b else v_d.lives_a end,
        'title', public.rank_title(public.arena_rating(v_other)),
        'look', public.fighter_look(v_other)) end,
    'round', v_round,
    'next_in_ms', case when v_next.duel_id is not null then floor(extract(epoch from (v_next.starts_at - now())) * 1000) end,
    'starts_in_ms', case when v_r.duel_id is null and v_next.duel_id is not null then floor(extract(epoch from (v_next.starts_at - now())) * 1000) end,
    'winner', case when v_d.status <> 'done' then null
                   when v_d.kind = 'practice' and v_d.lives_b > v_d.lives_a then 'them'
                   when v_d.winner is null then 'draw' when v_d.winner = v_uid then 'me' else 'them' end,
    'rating', v_rating);
end $$;

/** Challenges waiting for me, and my own open duel (to go back to it). `practice`: this server has the training robot. */
create or replace function public.my_duels() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_open public.duels;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform public.duel_tidy(v_uid);
  select * into v_open from public.duels where id = public.open_duel_of(v_uid);
  return jsonb_build_object(
    'invites', coalesce((select jsonb_agg(public.friend_card(v_uid, d.player_a) || jsonb_build_object('duel_id', d.id) order by d.created_at)
                         from public.duels d
                         where d.player_b = v_uid and d.status = 'invited' and not public.blocked_between(v_uid, d.player_a)), '[]'::jsonb),
    'current', case when v_open.id is not null and not (v_open.status = 'invited' and v_open.player_b = v_uid)
                    then jsonb_build_object('duel_id', v_open.id, 'kind', v_open.kind, 'status', v_open.status) end,
    'practice', true);
end $$;

revoke execute on function public.fighter_look(uuid), public.duel_mark(uuid, int, text, boolean) from public, anon, authenticated;
revoke execute on function public.start_practice() from public, anon;
grant execute on function public.start_practice() to authenticated;
