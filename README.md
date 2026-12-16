# Bureau — plateforme perso de travail

Version 0.2 : **Heures**, **Tâches** (kanban + calendrier), **Projets** (suivi, lien Excel, journal de bord),
rapport hebdomadaire, sauvegardes automatiques et mise à jour intégrée.

## Lancer
Double-clic sur **`lancer.bat`**. L'interface s'ouvre dans une fenêtre Edge sans barre d'adresse.

Rien à installer : uniquement Python (bibliothèque standard), pas de `pip`, pas de droits admin.
Le serveur n'écoute que sur ton PC (`127.0.0.1:8765`), il n'est pas joignable depuis le réseau.

Astuce : clic droit sur `lancer.bat` > Créer un raccourci, puis mets-le sur le bureau
ou dans `shell:startup` pour un lancement à l'ouverture de session.

## Passer de la 0.1 à la 0.2 (une seule fois, à la main)
1. Paramètres > Arrêter le serveur.
2. Remplace `app.py`, `README.md` et le dossier `static` par ceux de ce zip. Ne touche pas au dossier `data`.
3. Relance `lancer.bat`. Tes heures sont conservées.

À partir de la 0.2, les mises à jour se font depuis l'application : **Paramètres > Mise à jour**,
choisis le zip, puis « Installer ». L'ancienne version est gardée dans `anciennes_versions`.

## Tâches
- Kanban À faire / En cours / En attente / Fait, avec glisser-déposer entre et dans les colonnes
- Vue calendrier par échéance : clic sur un jour pour créer, glisser une tâche pour changer sa date
- Priorité, échéance, projet, étiquettes, checklist, « en attente de » + date de relance
- Recherche et filtres (projet, priorité), ajout rapide en bas de chaque colonne
- Raccourcis : `N` nouvelle tâche, `Ctrl+Entrée` enregistrer, `Échap` fermer

## Projets et lien avec le fichier Excel de suivi
Chaque projet a un suivi des postes (total, sans RDV, RDV prévus, migrés), ses tâches et un journal de bord.

Les compteurs peuvent être lus dans ton classeur `.xlsx` / `.xlsm` : dans « Modifier », renseigne le chemin
du fichier, le nom de la feuille et la cellule de chaque compteur (ex. `B4`), puis clique sur « Synchroniser ».
Le fichier n'est jamais modifié et peut rester ouvert par un collègue : Bureau lit une copie temporaire.
Ce sont les valeurs telles qu'enregistrées par Excel lors de la dernière sauvegarde du classeur.

## Interventions du jour (tableau CALENDRIER du fichier Avancement)
Dans Paramètres > « Interventions du jour », indique le chemin du fichier Avancement et le nom de la feuille qui contient
le tableau CALENDRIER. L'accueil affiche alors les RDV d'aujourd'hui et du prochain jour travaillé (le lundi si on est vendredi).
Bureau repère tout seul l'en-tête (colonnes « DATE » et « Heures ») ; le fichier n'est jamais modifié.
La liste se met à jour à l'ouverture de l'accueil, toutes les 5 minutes, et avec le bouton de relecture.
Elle reflète la dernière sauvegarde du classeur par Excel.

## Sauvegardes
Une copie de la base est faite chaque jour dans `data\backups` (les 14 dernières sont gardées),
et à la demande depuis Paramètres. Pour restaurer : arrête le serveur, remplace `data\bureau.db` par la sauvegarde.

## Placer la base ailleurs
Copie `config.example.json` en `config.json` et modifie `db_path`, par exemple :

```json
{ "port": 8765, "db_path": "H:\\Bureau\\bureau.db", "open_window": true, "backups_keep": 14 }
```

## Arrêter
Paramètres > Arrêter le serveur (fermer la fenêtre ne coupe pas le serveur).

## Page Avancement

Une fois le fichier Avancement relié (Paramètres → chemin + nom de la feuille), la page **Avancement** affiche tout le contenu de la feuille, en lecture seule :

- les tableaux du haut (synthèse par service) avec totaux, pourcentages pondérés par le nombre de postes et graphiques (par colonne, comparatif) ;
- le tableau CALENDRIER : RDV par jour, par statut, type, service, technicien, et la liste complète, avec filtres (période, type, statut, service, technicien, recherche).

Le bouton « Personnaliser » active un mode où chaque bloc a une barre (monter, descendre, masquer) et où l'on peut ajouter ses propres graphiques sur les RDV (par type, statut, service, technicien, personne, poste, jour de la semaine ; en barres ou en anneau). Le rendu reste visible pendant les changements et le choix est gardé sur le PC. Le bouton « Relire le fichier » recharge les données ; le fichier n'est jamais modifié.

## Tâches assignées aux collègues

Chaque tâche a un champ **Assignée à** (vide = c'est pour toi). La liste des collègues se gère dans Paramètres → Équipe, et un nouveau nom tapé dans une tâche y est ajouté tout seul. Les cartes affichent les initiales de la personne, un filtre « Toute l'équipe / Moi / une personne » est dans la barre des tâches, et le rapport de semaine indique l'assigné. C'est un simple repère sur ton tableau : rien n'est envoyé aux collègues.

Une tâche peut aussi se faire **avec** un ou plusieurs collègues, sans la leur assigner : coche les noms dans le bloc « Avec » (ou tape un nouveau nom puis Entrée). Une **heure** facultative peut accompagner l'échéance ; elle s'affiche sur la carte et dans le calendrier, et sert à trier les tâches d'un même jour.

## Nouveautés de la version 0.8.0

- **Heures** : pause du midi choisie par heures de début et de fin (12 h 30 – 14 h), boutons rapides, pauses courtes automatiques (réglage), résumé en direct « Pause totale / Temps compté », « Journée type » en une seule entrée.
- **École** : compte toujours exactement l'objectif de la journée, sans heures supplémentaires.
- **Absences** : CP, RTT, Formation, Maladie, Déplacement, et bouton « Marquer la journée comme… » (journée entière, matin ou après-midi).
- **Modules au choix** (Heures, Tâches, Projets, Avancement) dans Paramètres, avec un assistant au premier lancement. Masquer un module ne supprime aucune donnée.
- **Menu en arborescence** : Projets ▸ chaque projet ▸ Avancement. L'Avancement se configure par projet (fichier Excel + feuille du calendrier dans « Modifier »).
- **Tâches récurrentes** (jours ouvrés, semaine, 2 semaines, mois) et **modèles de tâches**.

## Version 0.8.1 : état des PC

Sur la page Avancement et sur l'accueil, le bouton « Vérifier les PC » teste en parallèle les postes de la colonne « Nom de PC » (ping, puis test de connexion TCP si le ping est bloqué par le pare-feu). Pastille verte/rouge, compteur « en ligne / éteints » et filtre « Éteints ». Seuls les postes présents dans le fichier sont testés, et le fichier n'est jamais modifié.

## Version 0.9.0

- **Recherche globale** (Ctrl + K ou `/`) : tâches, projets, journaux, notes, et RDV du fichier Avancement (poste, personne, service).
- **Notes rapides** (menu « Notes ») : ajout en une ligne, case « fait », bouton « Tâche » pour transformer une note en tâche.
- **Liste de PC collée** : colle des noms de PC (bouton « Coller une liste » ou « Liste… ») pour voir lesquels sont allumés, puis « Copier les éteints ».
- Bouton « Copier les éteints » sur la page Avancement.

## Version 0.9.1

- **Fiche projet** : la mise en page est corrigée (les cartes prennent toute la largeur de leur colonne). Glisse la barre entre les deux colonnes pour changer leur largeur (double-clic : retour au réglage par défaut), et tire le coin en bas à droite d'une carte pour changer sa hauteur.

## Version 0.9.2

- Correction : l'ajout d'une entrée dans le « Journal de bord » d'un projet affichait une erreur interne depuis la 0.9.0.

## Version 0.9.3

- **Journal de bord** : bouton crayon sur chaque entrée pour modifier le texte et la date.

## Version 0.10.0 : services de la DSI

- **Paramètres → Services de la DSI** : crée tes services (nom + couleur) et place-y les personnes de ton équipe.
- **Tâches et projets** : champ « Services concernés » pour dire qu'une tâche ou un projet est « avec » tel ou tel service. Les services apparaissent en pastilles de couleur sur les cartes et la fiche projet.
- **Filtre par service** sur la page Tâches : montre les tâches taguées avec ce service ainsi que celles de ses membres.

## Version 0.11.0 : agenda et Obsidian

- **Agenda sur l'accueil** (Paramètres → Agenda et Obsidian) : tes rendez-vous des 7 prochains jours, en lecture seule. Deux sources :
  - **Outlook classique** installé sur le PC (lu via PowerShell, rien n'est stocké, rien n'est modifié). Ne fonctionne pas avec le « nouvel Outlook ». Les rendez-vous marqués « Privé » s'affichent comme « Privé ».
  - **Fichier .ics** exporté depuis ton calendrier (les rendez-vous récurrents ne sont pas développés).
- **Export vers Obsidian** : bouton « Exporter vers Obsidian » (page Notes et Paramètres). Crée un dossier `Bureau` dans ton coffre avec `Notes rapides.md`, un fichier par projet (journal + tâches) et une note par jour dans `Quotidien/` (heures, tâches terminées, journal, notes), reliés par des liens `[[...]]`. Les fichiers de ce dossier sont réécrits à chaque export : écris tes propres notes ailleurs dans ton coffre.

## Version 0.12.0 : modèles de tickets avec champs

- **Détails du ticket** dans une tâche : champs libres nom / valeur (CPU, RAM, nombre de disques, stockage, IP, VLAN…), ajoutables et supprimables, avec un bouton « Copier les détails » pour les coller dans un ticket.
- **Modèles** : « Enregistrer comme modèle » garde aussi les champs (et leurs valeurs par défaut). Un modèle prêt à l'emploi « Création de VM (exemple) » est fourni, avec checklist et champs.
- Un petit indicateur sur la carte de la tâche montre le nombre de champs renseignés (détail au survol).

## Version 0.13.0 : migrations hors siège

- Nouveau module **Migrations hors siège** (activable dans Paramètres → Modules) : un tableau par personne avec prénom, nom, mail, ID, PC, modèle de PC, technicien, date et heure d'intervention, et les états (A FAIRE, EN COURS, OK, NON, N/A, PREVU) de Contact, Relance, Compatible, Supp. Trend Micro, Sauvegarde, Sauvegarde (manuel), Windows 11, 365, Teams, Intune, Exchange, ainsi que OU Win 11, Licence et Attributs M365.
- Les états se changent directement dans le tableau (menus colorés). Compteur d'avancement par ligne, récapitulatif (terminées, interventions de la semaine, à contacter / relancer), filtres et recherche.
- **Importer depuis Excel** : copier-coller des lignes (avec ou sans en-têtes).
- **Vérifier les PC** : pastille verte/rouge selon que le poste répond.
- Ces lignes sont retrouvées par la recherche globale (Ctrl + K). Les données restent dans la base locale (dossier `data/`, jamais envoyé sur GitHub).

## Version 0.14.0 : mails de disponibilité et rendez-vous

- **Colonne Service** dans les migrations : liste qui se complète avec les services déjà saisis, filtre « Tous les services », reconnue à l'import Excel (colonne « Service », en dernière position si tu colles sans en-têtes).
- **Demander les disponibilités** (bouton en haut de la page) : tu choisis le service et la semaine parmi les 4 prochaines, tu coches les personnes (celles sans mail sont grisées, celles déjà contactées sont décochées). Un seul mail est préparé : **« À » vide, ta cheffe en Cc, les personnes en Cci**. Objet et texte sont modifiables avant création, la pièce jointe réglée dans Paramètres est ajoutée. Option : passer « Contact » à EN COURS pour les personnes cochées.
- **Créer le rendez-vous** : bouton « RDV » sur chaque ligne (et dans la fiche). Utilise la date et l'heure de la ligne, l'adresse mail de la personne et ton modèle d'invitation. Option : passer « Contact » à PREVU.
- **Paramètres → Mails et rendez-vous** : ton nom, l'adresse de ta cheffe, la pièce jointe, les modèles (objet et texte) et la durée et le lieu des rendez-vous. Variables : `{{prenom}} {{nom}} {{mail}} {{id}} {{pc}} {{modele_pc}} {{date}} {{heure}} {{technicien}} {{service}} {{semaine}} {{moi}}`.
- **Rien n'est envoyé automatiquement** : le brouillon ou l'invitation s'ouvre dans Outlook classique, tu relis et tu cliques sur Envoyer. Si Outlook classique n'est pas disponible, un fichier `.eml` (mail) ou `.ics` (rendez-vous) est créé dans `data/mails/` et ouvert avec l'application par défaut (la copie cachée et la pièce jointe sont alors gérées par cette application, en dernier recours).

## Version 0.15.0 : rendez-vous de migration détectés dans l'agenda

- **Paramètres → Rendez-vous de migration (agenda)** : tu indiques *qui te demande des migrations* (noms ou adresses mail, un par ligne) et les mots-clés de l'objet (par défaut : migration, windows 11, w11, win 11, win11). Il faut que l'agenda soit activé (Outlook classique ou fichier .ics) ; renseigne aussi « Ton nom » pour que tu ne sois pas pris pour la personne concernée.
- Un rendez-vous de ton agenda (7 derniers jours et 60 prochains) est retenu si son objet contient un mot-clé **et** si son organisateur est dans ta liste. Il devient une ligne de **Migrations hors siège** : date et heure reprises, Contact à PREVU, technicien = ton nom, note « Demandé par … ». Le nom de la personne est pris parmi les participants (s'il y en a un seul autre que toi et l'organisateur), sinon deviné dans l'objet (« W11 Durand »), sinon à compléter. Un repère « agenda » marque ces lignes.
- **Bandeau** « N nouveaux rendez-vous détectés » sur la page Migrations, puis fenêtre pour cocher ce qu'on importe. « Ne plus proposer les non cochés » écarte définitivement ceux qui ne sont pas des migrations. Option **import automatique** dans les Paramètres.
- Bouton **RDV de l'agenda** : montre ce qui serait importé, et aussi les rendez-vous qui contiennent un mot-clé mais viennent d'un autre organisateur (utile pour compléter ta liste).
- Un rendez-vous n'est jamais importé deux fois, et une ligne supprimée ne revient pas. Rien n'est écrit dans Outlook (lecture seule).

## Version 0.15.1

- Correction : l'erreur « 'str' object has no attribute 'get' » dans « RDV de l'agenda » avec Outlook classique (PowerShell tronquait la liste des participants). La lecture est aussi devenue tolérante : si une liste de participants est illisible, le rendez-vous est quand même détecté, le nom étant alors deviné dans l'objet.

## Version 0.15.2 : paramètres en onglets

- La page **Paramètres** est rangée en 6 onglets : **Temps de travail** (objectifs, jours travaillés, journée type), **Modules**, **Équipe et services** (collègues, services de la DSI, modèles de tâches), **Agenda et notes** (agenda, export Obsidian), **Migrations** (ton nom, mail de disponibilités, rendez-vous, détection dans l'agenda) et **Mise à jour et données**.
- Un seul bouton « Enregistrer » (toujours visible en bas) enregistre les réglages de tous les onglets ensemble. L'onglet Migrations n'apparaît que si le module est activé.
- Aucun réglage n'a changé : seul l'emplacement des champs est différent.

## Version 0.15.3 : lecture du corps des rendez-vous

- Pour les migrations détectées dans l'agenda, l'appli lit maintenant le **corps du rendez-vous** : les lignes « Libellé : valeur » (la valeur peut aussi être sur la ligne suivante). « Nom/Prénom : DURAND Marie » donne le nom et le prénom (le nom en premier ; les mots en MAJUSCULES sont pris pour le nom). Sont reconnus : Nom/Prénom, Nom, Prénom, Mail, ID, PC (ou Poste), Modèle, Service.
- Priorité pour la personne : le corps du rendez-vous, puis l'unique participant, puis l'objet. Les autres lignes du corps (téléphone, site…) sont gardées dans la note de la ligne.
- La fenêtre « RDV de l'agenda » affiche ce qui a été trouvé (personne, mail, PC, modèle, service) avant l'import.

## Version 0.15.4 : détection plus fiable

- Les rendez-vous que **tu as organisés toi-même** ne sont jamais proposés (Outlook indique si tu es l'organisateur, et « Ton nom » est aussi comparé), même si ton nom ressemble à une entrée de ta liste. Ils apparaissent seulement dans la liste « non retenus », marqués « organisé par toi ».
- Les noms de ta liste sont comparés **mot par mot, sans tenir compte de l'ordre** : « Paul Martin » correspond à « MARTIN Paul » et à « Martin, Paul », mais plus à « Paul Martinez » (avant, une simple ressemblance suffisait). Une adresse mail doit correspondre exactement.
- La liste « non retenus » de la fenêtre « RDV de l'agenda » montre le nom de l'organisateur **tel que lu dans Outlook**, pour le recopier dans ta liste.

## Version 0.15.5 : fenêtre « RDV de l'agenda » plus claire

- Tes propres rendez-vous ne sont plus listés un par un : une simple ligne indique combien sont ignorés.
- Les rendez-vous des organisateurs absents de ta liste sont **regroupés par organisateur** (nom tel que lu dans Outlook, nombre de rendez-vous, exemples d'objets) avec un bouton **« Ajouter à ma liste »** : un clic, et la fenêtre se met à jour avec les rendez-vous de cette personne.
- Le nom de la personne est mieux deviné dans l'objet quand il suit ou précède un tiret (« Migration Office 365 ONLY - DUPONT Jean », « DESSET Stéphanie - Migration Windows 11 »).

## Version 0.15.6 : rendez-vous déjà traités

- La fenêtre « RDV de l'agenda » détaille maintenant les **rendez-vous déjà traités** (importés ou écartés auparavant), qui ne reviennent plus dans la liste des nouveaux : pour chacun, l'état (ligne importée, ignoré, ou importé puis ligne supprimée) et ce que dit le rendez-vous aujourd'hui.
- **Corriger la ligne** (ou **Corriger toutes les lignes**) : remplace le nom, le mail, l'ID, le PC, le modèle et le service d'une ligne déjà importée par ce que le rendez-vous indique maintenant. Utile pour les lignes importées avant que le corps du rendez-vous soit lu (mauvais nom/prénom).
- **Remettre dans la liste** : un rendez-vous ignoré, ou dont la ligne a été supprimée, redevient proposé à l'import.
- La fenêtre de lecture passe à 30 jours en arrière (au lieu de 7) pour retrouver les rendez-vous plus anciens.

## Version 0.15.7 : archivage automatique des migrations passées

- La page **Migrations hors siège** n'affiche plus par défaut que ce qui est à suivre : les lignes sans date, celles à venir, celles de la semaine dernière (à partir du lundi), et toute ligne plus ancienne **qui n'est pas terminée** (elle reste visible pour ne pas être oubliée).
- Une ligne dont l'intervention date d'avant la semaine dernière **et dont « Windows 11 » est sur OK** est archivée : elle disparaît de la vue par défaut mais reste dans la base. Le menu de vue propose « Archivées (passées et terminées) » et « Toutes les lignes ».
- Les compteurs en haut de page ne comptent que les lignes à suivre ; le sous-titre indique combien sont archivées.
- La fenêtre « RDV de l'agenda » lit la semaine dernière (à partir du lundi) et les 60 prochains jours.

## Version 0.15.8 : archivage par la date seule

- Toute ligne dont l'intervention date d'**avant la semaine dernière** (lundi) est archivée, **même si Windows 11 n'est pas sur OK**. Vue par défaut = semaine dernière + à venir + lignes sans date.
- Les lignes archivées restent dans la base : menu de vue « Archivées (avant la semaine dernière) » ou « Toutes les lignes ».

## Version 0.15.9 : définition de « terminé »

- Une migration est **terminée** quand **Windows 11 = OK**, **365 = OK ou N/A** et **Intune = OK**. Teams et Exchange ne comptent plus pour l'instant.
- Cela sert au compteur « Terminées » et à la vue « Pas terminées ». La colonne de progression (x/9) reste inchangée.

## Version 0.16.0 : tes propres rendez-vous, siège ou hors siège

- Tes rendez-vous siège et hors siège ont le même objet et le même texte. La différence : les personnes du siège sont dans ton classeur **siegev2**.
- Nouveau réglage (Paramètres, onglet Migrations) : **chemin du classeur siège** (+ feuille, vide = toutes). Le fichier est seulement lu sur une copie, jamais modifié.
- Un rendez-vous que **tu** as organisé est ignoré si la personne (nom + prénom, mail ou ID) figure dans ce classeur ; sinon il est proposé comme migration **hors siège**. Sans classeur indiqué, tes propres rendez-vous restent ignorés comme avant.
- Pas de doublon : un rendez-vous dont la personne a déjà une ligne dans le tableau le même jour (saisie à la main ou créée par le bouton « RDV ») n'est pas reproposé.
- Si le classeur est introuvable ou verrouillé, la fenêtre l'indique et tes propres rendez-vous sont ignorés le temps de réparer.

## Version 0.16.1 : tester la lecture du classeur siège

- Dans la fenêtre « RDV de l'agenda » (quand un classeur siège est indiqué), le bloc **« Tester la lecture du classeur siège »** cherche un nom et montre les lignes trouvées (feuille, numéro de ligne, cellules) ainsi que le nombre de feuilles et de lignes lues. Cela permet de voir comment un nom est écrit dans le fichier quand un RDV du siège remonte quand même.
- Une feuille illisible (feuille graphique…) est sautée au lieu de bloquer toute la lecture.

## Version 0.17.0 : une seule règle pour les migrations hors siège

- Un rendez-vous de l'agenda dont l'objet contient un mot-clé **et dont la personne ne figure pas dans le classeur siège (siegev2)** est proposé comme migration hors siège. Peu importe qui l'a créé.
- La liste « Qui te demande des migrations » disparaît, ainsi que « Ajouter à ma liste » et les compteurs « organisé par toi ». Le classeur siège devient **obligatoire** pour la détection : s'il est introuvable ou verrouillé, la fenêtre affiche l'erreur au lieu de deviner.
- Paramètres, onglet Migrations : classeur siège, feuille, mots-clés, import automatique.
- La fenêtre « RDV de l'agenda » montre les nouveaux rendez-vous, le nombre de rendez-vous du siège ignorés, ceux déjà dans le tableau, les « déjà traités » et le test de lecture du classeur.

## Version 0.18.0 : rapport siège par service

- Nouveau bouton **« Rapport siège par service »** sur la page Migrations hors siège. Il lit le **classeur siège** déjà indiqué dans Paramètres (lecture seule, sur une copie) : dans chaque feuille, il repère les lignes d'en-têtes contenant « Windows 11 » et « Date d'intervention », puis lit les lignes en dessous. Le service est la colonne « Service » si elle existe, sinon le nom de la feuille.
- Règle : **Windows 11 = OK** → faite ; **NON** → échec ; **N/A** → hors total ; sinon on regarde la date : aujourd'hui → prévue aujourd'hui, date plus tard → **reportée au jj/mm**, date dépassée → à replanifier, pas de date → sans date.
- Le rapport affiche le total des postes, les tuiles par catégorie, une barre d'avancement, la liste des postes de chaque catégorie, et un bouton **Copier le rapport** (texte prêt à envoyer).

## Version 0.18.1 : le rapport par service est pour les migrations siège

- Le bouton **« Rapport par service »** quitte la page Migrations hors siège : il est maintenant sur la page **Avancement** du projet (migrations siège). Il lit le fichier Excel relié à ce projet (toutes ses feuilles), avec les mêmes règles qu'en 0.18.0 : Windows 11 = OK → faite, sinon on regarde la date (aujourd'hui / reportée au jj/mm / à replanifier), NON → échec.
- Il ne dépend plus du réglage « classeur siège » de la détection d'agenda.

## Version 0.18.2 : le rapport essaie les deux chemins

- Le rapport par service lit d'abord le fichier relié à la fiche du projet ; s'il est introuvable, il essaie le classeur siège des Paramètres. Si aucun n'existe, l'erreur liste les chemins essayés, et la fenêtre indique le chemin réellement lu.
