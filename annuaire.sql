CREATE OR REPLACE FUNCTION public.annuaire_club()
RETURNS TABLE(nom text, prenom text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
 SELECT m.nom, m.prenom FROM public.membres m
 WHERE m.actif IS TRUE AND EXISTS (
 SELECT 1 FROM public.membres me WHERE me.id = auth.uid() AND me.actif IS TRUE
 )
 ORDER BY m.nom, m.prenom;
$$;
REVOKE ALL ON FUNCTION public.annuaire_club() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.annuaire_club() TO authenticated;