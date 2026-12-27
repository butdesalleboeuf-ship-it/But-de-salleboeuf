-- BUT DE SALLEBOEUF • version finale candidate
-- Exécuter uniquement dans le projet Supabase existant après sauvegarde.
-- Transaction additive, ne supprime ni ne recrée les comptes/événements existants.
begin;

-- Les tables historiques sont nécessaires. Si la structure ne correspond pas,
-- la transaction entière échoue et aucun changement n'est enregistré.
do $$ begin
  if to_regclass('public.membres') is null or to_regclass('public.evenements') is null
     or to_regclass('public.inscriptions') is null then
    raise exception 'Tables historiques absentes : ne pas installer dans un autre projet.';
  end if;
end $$;

create or replace function public.bs_role() returns text
language sql stable security definer set search_path = ''
as $$ select m.role::text from public.membres m where m.id = auth.uid() and m.actif limit 1 $$;
revoke all on function public.bs_role() from public, anon, authenticated;
grant execute on function public.bs_role() to authenticated;

create table if not exists public.bs_config (
  id boolean primary key default true check(id),
  club_fee numeric(7,2) not null default 10 check(club_fee>=0),
  external_fee numeric(7,2) not null default 13 check(external_fee>=0),
  weather_enabled boolean not null default false,
  external_sections text[] not null default array['calendar','entries','favorites','contact'],
  free_sections text[] not null default array['calendar','entries','favorites','contact','teams','stats','social']
);
insert into public.bs_config(id) values (true) on conflict do nothing;
create or replace function public.bs_can(p_section text) returns boolean
language sql stable security definer set search_path = ''
as $$
 select coalesce((select case when m.role::text='proprietaire' then true
  when m.categorie_acces::text='club' then true
  when m.categorie_acces::text='exterieur' then p_section=any(c.external_sections)
  when m.categorie_acces::text='gratuit' then p_section=any(c.free_sections)
  else false end
  from public.membres m cross join public.bs_config c where m.id=auth.uid() and m.actif and c.id),false)
$$;
revoke all on function public.bs_can(text) from public, anon, authenticated;
grant execute on function public.bs_can(text) to authenticated;
create or replace function public.bs_options() returns jsonb
language sql stable security definer set search_path = ''
as $$ select case when public.bs_role() is null then null else jsonb_build_object(
 'weather',c.weather_enabled, 'sections', array(select s from unnest(array['calendar','entries','favorites','contact','teams','stats','social']) s where public.bs_can(s))) end
 from public.bs_config c where id $$;
revoke all on function public.bs_options() from public,anon,authenticated;
grant execute on function public.bs_options() to authenticated;

create table if not exists public.bs_event_meta (
 event_id text primary key,
 title text not null check(length(title) between 1 and 200),
 category text not null check(category in ('Qualification','Concours','CDC','CDC – Amical','Provençal','Promotion','Ouvert à tous','Fête','Alerte','Entraînement')),
 department text not null default '33' check(department ~ '^[0-9]{2}$'),
 major boolean not null default false,
 source_url text not null default '' check(length(source_url)<=1000 and (source_url='' or source_url like 'https://%'))
);
create table if not exists public.bs_favorites (
 event_id text not null, member_id uuid not null default auth.uid(), primary key(event_id,member_id)
);
create table if not exists public.bs_entries (
 event_id text not null, member_id uuid not null default auth.uid(),
 mode text not null check(mode in ('recherche','complete')),
 partners text not null default '' check(length(partners)<=300),
 updated_at timestamptz not null default now(), primary key(event_id,member_id)
);
create table if not exists public.bs_teams (
 id uuid primary key default gen_random_uuid(), event_id text not null,
 name text not null check(length(name) between 1 and 120),
 roster text not null check(length(roster) between 1 and 600),
 result text not null default '' check(length(result)<=250)
);
create table if not exists public.bs_results (
 id uuid primary key default gen_random_uuid(), event_id text not null,
 member_id uuid not null, wins integer not null check(wins between 0 and 100),
 losses integer not null check(losses between 0 and 100),
 placement text not null default '' check(length(placement)<=100),
 unique(event_id,member_id)
);
create table if not exists public.bs_messages (
 id uuid primary key default gen_random_uuid(),
 thread_owner uuid not null, sender_id uuid not null default auth.uid(),
 body text not null check(length(trim(body)) between 1 and 1500),
 created_at timestamptz not null default now()
);
create table if not exists public.bs_posts (
 id uuid primary key default gen_random_uuid(), author_id uuid not null default auth.uid(),
 title text not null check(length(trim(title)) between 1 and 140),
 body text not null check(length(trim(body)) between 1 and 2000),
 state text not null default 'pending' check(state in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create table if not exists public.bs_reactions (
 post_id uuid not null references public.bs_posts(id) on delete cascade,
 member_id uuid not null default auth.uid(), primary key(post_id,member_id)
);
create table if not exists public.bs_requests (
 id uuid primary key default gen_random_uuid(), author_id uuid not null default auth.uid(),
 body text not null check(length(trim(body)) between 1 and 1500),
 state text not null default 'pending' check(state in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create table if not exists public.bs_invites (
 id uuid primary key default gen_random_uuid(),
 token_hash text not null unique, email text not null check(length(email) between 3 and 254),
 first_name text not null check(length(trim(first_name)) between 1 and 100),
 last_name text not null check(length(trim(last_name)) between 1 and 100),
 role text not null check(role in ('membre','admin')),
 access_category text not null check(access_category in ('club','exterieur','gratuit')),
 expires_at timestamptz not null, used_at timestamptz, revoked_at timestamptz,
 created_at timestamptz not null default now()
);

-- Vérifier qu'un événement existe (les identifiants historiques sont conservés).
create or replace function public.bs_event_exists(p_event text) returns boolean
language sql stable security definer set search_path = ''
as $$ select public.bs_role() is not null and exists(select 1 from public.evenements where id::text=p_event) $$;
revoke all on function public.bs_event_exists(text) from public,anon,authenticated;
grant execute on function public.bs_event_exists(text) to authenticated;

-- Toutes les tables ajoutées sont privées. Authentification + politiques par opération.
do $$ declare t text;
begin
 foreach t in array array['bs_config','bs_event_meta','bs_favorites','bs_entries','bs_teams','bs_results','bs_messages','bs_posts','bs_reactions','bs_requests','bs_invites']
 loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
 end loop;
end $$;
grant select,update on public.bs_config to authenticated;
grant select on public.bs_event_meta to authenticated;
grant select,insert,delete on public.bs_favorites to authenticated;
grant select,insert,update,delete on public.bs_entries to authenticated;
grant select,insert,update,delete on public.bs_teams,public.bs_results to authenticated;
grant select,insert on public.bs_messages to authenticated;
grant select,insert,update,delete on public.bs_posts to authenticated;
grant select,insert,delete on public.bs_reactions to authenticated;
grant select,insert,update on public.bs_requests to authenticated;
-- Les invitations sont accessibles uniquement par RPC (jamais de jeton en lecture directe).
do $$ declare t text; p record;
begin
 for p in select tablename,policyname from pg_policies where schemaname='public' and tablename in
 ('bs_config','bs_event_meta','bs_favorites','bs_entries','bs_teams','bs_results','bs_messages','bs_posts','bs_reactions','bs_requests','bs_invites')
 loop execute format('drop policy %I on public.%I',p.policyname,p.tablename); end loop;
end $$;
create policy bs_config_owner_read on public.bs_config for select to authenticated using(public.bs_role()='proprietaire');
create policy bs_config_owner_write on public.bs_config for update to authenticated using(public.bs_role()='proprietaire') with check(public.bs_role()='proprietaire');
create policy bs_meta_read on public.bs_event_meta for select to authenticated using(public.bs_can('calendar') and public.bs_event_exists(event_id));
create policy bs_fav_read on public.bs_favorites for select to authenticated using(public.bs_can('favorites') and member_id=auth.uid());
create policy bs_fav_insert on public.bs_favorites for insert to authenticated with check(public.bs_can('favorites') and member_id=auth.uid() and public.bs_event_exists(event_id));
create policy bs_fav_delete on public.bs_favorites for delete to authenticated using(public.bs_can('favorites') and member_id=auth.uid());
create policy bs_entry_read on public.bs_entries for select to authenticated using(public.bs_can('entries') and public.bs_event_exists(event_id));
create policy bs_entry_insert on public.bs_entries for insert to authenticated with check(public.bs_can('entries') and member_id=auth.uid() and public.bs_event_exists(event_id));
create policy bs_entry_update on public.bs_entries for update to authenticated using(public.bs_can('entries') and member_id=auth.uid()) with check(public.bs_can('entries') and member_id=auth.uid() and public.bs_event_exists(event_id));
create policy bs_entry_delete on public.bs_entries for delete to authenticated using(public.bs_can('entries') and member_id=auth.uid());
create policy bs_team_read on public.bs_teams for select to authenticated using(public.bs_can('teams') and public.bs_event_exists(event_id));
create policy bs_team_add on public.bs_teams for insert to authenticated with check(public.bs_role()='proprietaire' and public.bs_event_exists(event_id));
create policy bs_team_edit on public.bs_teams for update to authenticated using(public.bs_role()='proprietaire') with check(public.bs_role()='proprietaire' and public.bs_event_exists(event_id));
create policy bs_team_delete on public.bs_teams for delete to authenticated using(public.bs_role()='proprietaire');
create policy bs_result_read on public.bs_results for select to authenticated using(public.bs_can('stats') and public.bs_event_exists(event_id));
create policy bs_result_add on public.bs_results for insert to authenticated with check(public.bs_role()='proprietaire' and public.bs_event_exists(event_id));
create policy bs_result_edit on public.bs_results for update to authenticated using(public.bs_role()='proprietaire') with check(public.bs_role()='proprietaire' and public.bs_event_exists(event_id));
create policy bs_result_delete on public.bs_results for delete to authenticated using(public.bs_role()='proprietaire');
create policy bs_message_read on public.bs_messages for select to authenticated using(public.bs_can('contact') and (thread_owner=auth.uid() or public.bs_role() in ('admin','proprietaire')));
create policy bs_message_insert on public.bs_messages for insert to authenticated with check(public.bs_can('contact') and sender_id=auth.uid() and
 (thread_owner=auth.uid() or public.bs_role() in ('admin','proprietaire')));
create policy bs_post_read on public.bs_posts for select to authenticated using(public.bs_can('social') and (state='approved' or author_id=auth.uid() or public.bs_role()='proprietaire'));
create policy bs_post_insert on public.bs_posts for insert to authenticated with check(public.bs_can('social') and author_id=auth.uid() and (state='pending' or public.bs_role()='proprietaire'));
create policy bs_post_update on public.bs_posts for update to authenticated using(public.bs_role()='proprietaire') with check(public.bs_role()='proprietaire');
create policy bs_post_delete on public.bs_posts for delete to authenticated using(public.bs_role()='proprietaire');
create policy bs_like_read on public.bs_reactions for select to authenticated using(public.bs_can('social') and exists(select 1 from public.bs_posts p where p.id=post_id and p.state='approved'));
create policy bs_like_insert on public.bs_reactions for insert to authenticated with check(public.bs_can('social') and member_id=auth.uid() and exists(select 1 from public.bs_posts p where p.id=post_id and p.state='approved'));
create policy bs_like_delete on public.bs_reactions for delete to authenticated using(public.bs_can('social') and member_id=auth.uid());
create policy bs_request_read on public.bs_requests for select to authenticated using(public.bs_role() is not null and (author_id=auth.uid() or public.bs_role()='proprietaire'));
create policy bs_request_add on public.bs_requests for insert to authenticated with check(public.bs_role() in ('admin','proprietaire') and author_id=auth.uid() and state='pending');
create policy bs_request_edit on public.bs_requests for update to authenticated using(public.bs_role()='proprietaire') with check(public.bs_role()='proprietaire');

-- Ajouts de concours et import : transaction atomique, propriétaire seulement.
-- Catégories historiques conservées ; les sous-types sont dans bs_event_meta.
create or replace function public.bs_publish_event(p_title text,p_day date,p_place text,p_category text,p_department text,p_major boolean,p_source text)
returns text language plpgsql security definer set search_path = '' as $$
declare eid text; old_cat public.evenements.categorie%type;
begin
 if public.bs_role() is distinct from 'proprietaire' then raise exception 'Accès interdit'; end if;
 if nullif(trim(p_title),'') is null or nullif(trim(p_place),'') is null or p_day is null then raise exception 'Événement incomplet'; end if;
 old_cat:=case when p_category='Qualification' then 'Qualification' when p_category in ('CDC','CDC – Amical') then 'CDC' when p_category in ('Alerte','Entraînement') then 'Alerte' else 'Concours' end;
 -- Verrou transactionnel anti-doublon sur la clef logique.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(concat_ws('|',p_title,p_day,p_place,p_category),0));
 select e.id::text into eid from public.evenements e
 left join public.bs_event_meta m on m.event_id=e.id::text
 where e.date_evenement::date=p_day and lower(trim(e.lieu))=lower(trim(p_place)) and lower(trim(coalesce(m.title,e.titre)))=lower(trim(p_title)) and coalesce(m.category,e.categorie::text)=p_category limit 1;
 if eid is not null then return eid; end if;
 insert into public.evenements(titre,date_evenement,lieu,categorie) values (p_title,p_day,p_place,old_cat) returning id::text into eid;
 insert into public.bs_event_meta(event_id,title,category,department,major,source_url)
 values (eid,trim(p_title),p_category,p_department,coalesce(p_major,false),coalesce(p_source,''));
 return eid;
end $$;
revoke all on function public.bs_publish_event(text,date,text,text,text,boolean,text) from public,anon,authenticated;
grant execute on function public.bs_publish_event(text,date,text,text,text,boolean,text) to authenticated;

create or replace function public.bs_delete_event(p_event text) returns void language plpgsql security definer set search_path = '' as $
begin
 if public.bs_role() is distinct from 'proprietaire' then raise exception 'Accès interdit'; end if;
 perform public.supprimer_evenement(e.id) from public.evenements e where e.id::text=p_event;
 delete from public.bs_event_meta where event_id=p_event;
 delete from public.bs_favorites where event_id=p_event;
 delete from public.bs_entries where event_id=p_event;
 delete from public.bs_teams where event_id=p_event;
 delete from public.bs_results where event_id=p_event;
end $;
revoke all on function public.bs_delete_event(text) from public,anon,authenticated;
grant execute on function public.bs_delete_event(text) to authenticated;


-- Invitation finale : e-mail confirmé + compte correspondant + jeton aléatoire
-- expirant après 48h, consommé dans la même transaction que le profil.
create or replace function public.bs_create_invite(p_email text,p_first text,p_last text,p_role text,p_category text)
returns text language plpgsql security definer set search_path = '' as $$
declare token text:= gen_random_uuid()::text||gen_random_uuid()::text;
begin
 if public.bs_role() is distinct from 'proprietaire' then raise exception 'Accès interdit'; end if;
 if p_email !~* '^[^@ ]+@[^@ ]+\.[^@ ]+$' then raise exception 'E-mail invalide'; end if;
 insert into public.bs_invites(token_hash,email,first_name,last_name,role,access_category,expires_at)
 values(md5(token),lower(trim(p_email)),trim(p_first),trim(p_last),p_role,p_category,now()+interval '48 hours');
 return token;
end $$;
create or replace function public.bs_claim_invite(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare inv public.bs_invites%rowtype; actual_email text; member_role public.membres.role%type; member_category public.membres.categorie_acces%type;
begin
 if auth.uid() is null then raise exception 'Connexion nécessaire'; end if;
 select lower(email) into actual_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
 if actual_email is null then raise exception 'Confirmez votre e-mail'; end if;
 if exists(select 1 from public.membres where id=auth.uid()) then raise exception 'Ce compte est déjà lié au club'; end if;
 select * into inv from public.bs_invites where token_hash=md5(p_token) for update;
 if not found or inv.used_at is not null or inv.revoked_at is not null or inv.expires_at<=now() or inv.email<>actual_email then raise exception 'Invitation invalide ou expirée'; end if;
 member_role:=inv.role; member_category:=inv.access_category;
 insert into public.membres(id,nom,prenom,role,actif,categorie_acces)
 values (auth.uid(),inv.last_name,inv.first_name,member_role,true,member_category);
 update public.bs_invites set used_at=now() where id=inv.id;
 return true;
end $$;
create or replace function public.bs_list_invites() returns table(id uuid,email text,expires_at timestamptz,used_at timestamptz,revoked_at timestamptz)
language sql stable security definer set search_path = '' as $$
 select i.id,i.email,i.expires_at,i.used_at,i.revoked_at from public.bs_invites i where public.bs_role()='proprietaire' order by i.created_at desc
$$;
create or replace function public.bs_revoke_invite(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$ begin
 if public.bs_role() is distinct from 'proprietaire' then raise exception 'Accès interdit'; end if;
 update public.bs_invites set revoked_at=now() where id=p_id and used_at is null;
end $$;
revoke all on function public.bs_create_invite(text,text,text,text,text),public.bs_claim_invite(text),public.bs_list_invites(),public.bs_revoke_invite(uuid) from public,anon,authenticated;
grant execute on function public.bs_create_invite(text,text,text,text,text),public.bs_claim_invite(text),public.bs_list_invites(),public.bs_revoke_invite(uuid) to authenticated;

-- Remontée des noms seulement, selon droits, sans adresse ou autre donnée privée.
create or replace function public.bs_names() returns table(id uuid,nom text,prenom text)
language sql stable security definer set search_path = '' as $$
 select m.id,m.nom::text,m.prenom::text from public.membres m where m.actif and public.bs_role() is not null
$$;
revoke all on function public.bs_names() from public,anon,authenticated;
grant execute on function public.bs_names() to authenticated;
commit;

-- Audit non destructif à exécuter ensuite (ne remplace pas un test RLS).
select tablename,rowsecurity from pg_tables where schemaname='public' order by tablename;
select tablename,policyname,roles,cmd,qual,with_check from pg_policies where schemaname='public' order by tablename,policyname;
