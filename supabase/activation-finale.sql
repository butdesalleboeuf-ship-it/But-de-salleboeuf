-- À exécuter SEULEMENT APRÈS migration, tests avec comptes fictifs, et validation de la nouvelle version.
begin;
alter table public.evenements enable row level security;
alter table public.inscriptions enable row level security;
drop policy if exists bs_legacy_event_read on public.evenements;
create policy bs_legacy_event_read on public.evenements as restrictive for select to authenticated using(public.bs_can('calendar'));
drop policy if exists bs_legacy_event_add on public.evenements;
create policy bs_legacy_event_add on public.evenements as restrictive for insert to authenticated with check(public.bs_role()='proprietaire');
drop policy if exists bs_legacy_event_edit on public.evenements;
create policy bs_legacy_event_edit on public.evenements as restrictive for update to authenticated using(public.bs_role()='proprietaire') with check(public.bs_role()='proprietaire');
drop policy if exists bs_legacy_event_delete on public.evenements;
create policy bs_legacy_event_delete on public.evenements as restrictive for delete to authenticated using(public.bs_role()='proprietaire');
drop policy if exists bs_legacy_entry_read on public.inscriptions;
create policy bs_legacy_entry_read on public.inscriptions as restrictive for select to authenticated using(public.bs_can('entries'));
drop policy if exists bs_legacy_entry_add on public.inscriptions;
create policy bs_legacy_entry_add on public.inscriptions as restrictive for insert to authenticated with check(public.bs_can('entries') and membre_id=auth.uid());
drop policy if exists bs_legacy_entry_edit on public.inscriptions;
create policy bs_legacy_entry_edit on public.inscriptions as restrictive for update to authenticated using(public.bs_can('entries') and membre_id=auth.uid()) with check(public.bs_can('entries') and membre_id=auth.uid());
drop policy if exists bs_legacy_entry_delete on public.inscriptions;
create policy bs_legacy_entry_delete on public.inscriptions as restrictive for delete to authenticated using(public.bs_can('entries') and membre_id=auth.uid());
-- Retirer l'accès direct aux anciennes fonctions sensibles ; le wrapper vérifie le propriétaire.
-- Les invitations bêta anonymes deviennent inactives ; les comptes existants ne sont pas supprimés.
do $$ declare r record; begin
 for r in select p.proname, pg_get_function_identity_arguments(p.oid) args from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('supprimer_evenement','creer_invitation_beta','utiliser_invitation_beta')
 loop execute format('revoke execute on function public.%I(%s) from public, anon, authenticated',r.proname,r.args); end loop;
end $$;
commit;
-- Contrôler aussi les politiques historiques de membres, les RPC modifier_membre/gestion_membres/annuaire_club,
-- les notifications et les événements masqués. Ne pas déclarer la sécurité finale validée sans tests négatifs.
