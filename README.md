# Bureau — plateforme perso de travail

Appli web locale : Python (bibliothèque standard) + SQLite. Tout reste sur ton PC. Historique des versions : `CHANGELOG.md`.

## Lancer
Double-clic sur **`lancer.bat`** : l'interface s'ouvre dans une fenêtre Edge sans barre d'adresse. Rien à installer à part Python, pas de droits admin. Le serveur n'écoute que sur ton PC (`127.0.0.1:8765`).
Astuce : raccourci de `lancer.bat` dans `shell:startup` pour un lancement à l'ouverture de session.

## Modules (Paramètres, onglet « Modules » : on les active ou masque, aucune donnée n'est supprimée)

### Heures
Chrono, pause du midi et pauses courtes, absences (CP, RTT, formation, maladie, déplacement), journée type, rapport hebdomadaire et export CSV. « École » compte exactement l'objectif de la journée.

### Tâches
Kanban (À faire / En cours / En attente / Fait) et calendrier par échéance, priorité, étiquettes, checklist, « en attente de » avec relance, tâches récurrentes, modèles et **modèles de ticket**. Chaque tâche peut être assignée à un collègue ou faite « avec » des collègues ou des services. Raccourcis : `N` nouvelle tâche, `Ctrl+Entrée` enregistrer, `Échap` fermer.

### Projets
Fiche projet : compteurs (lus dans ton fichier Excel), tâches liées, journal de bord. Dans « Modifier » → « Lien avec ton fichier Excel », indique le chemin du fichier et le nom de la feuille. Le fichier n'est jamais modifié et peut rester ouvert : Bureau lit une copie.

### Avancement (migrations siège)
Page du projet relié à ton fichier Excel (`Projets` ▸ projet ▸ Avancement), en lecture seule : tableaux de synthèse, graphiques, tableau CALENDRIER des RDV (filtres par période, type, statut, service, technicien). « Personnaliser » permet de ranger les blocs et d'ajouter tes graphiques. « Vérifier les PC » teste quels postes sont allumés (« Coller une liste » pour une liste à la main, « Copier les éteints »).
**Rapport par service** : total des postes, faites (Windows 11 = OK), prévues aujourd'hui, reportées au jj/mm, à replanifier, échecs, avec bouton « Copier le rapport ».

### Migrations hors siège
Tableau des migrations des personnes hors siège : une ligne par personne, un état par étape (Windows 11, 365, Intune, Exchange…), import par copier-coller depuis Excel, liste de PC.
- **Terminée** = Windows 11 OK + 365 OK ou N/A + Intune OK.
- **Archivage automatique** : une ligne dont l'intervention date d'avant le lundi de la semaine dernière sort de la vue par défaut (menu de vue : « Archivées » ou « Toutes »).
- **Colonne Service**, filtres, **mails de disponibilités** (un brouillon Outlook : « À » vide, ta cheffe en Cc, les personnes en Cci) et **invitation RDV** par ligne. Rien n'est envoyé automatiquement : ce sont des brouillons.
- **RDV de l'agenda** : un RDV Outlook dont l'objet contient un mot-clé (migration, windows 11…) et dont la personne **n'est pas dans ton fichier siège** est proposé comme migration hors siège (nom, mail, ID, PC lus dans le corps du RDV). Fenêtre : semaine dernière + 60 jours. Un bloc « Tester la lecture » aide à comprendre un nom non reconnu.

## Accueil
Rendez-vous Outlook des 7 prochains jours (lecture seule) et interventions du jour / du prochain jour travaillé lues dans le tableau CALENDRIER.

## Paramètres (6 onglets)
Temps de travail · Modules · Équipe et services · Agenda · Migrations (fichier siège, mots-clés, modèles de mail et de RDV, import auto) · Mise à jour et données.

## Données
- **Sauvegardes** : copie de la base chaque jour dans `data\backups` (14 gardées) et à la demande. Restaurer : arrête le serveur, remplace `data\bureau.db` par la sauvegarde.
- **Mises à jour** : Paramètres → « Vérifier les mises à jour » (dépôt GitHub). L'ancienne version est gardée dans `anciennes_versions`.
- **Base ailleurs** : copie `config.example.json` en `config.json` et change `db_path`.
  ```json
  { "port": 8765, "db_path": "H:\\Bureau\\bureau.db", "open_window": true, "backups_keep": 14 }
  ```
- **Arrêter** : Paramètres → Arrêter le serveur (fermer la fenêtre ne coupe pas le serveur).
