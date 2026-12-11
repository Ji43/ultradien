# Synchronisation Supabase (réglage unique)

La synchro est facultative : sans réglage, tout reste dans le navigateur de l'appareil.

1. Créer un projet gratuit sur https://supabase.com.
2. **SQL Editor** : coller le contenu de `supabase.sql`, puis *Run*. Il crée la table `ultradien_docs` avec une sécurité par ligne : chaque compte ne voit que ses propres documents.
3. Section **Authentication**, liste *Users* : ajouter un utilisateur (e-mail + mot de passe) en cochant la confirmation automatique. Pour un usage personnel, désactiver ensuite les inscriptions publiques dans les réglages d'authentification.
4. **Project Settings > API** : copier *Project URL* et la clé **anon / publishable** dans `config.js`.
   - Jamais la clé `service_role`.
5. Publier (`python3 build.py --bump`, commit, push), ouvrir l'appli, onglet Historique > « Sauvegarde et synchronisation » > se connecter avec le compte de l'étape 3, sur chaque appareil.

## Fonctionnement (résumé)

- Trois familles de documents dans la table : `state`, `notes`, `log-AAAA-MM`.
- Pas de scrutation périodique : lecture des seules « têtes » (`id`, `updated_at`), téléchargement des seuls documents modifiés, envoi des documents modifiés 30 s après un changement, au passage en arrière-plan et à la fermeture.
- Fusion sans perte (la modification la plus récente gagne ; suppressions propagées par tombstones).
- Hors ligne : les changements restent « en attente » et partent au retour du réseau.
