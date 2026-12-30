-- More pets, pet skins, and names of the player's own (decision #89).
-- - Six species. One pet walks with the player and grows (player_pets, as before); the others wait in resting_pets, so
--   everything that reads "the player's pet" keeps working. One pet of each kind.
-- - Skins are ordinary shop items for earned gold (slot pet_skin). They change how a pet looks, never how strong it is.
-- - Names: players of 13 and over with an account may type one, checked by the same word filter as hero names. Guests
--   and younger players choose from the list.

alter table public.shop_items drop constraint shop_items_slot_check;
alter table public.shop_items add constraint shop_items_slot_check
  check (slot in ('top', 'bottom', 'shoes', 'accessory', 'weapon', 'backpack', 'pet_hat', 'pet_neck', 'pet_dye', 'pet_skin'));
-- Keep in step with src/features/shop/catalogue.ts.
insert into public.shop_items (id, slot, rarity, price, sort) values
  ('pet_skin_frost', 'pet_skin', 'common', 400, 300),
  ('pet_skin_inferno', 'pet_skin', 'rare', 700, 310),
  ('pet_skin_cyber', 'pet_skin', 'rare', 900, 320),
  ('pet_skin_galaxy', 'pet_skin', 'epic', 1800, 330),
  ('pet_skin_royal', 'pet_skin', 'epic', 2500, 340);

alter table public.player_pets drop constraint player_pets_species_check, drop constraint player_pets_name_check;
alter table public.player_pets
  add constraint player_pets_species_check check (species in ('kancil', 'beruang', 'naga', 'kucing', 'dino', 'harimau')),
  add constraint player_pets_name_check check (char_length(name) between 3 and 16);

-- The functions below move whole rows, so a column added to player_pets later must be added here too, in the same order.
create table public.resting_pets (like public.player_pets including defaults including constraints);
alter table public.resting_pets add primary key (user_id, species),
  add foreign key (user_id) references auth.users (id) on delete cascade;
revoke all on public.resting_pets from anon, authenticated;
alter table public.resting_pets enable row level security; -- no policy: only the functions below touch it

/** Whether this player may type a pet name: 13 or older, with an account. */
create or replace function public.may_type_pet_name(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
    where id = p_user and not is_guest and public.age_band_for(birth_year) in ('teen', 'adult'))
$$;

/** The name to store, or an error. Keep the list in step with PET_NAMES in src/features/pet/petRules.ts. */
create or replace function public.pet_name_for(p_user uuid, p_name text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if v_name in ('comel', 'bulat', 'si_pintar', 'tompok', 'bintang', 'kiki', 'mochi', 'ombak',
                'oyen', 'gebu', 'manja', 'awan', 'petir', 'cendol', 'pelangi', 'sakura',
                'luna', 'nova', 'pixel', 'turbo', 'coco', 'biskut', 'rimba', 'kilat') then
    return v_name;
  end if;
  if not public.may_type_pet_name(p_user) then raise exception 'Choose a name from the list' using errcode = '42501'; end if;
  if char_length(v_name) not between 3 and 16 or v_name ~ '[[:cntrl:]<>&"/\\@_]' then
    raise exception 'Names are 3 to 16 letters, numbers or spaces' using errcode = '22023';
  end if;
  if not public.name_ok(v_name) then raise exception 'Please choose a different name' using errcode = '22023'; end if;
  return v_name;
end $$;

create or replace function public.hatch_pet(p_species text, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_pet public.player_pets;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if not public.unlocked(public.player_level(v_uid), 'pet', 'pet_egg') then
    raise exception 'Reach level % to hatch an egg', public.unlock_level('pet', 'pet_egg') using errcode = 'P0001';
  end if;
  if p_species is null or p_species not in ('kancil', 'beruang', 'naga', 'kucing', 'dino', 'harimau') then
    raise exception 'Unknown species' using errcode = '22023';
  end if;
  v_name := public.pet_name_for(v_uid, p_name);
  insert into public.player_pets (user_id, species, name) values (v_uid, p_species, v_name)
  on conflict (user_id) do nothing
  returning * into v_pet;
  if not found then raise exception 'You already have a pet' using errcode = '22023'; end if;
  insert into public.audit_logs (actor_id, action, target, data) values (v_uid, 'hatch_pet', p_species, jsonb_build_object('name', v_name));
  return to_jsonb(v_pet) - 'user_id' - 'answer_day' - 'answer_points';
end $$;

/** Another egg, for 250 gold. The new pet hatches at once and walks with the player; the one before it rests. */
create or replace function public.buy_pet_egg(p_species text, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_price constant int := 250;
  v_name text;
  v_gold bigint;
  v_now text;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_species is null or p_species not in ('kancil', 'beruang', 'naga', 'kucing', 'dino', 'harimau') then
    raise exception 'Unknown species' using errcode = '22023';
  end if;
  -- Lock the pet, then the wallet (as evolve_pet does), so a double tap buys once and pays once.
  select species into v_now from public.player_pets where user_id = v_uid for update;
  if not found then raise exception 'Hatch your first egg first' using errcode = 'P0002'; end if;
  if v_now = p_species or exists (select 1 from public.resting_pets where user_id = v_uid and species = p_species) then
    raise exception 'You already have this pet' using errcode = '22023';
  end if;
  v_name := public.pet_name_for(v_uid, p_name);
  select gold into v_gold from public.player_wallets where user_id = v_uid for update;
  if coalesce(v_gold, 0) < v_price then raise exception 'Not enough gold' using errcode = 'P0001'; end if;

  update public.player_wallets set gold = gold - v_price where user_id = v_uid returning gold into v_gold;
  insert into public.resting_pets select * from public.player_pets where user_id = v_uid;
  delete from public.player_pets where user_id = v_uid;
  insert into public.player_pets (user_id, species, name) values (v_uid, p_species, v_name);
  insert into public.audit_logs (actor_id, action, target, data) values (v_uid, 'buy_pet_egg', p_species, jsonb_build_object('name', v_name, 'price', v_price));
  return jsonb_build_object('gold', v_gold);
end $$;

/** Another of the player's pets comes along; the one before it rests, and keeps its points and clothes. */
create or replace function public.switch_pet(p_species text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  perform 1 from public.player_pets where user_id = v_uid for update;
  if not exists (select 1 from public.resting_pets where user_id = v_uid and species = p_species) then
    raise exception 'You do not have this pet' using errcode = 'P0002';
  end if;
  insert into public.resting_pets select * from public.player_pets where user_id = v_uid;
  delete from public.player_pets where user_id = v_uid;
  insert into public.player_pets select * from public.resting_pets where user_id = v_uid and species = p_species;
  delete from public.resting_pets where user_id = v_uid and species = p_species;
end $$;

create or replace function public.rename_pet(p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  update public.player_pets set name = public.pet_name_for(v_uid, p_name) where user_id = v_uid returning name into v_name;
  if not found then raise exception 'No pet yet' using errcode = 'P0002'; end if;
  return v_name;
end $$;

/** The pets waiting at home, and whether this player may type a name. */
create or replace function public.my_pets() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'may_type', public.may_type_pet_name(auth.uid()),
    'resting', coalesce((select jsonb_agg(jsonb_build_object('species', species, 'name', name, 'stage', stage, 'form', form, 'look', look, 'points', points) order by hatched_at)
                         from public.resting_pets where user_id = auth.uid()), '[]'::jsonb))
$$;

-- As before, and skins too.
create or replace function public.dress_pet(p_slot text, p_item text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_look jsonb;
begin
  if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_slot is null or p_slot not in ('hat', 'neck', 'dye', 'skin') then raise exception 'Unknown pet slot' using errcode = '22023'; end if;
  if not exists (select 1 from public.player_pets where user_id = v_uid) then raise exception 'No pet yet' using errcode = 'P0002'; end if;
  if p_item is not null and not exists (
    select 1 from public.player_items p join public.shop_items s on s.id = p.item_id
    where p.user_id = v_uid and p.item_id = p_item and s.slot = 'pet_' || p_slot
  ) then
    raise exception 'You do not own this item' using errcode = '42501';
  end if;
  update public.player_pets
    set look = case when p_item is null then look - p_slot else jsonb_set(look, array[p_slot], to_jsonb(p_item)) end
  where user_id = v_uid returning look into v_look;
  return v_look;
end $$;

revoke execute on function public.may_type_pet_name(uuid), public.pet_name_for(uuid, text) from public, anon, authenticated;
revoke execute on function public.buy_pet_egg(text, text), public.switch_pet(text), public.rename_pet(text), public.my_pets() from public, anon;
grant execute on function public.buy_pet_egg(text, text), public.switch_pet(text), public.rename_pet(text), public.my_pets() to authenticated;
