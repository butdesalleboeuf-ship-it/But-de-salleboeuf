begin;
alter table public.membres enable row level security;
revoke all on public.membres from anon, authenticated;
grant select on public.membres to authenticated;
create table if not exists public.evenements (
 id uuid primary key default gen_random_uuid(),
 titre text not null check (char_length(titre) between 1 and 150),
 date_evenement date not null,
 lieu text not null,
 categorie text not null check (categorie in ('Qualification','Concours','CDC','Alerte')),
 created_at timestamptz not null default now()
);
create table if not exists public.inscriptions (
 evenement_id uuid references public.evenements(id) on delete cascade,
 membre_id uuid references public.membres(id) on delete cascade default auth.uid(),
 statut text not null check (statut in ('interesse','non_interesse')),
 primary key(evenement_id,membre_id)
);
alter table public.evenements enable row level security;
alter table public.inscriptions enable row level security;
revoke all on public.evenements, public.inscriptions from anon, authenticated;
grant select,insert,update,delete on public.evenements, public.inscriptions to authenticated;
drop policy if exists beta_lire_evenements on public.evenements;
create policy beta_lire_evenements on public.evenements for select to authenticated using (exists(select 1 from public.membres m where m.id=auth.uid() and m.actif));
drop policy if exists beta_gerer_evenements on public.evenements;
create policy beta_gerer_evenements on public.evenements for all to authenticated using (exists(select 1 from public.membres m where m.id=auth.uid() and m.actif and m.role='proprietaire')) with check (exists(select 1 from public.membres m where m.id=auth.uid() and m.actif and m.role='proprietaire'));
drop policy if exists beta_lire_inscriptions on public.inscriptions;
create policy beta_lire_inscriptions on public.inscriptions for select to authenticated using (exists(select 1 from public.membres m where m.id=auth.uid() and m.actif and (m.role='proprietaire' or membre_id=auth.uid())));
drop policy if exists beta_gerer_inscriptions on public.inscriptions;
create policy beta_gerer_inscriptions on public.inscriptions for all to authenticated using (membre_id=auth.uid() and exists(select 1 from public.membres m where m.id=auth.uid() and m.actif)) with check (membre_id=auth.uid() and exists(select 1 from public.membres m where m.id=auth.uid() and m.actif));
commit;