BEGIN;
ALTER TABLE public.membres ADD COLUMN IF NOT EXISTS categorie_acces text NOT NULL DEFAULT 'club' CHECK (categorie_acces IN ('club','exterieur','gratuit'));
CREATE OR REPLACE FUNCTION public.gestion_membres()
RETURNS TABLE(id uuid, nom text, prenom text, role text, actif boolean, categorie_acces text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT m.id,m.nom,m.prenom,m.role,m.actif,m.categorie_acces FROM public.membres m
 WHERE EXISTS (SELECT 1 FROM public.membres p WHERE p.id=auth.uid() AND p.actif AND p.role='proprietaire')
 ORDER BY m.nom,m.prenom;
$$;
CREATE OR REPLACE FUNCTION public.modifier_membre(p_id uuid,p_nom text,p_prenom text,p_role text,p_actif boolean,p_categorie text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.membres WHERE id=auth.uid() AND actif AND role='proprietaire') THEN RAISE EXCEPTION 'Accès interdit'; END IF;
 IF p_id=auth.uid() OR p_role IS NULL OR p_role NOT IN ('admin','membre') OR p_actif IS NULL OR p_categorie IS NULL OR p_categorie NOT IN ('club','exterieur','gratuit') OR coalesce(char_length(trim(p_nom)),0) NOT BETWEEN 1 AND 100 OR coalesce(char_length(trim(p_prenom)),0) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Modification interdite ou invalide'; END IF;
 UPDATE public.membres SET nom=trim(p_nom),prenom=trim(p_prenom),role=p_role,actif=p_actif,categorie_acces=p_categorie WHERE id=p_id AND role<>'proprietaire';
 IF NOT FOUND THEN RAISE EXCEPTION 'Membre introuvable ou protégé'; END IF;
END; $$;
REVOKE ALL ON FUNCTION public.gestion_membres() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.modifier_membre(uuid,text,text,text,boolean,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gestion_membres() TO authenticated;
GRANT EXECUTE ON FUNCTION public.modifier_membre(uuid,text,text,text,boolean,text) TO authenticated;
COMMIT;