# BUT DE SALLEBOEUF — Version 1.0 candidate

**Ne pas fusionner ni activer sur les vraies données avant les tests.**
Cette branche part de main au 20/12/2026, conserve la PWA, les icônes, les comptes, les événements et les inscriptions historiques. Elle est distincte de la PR #2 ancienne. Pas de modification de main ni de Supabase pendant la préparation.

## Nouveaux modules

- Accueil qualifications/grands concours, CDC, alertes et présence aux entraînements.
- Calendrier mensuel + recherche ville/catégorie/département + liste des prochains + favoris synchronisés.
- Saisie de concours, import contrôlé de données officielles, source par événement, couleurs Provençal/Promotion.
- Invitations nominatives uniques de 48h, confirmation d'e-mail, profil et accès par catégorie. Comptes test anonymes existants conservés, mais **à migrer vers compte vérifié avant lancement**.
- Équipes et partenaires, résultats et statistiques, fil d'actualités avec validation du propriétaire et réactions, contact uniquement avec les admins.
- Tarifs indicatifs et accès extérieurs/gratuits réservés au propriétaire, demandes de modification soumises à approbation. Pas de paiement intégré.
- Météo sur demande, commune à choisir en cas d'ambiguïté, température/pluie/vent, cache temporaire, prévisions uniquement dans l'horizon du fournisseur. Open-Meteo désactivé par défaut : vérifier les conditions non commerciales avant activation. Météo-France reste accessible via lien.
- Synchronisation de la page toutes les 30 secondes au premier plan et à la reprise, sans WebSocket. Actualisation manuelle pour messages. Mise à jour PWA sur la même URL, sans cache des données de membre.

## Installation de la migration (propriétaire, depuis le Samsung, Chrome version ordinateur)

1. Dans Supabase Dashboard > projet existant, sauvegarder la structure et les données, tester une restauration. Identifier les types/contraintes des tables membres, evenements, inscriptions et la signature supprimer_evenement. Ne pas saisir de mot de passe ou clé secrète dans GitHub.
2. Dans SQL Editor, ouvrir New query et coller le fichier supabase/version-finale.sql de cette branche. Relire, exécuter dans un projet de test avec la structure historique, puis inspecter tous les résultats. En cas d'erreur, ne pas continuer : la transaction est annulée. Les tables ajoutées commencent vides, aucune date officielle n'est publiée automatiquement.
3. Vérifier Authentication > URL Configuration : URL PWA existante et redirections nécessaires aux invitations. Configurer l'envoi d'e-mail (SMTP adapté et captcha selon projet) ; autoriser la création de comptes Auth mais pas l'accès club sans invitation. Vérifier l'expiration des confirmations. Tester un compte externe non invité : aucun accès aux données. Activer MFA pour le compte propriétaire du dashboard.
4. Tester la branche dans une copie de préproduction avec données fictives. Le service worker installé en production n'est pas touché. Vérifier les scénarios ci-dessous.
5. Contrôler et exécuter supabase/activation-finale.sql en fenêtre de maintenance après validation de la nouvelle version. Ce script restreint les anciennes fonctions de suppression et invitations bêta ; sauvegarder auparavant. Revoir aussi toutes les anciennes RPC et politiques (annuaire, gestion des membres, inscriptions, notifications, événements masqués). L'activation seule ne constitue pas un audit complet.
6. Seulement après accord de Quentin : fusionner la PR vers main. GitHub Pages republie ensuite la PWA. Garder la même URL et le manifeste.
7. Créer une invitation pour chaque testeur avec l'e-mail exact, gratuitement. Vérifier l'activation après confirmation, le refus du lien réutilisé et révoqué.

## Calendrier officiel

Le bouton Importer le calendrier propose 7 événements de janvier 2027, à vérifier avant publication, issus des pages officielles :
- https://www.comitepetanquegironde.fr/en-savoir-plus/concours-seniors-decembre-2026-janvier-2027-165347
- https://comitepetanquegironde.fr/en-savoir-plus/concours-veterans-decembre-2026-janvier-2027-135312
- https://comitepetanquegironde.fr/en-savoir-plus/championnats-2027-161513 (championnats sous forme d'images, non importés).

Les dates des qualifications et autres départements doivent être vérifiées et ajoutées via l'import ; pas de dates fictives ni d'import en direct supposé. Format ; date;département;catégorie;ville/club;titre;URL;oui/non. Les lignes importées sont enregistrées individuellement; réimporter après correction ne crée pas de doublon pour une clef identique.

## Recette à deux comptes, sans données personnelles réelles

- Compte propriétaire et testeur limité : se connecter, afficher les modules autorisés.
- Inviter avec e-mail vérifié, tenter une autre adresse, réutiliser et révoquer un lien ; tester expiration, déconnexion/reconnexion.
- Vérifier le refus d'une écriture admin non propriétaire, d'un changement de rôle et la confidentialité tarifaire, y compris via API, pas seulement dans l'interface. Exécuter un audit des RLS/RPC historiques ; examiner les permissions de chaque catégorie et le comportement des anciens comptes anonymes.
- Créer concours et entraînement ; tester présence oui/non, démarrage de l'app sur l'autre appareil, fenêtre de rafraîchissement, favoris, partenaire extérieur, équipe et résultat.
- Tester la demande de modification, publication sociale en attente, refus/approbation, messages admin et absence de MP entre membres.
- Tester connexion perdue, actualisation, navigateur Android et iOS, aide taille/contraste, zoom, icônes, et réinstallation non nécessaire. Tester météo à J+1 et date hors horizon.
- Vérifier qu'un événement supprimé ne laisse pas de données visibles ; vérifier les doublons et sauvegarde/restauration.

## Limites avant lancement

La migration n'est pas exécutée ni testée sur la base réelle. Les droits historiques et les conditions du fournisseur météo doivent être validés. Les notifications actuelles sont internes, pas des notifications push OS. La messagerie admin doit être actualisée dans son écran; pas de conversation privée membre-membre. Actualités modérées et liens HTTPS, pas de dépôt de photos privées. La demande acceptée reste à appliquer par Quentin. Aucun paiement ni vérification du numéro de téléphone. Les dates 2027 complètes, l'accès réel à deux comptes, le navigateur mobile et le rendu sur le Samsung restent à vérifier.
