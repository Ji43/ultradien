# Synchronisation Supabase (réglage unique)

La synchro est facultative : sans réglage, tout reste dans le navigateur de l'appareil.

1. Créer un projet gratuit sur https://supabase.com.
2. **SQL Editor** : coller le contenu de `supabase/schema.sql`, puis *Run*. Il crée la table `ultradien_docs` avec une sécurité par ligne : chaque compte ne voit que ses propres documents.
3. Section **Authentication**, liste *Users* : ajouter un utilisateur (e-mail + mot de passe) en cochant la confirmation automatique. Pour un usage personnel, désactiver ensuite les inscriptions publiques dans les réglages d'authentification.
4. **Project Settings > API** : copier *Project URL* et la clé **anon / publishable** dans `.env` (ou `.env.local` pour un essai sur une seule machine, voir `.env.example`).
   - Jamais une clé secrète (`service_role`, `sb_secret_…`) : tout ce fichier part dans le navigateur.
5. Publier (commit et push sur `main`), ouvrir l'appli, onglet Carnet > « Sauvegarde et synchronisation » > se connecter avec le compte de l'étape 3, sur chaque appareil.

## Fonctionnement (résumé)

- Trois familles de documents dans la table : `state`, `notes`, `log-AAAA-MM`.
- Pas de scrutation périodique : lecture des seules « têtes » (`id`, `updated_at`), téléchargement des seuls documents modifiés, envoi des documents modifiés 30 s après un changement, au passage en arrière-plan et à la fermeture.
- Fusion sans perte (la modification la plus récente gagne ; suppressions propagées par tombstones).
- Hors ligne : les changements restent « en attente » et partent au retour du réseau.
