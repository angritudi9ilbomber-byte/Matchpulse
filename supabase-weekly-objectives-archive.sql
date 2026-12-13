-- MatchPulse archived objectives: applied migrations, 2026-12-14 (Rome).
-- Retained for audit and clean installations. Do not rerun on an already migrated database.

-- 20261213234843 matchpulse_archive_version_metadata

create schema if not exists mp_m1_archive;
revoke all on schema mp_m1_archive from public,anon,authenticated;
alter table public.matchpulse_m1_goal_versions
 add column if not exists reward_config jsonb,
 add column if not exists goal_logic text,
 add column if not exists goals_target integer,
 add column if not exists assists_target integer,
 add column if not exists details_verified boolean not null default false;
with latest as (
 select distinct on (challenge_id) challenge_id,effective_week
 from public.matchpulse_m1_goal_versions
 where effective_week<=date_trunc('week',now() at time zone 'Europe/Rome')::date
 order by challenge_id,effective_week desc
)
update public.matchpulse_m1_goal_versions v
set reward_config=c.reward_config,goal_logic=c.goal_logic,goals_target=c.goals_target,
 assists_target=c.assists_target,details_verified=true
from latest l join public.matchpulse_m1_challenges c on c.id=l.challenge_id
where v.challenge_id=l.challenge_id and v.effective_week=l.effective_week
 and (v.title,v.description,v.scope,v.role,v.metric,v.target,v.reward,v.sort_order,v.active)
 is not distinct from (c.title,c.description,c.scope,c.role,c.metric,c.target,c.reward,c.sort_order,c.active);
create or replace function mp_m1_archive.capture_version()
returns trigger language plpgsql set search_path='' as $$
declare c public.matchpulse_m1_challenges%rowtype;
begin
 select * into c from public.matchpulse_m1_challenges where id=new.challenge_id;
 if found and (new.title,new.description,new.scope,new.role,new.metric,new.target,new.reward,new.sort_order)
  is not distinct from (c.title,c.description,c.scope,c.role,c.metric,c.target,c.reward,c.sort_order) then
   new.reward_config:=c.reward_config;new.goal_logic:=c.goal_logic;
   new.goals_target:=c.goals_target;new.assists_target:=c.assists_target;new.details_verified:=true;
 else
   new.details_verified:=false;
 end if;
 return new;
end;$$;
create trigger mp_archive_capture_version before insert or update of title,description,scope,role,metric,target,reward,sort_order,active
 on public.matchpulse_m1_goal_versions for each row execute function mp_m1_archive.capture_version();
create or replace function mp_m1_archive.capture_reward_update()
returns trigger language plpgsql set search_path='' as $$
begin
 update public.matchpulse_m1_goal_versions v set
 reward_config=new.reward_config,goal_logic=new.goal_logic,goals_target=new.goals_target,
 assists_target=new.assists_target,details_verified=true
 where v.challenge_id=new.id and v.effective_week=date_trunc('week',now() at time zone 'Europe/Rome')::date
 and (v.title,v.description,v.scope,v.role,v.metric,v.target,v.reward,v.sort_order,v.active)
 is not distinct from (new.title,new.description,new.scope,new.role,new.metric,new.target,new.reward,new.sort_order,new.active);
 return new;
end;$$;
create trigger mp_archive_capture_reward after update of reward_config,goal_logic,goals_target,assists_target
 on public.matchpulse_m1_challenges for each row execute function mp_m1_archive.capture_reward_update();
create or replace function mp_m1_archive.validate_week(p_week date,p_start date,p_current date)
returns void language plpgsql set search_path='' as $$
begin
 if p_week is null or extract(isodow from p_week)<>1 or p_week>=p_current or p_week+7<=p_start then
  raise exception 'Seleziona una settimana conclusa della stagione corrente';
 end if;
end;$$;
create or replace function mp_m1_archive.locked_role(p_user uuid,p_season text,p_week date,p_start date,p_end date)
returns text language sql stable set search_path='' as $$
 select coalesce(
  (select l.role from public.matchpulse_m1_role_locks l where l.user_id=p_user and l.season_id=p_season and l.week_key=p_week::text),
  (select m.role from public.matchpulse_m1_matches m where m.user_id=p_user
   and m.match_date>=greatest(p_start,p_week) and m.match_date<least(p_end,p_week+7)
   and m.role in ('ATT','ALA','COC','CC','CDC','DC','TERZINO')
   order by m.match_date,m.match_id limit 1)
 );
$$;
revoke all on all functions in schema mp_m1_archive from public,anon,authenticated;


-- 20261213234917 matchpulse_archive_progress

create or replace function public.mp_m1_archive_week(p_week date)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid();
 today date:=(now() at time zone 'Europe/Rome')::date;
 current_week date:=date_trunc('week',now() at time zone 'Europe/Rome')::date;
 yr integer; v_season text; season_start date; season_end date; locked text;
 ch public.matchpulse_m1_goal_versions%rowtype;
 progress_value integer; g integer; a integer; played integer; wins integer;
 done boolean; reached boolean; pct integer; label text; result jsonb:='[]'::jsonb;
 gt integer; assist_target integer; require_both boolean;
begin
 if u is null then raise exception 'Accesso richiesto'; end if;
 yr:=extract(year from today)::int-case when extract(month from today)<9 then 1 else 0 end;
 v_season:=yr::text||'-'||(yr+1)::text;season_start:=make_date(yr,9,1);season_end:=make_date(yr+1,9,1);
 perform mp_m1_archive.validate_week(p_week,season_start,current_week);
 locked:=mp_m1_archive.locked_role(u,v_season,p_week,season_start,season_end);
 for ch in
  select v.* from (
    select distinct on (challenge_id) x.* from public.matchpulse_m1_goal_versions x
    where effective_week<=p_week order by challenge_id,effective_week desc
  ) v where v.active and (v.scope='weekly' or (v.scope='role' and v.role=locked))
  order by v.sort_order,v.challenge_id
 loop
   select exists(select 1 from public.matchpulse_m1_claims c where c.user_id=u and c.season_id=v_season
    and c.period_key=p_week::text and c.challenge_id=ch.challenge_id) into done;
   select count(*)::int, count(*) filter(where m.outcome='Vittoria')::int,
    coalesce(sum(m.goals),0)::int,coalesce(sum(m.assists),0)::int into played,wins,g,a
   from public.matchpulse_m1_matches m where m.user_id=u and m.match_date>=greatest(p_week,season_start)
    and m.match_date<least(p_week+7,season_end) and (ch.scope<>'role' or m.role=locked);
   if ch.metric='manual' then
    select coalesce((select m.progress from public.matchpulse_m1_manual_progress m where m.user_id=u
     and m.season_id=v_season and m.period_key=p_week::text and m.challenge_id=ch.challenge_id),0) into progress_value;
   else
    progress_value:=case replace(ch.metric,'role_','') when 'played' then played when 'wins' then wins
      when 'goals' then g when 'assists' then a when 'contributions' then g+a else 0 end;
   end if;
   if ch.goal_logic in ('both','either') then
    gt:=greatest(1,coalesce(ch.goals_target,ch.target));assist_target:=greatest(1,coalesce(ch.assists_target,ch.target));require_both:=ch.goal_logic='both';
    reached:=case when require_both then g>=gt and a>=assist_target else g>=gt or a>=assist_target end;
    pct:=floor(100*case when require_both then (least(1,g::numeric/gt)+least(1,a::numeric/assist_target))/2
      else greatest(least(1,g::numeric/gt),least(1,a::numeric/assist_target)) end)::int;
    label:=g||' / '||gt||' gol '||case when require_both then 'E' else 'O' end||' '||a||' / '||assist_target||' assist';
   else
    reached:=progress_value>=ch.target;pct:=least(100,floor(100*progress_value::numeric/greatest(1,ch.target))::int);
    label:=least(progress_value,ch.target)||' / '||ch.target;
   end if;
   if not ch.details_verified and not done then label:=label||' · Premio storico da verificare'; end if;
   result:=result||jsonb_build_array(to_jsonb(ch)||jsonb_build_object('id',ch.challenge_id,'claimed',done,
    'eligible',reached and ch.details_verified and not done,'percent',pct,'progress_label',label,
    'manual_progress',progress_value,'manual_editable',ch.metric='manual' and ch.details_verified and not done and played>0));
 end loop;
 return result;
end;$$;
create or replace function public.mp_m1_adjust_archived(p_challenge_id text,p_week date,p_delta integer)
returns integer language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); today date:=(now() at time zone 'Europe/Rome')::date;
 yr integer; v_season text; ch jsonb; v integer;
begin
 if u is null then raise exception 'Accesso richiesto'; end if;
 if p_delta is null or p_delta not in (-1,1) then raise exception 'Variazione non consentita'; end if;
 yr:=extract(year from today)::int-case when extract(month from today)<9 then 1 else 0 end;
 v_season:=yr::text||'-'||(yr+1)::text;
 perform pg_catalog.pg_advisory_xact_lock(91542013);
 perform pg_catalog.pg_advisory_xact_lock(hashtext(u::text),hashtext(v_season));
 select x into ch from jsonb_array_elements(public.mp_m1_archive_week(p_week)) x where x->>'id'=p_challenge_id;
 if ch is null or not coalesce((ch->>'manual_editable')::boolean,false) then raise exception 'Obiettivo storico non modificabile'; end if;
 insert into public.matchpulse_m1_manual_progress(user_id,season_id,period_key,challenge_id,progress)
 values(u,v_season,p_week::text,p_challenge_id,greatest(0,p_delta))
 on conflict(user_id,season_id,period_key,challenge_id)
 do update set progress=least((ch->>'target')::int,greatest(0,public.matchpulse_m1_manual_progress.progress+p_delta))
 returning progress into v;
 return v;
end;$$;
revoke all on function public.mp_m1_archive_week(date) from public,anon,authenticated;
revoke all on function public.mp_m1_adjust_archived(text,date,integer) from public,anon,authenticated;
grant execute on function public.mp_m1_archive_week(date),public.mp_m1_adjust_archived(text,date,integer) to authenticated;
notify pgrst,'reload schema';


-- 20261213234950 matchpulse_archive_claim_rewards
CREATE OR REPLACE FUNCTION public.mp_m1_claim_archived(p_challenge_id text, p_week date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 v_user uuid:=(select auth.uid());
 v_today date:=(now() at time zone 'Europe/Rome')::date;
 v_week date:=date_trunc('week',now() at time zone 'Europe/Rome')::date;
 v_y integer;
 v_season text;
 v_start date;
 v_end date;
 v_period text;
 v_ch public.matchpulse_m1_challenges%rowtype;
 v_role text;
 v_progress integer:=0;
 v_goals integer:=0;
 v_assists integer:=0;
 v_inserted integer:=0;
 v_tokens integer;
 v_rewards jsonb;
 v_pack text;
 v_skin text;
 v_emblem text;
 v_already jsonb:='[]'::jsonb;
 v_awarded jsonb:='[]'::jsonb;
 v_skin_id text;
 v_arch jsonb;
begin
 if v_user is null then raise exception 'Accesso richiesto'; end if;
 v_y:=extract(year from v_today)::int-case when extract(month from v_today)<9 then 1 else 0 end;
 v_season:=v_y::text||'-'||(v_y+1)::text;
 v_start:=make_date(v_y,9,1);v_end:=make_date(v_y+1,9,1);
 perform mp_m1_archive.validate_week(p_week,v_start,v_week);
 v_period:=p_week::text;
 perform pg_catalog.pg_advisory_xact_lock(91542013);
 perform pg_catalog.pg_advisory_xact_lock(hashtext(v_user::text),hashtext(v_season));
 select x into v_arch from jsonb_array_elements(public.mp_m1_archive_week(p_week)) x
 where x->>'id'=p_challenge_id;
 if v_arch is null then raise exception 'Obiettivo storico non disponibile'; end if;
 if coalesce((v_arch->>'claimed')::boolean,false) then raise exception 'Premio già riscattato'; end if;
 if not coalesce((v_arch->>'eligible')::boolean,false) then raise exception 'Obiettivo storico non completato o premio non verificato'; end if;
 v_ch:=jsonb_populate_record(null::public.matchpulse_m1_challenges,v_arch);
 if v_ch.scope='role' then
   v_role:=mp_m1_archive.locked_role(v_user,v_season,p_week,v_start,v_end);
   if v_role is null or v_role<>v_ch.role then raise exception 'Ruolo storico non valido'; end if;
   insert into public.matchpulse_m1_role_locks(user_id,season_id,week_key,role)
     values(v_user,v_season,v_period,v_role) on conflict do nothing;
   if not exists(select 1 from public.matchpulse_m1_role_locks where user_id=v_user and season_id=v_season and week_key=v_period and role=v_ch.role)
     then raise exception 'Ruolo storico non valido'; end if;
 end if;

 v_rewards:=v_ch.reward_config;
 v_tokens:=case when v_rewards is null then v_ch.reward
              else coalesce((v_rewards->>'tokens')::integer,0) end;
 v_pack:=nullif(v_rewards->>'pack_id','');
 v_skin:=nullif(v_rewards->>'skin_id','');
 v_emblem:=nullif(v_rewards->>'emblem_id','');

 insert into public.matchpulse_m1_claims
   (user_id,season_id,period_key,challenge_id,tokens)
 values(v_user,v_season,v_period,v_ch.id,v_tokens)
 on conflict do nothing;
 get diagnostics v_inserted=row_count;
 if v_inserted=0 then raise exception 'Premio già riscattato'; end if;

 if v_tokens>0 then
   insert into public.matchpulse_m1_wallet_ledger
     (user_id,season_id,source_key,amount)
   values(v_user,v_season,v_period||':'||v_ch.id,v_tokens);
 end if;

 for v_skin_id in
   select distinct x from (values(v_skin),(v_emblem)) a(x)
   where x is not null
 loop
   if not exists(select 1 from public.matchpulse_m2_skins where id=v_skin_id) then
     raise exception 'Cosmetico premio non disponibile (%)',v_skin_id;
   end if;
   insert into public.matchpulse_m2_inventory
     (user_id,season_id,skin_id,obtained_by)
   values(v_user,v_season,v_skin_id,'reward')
   on conflict(user_id,season_id,skin_id) do nothing;
   get diagnostics v_inserted=row_count;
   if v_inserted>0 then
     v_awarded:=v_awarded||to_jsonb(v_skin_id);
   else
     v_already:=v_already||to_jsonb(v_skin_id);
   end if;
 end loop;

 if v_pack is not null then
   if not exists(select 1 from public.matchpulse_m2_packs
     where id=v_pack) then
     raise exception 'Pacchetto premio non trovato';
   end if;
   insert into public.matchpulse_m1_bonus_packs
     (user_id,season_id,period_key,challenge_id,pack_id)
   values(v_user,v_season,v_period,v_ch.id,v_pack);
 end if;

 return jsonb_build_object(
   'tokens',v_tokens,'season',v_season,
   'challenge_id',v_ch.id,'challenge',v_ch.id,
   'pack_id',v_pack,'skin_awarded',v_awarded,'already_owned',v_already
 );
end;
$function$;

create or replace function public.mp_m8_reward_after_claim()
returns trigger language plpgsql security definer set search_path='' as $fn$
declare r jsonb;
begin
 if length(new.period_key)=10 and new.period_key < (date_trunc('week',now() at time zone 'Europe/Rome')::date)::text then
   select v.reward_config into r from public.matchpulse_m1_goal_versions v
   where v.challenge_id=new.challenge_id and v.effective_week<=new.period_key::date
   order by v.effective_week desc limit 1;
 else
   select reward_config into r from public.matchpulse_m1_challenges where id=new.challenge_id;
 end if;
 insert into public.matchpulse_m8_owned(user_id,item_id,source)
 select new.user_id,c.id,'reward' from public.matchpulse_m8_catalog c
 where (c.kind='title' and c.id=r->>'title_id') or (c.kind='plate' and c.id=r->>'plate_id')
 on conflict do nothing;
 if coalesce((r->>'identity_pack')::boolean,false) then
 insert into public.matchpulse_m8_bonus(user_id,challenge_id,season_id,period_key)
 values(new.user_id,new.challenge_id,new.season_id,new.period_key) on conflict do nothing;
 end if;
 return new;
end;$fn$;
revoke all on function public.mp_m1_claim_archived(text,date) from public,anon,authenticated;
grant execute on function public.mp_m1_claim_archived(text,date) to authenticated;
notify pgrst,'reload schema';