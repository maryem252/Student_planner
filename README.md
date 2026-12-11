# Student Planner

Application locale de planification des études : tâches, calendriers mensuel et hebdomadaire, Pomodoro, citations quotidiennes, thème clair/sombre, français/anglais/arabe (RTL), modes d’étude personnalisés et assistant IA local avec Ollama, sans clé API.

## Lancer l’application

1. Installe Node.js 18 ou plus récent.
2. Installe Ollama depuis [ollama.com/download/windows](https://ollama.com/download/windows) et ouvre l’application Ollama.
3. Dans PowerShell, télécharge le modèle local : `ollama pull qwen2.5:3b` (environ 1,9 Go).
4. Dans le dossier du projet, lance `npm start` dans le terminal de VS Code.
5. Ouvre `http://127.0.0.1:3000` dans le navigateur et inscris-toi.

L’assistant utilise par défaut le modèle Ollama sur cet ordinateur; aucune clé OpenAI ni compte API n’est nécessaire. La première réponse peut être lente le temps que le modèle démarre.

## Fonctions

- Profils locaux séparés avec inscription/connexion de démonstration.
- Tâches avec matière, date, heure, durée, priorité, catégorie, notes et rappel.
- Calendrier par mois et semaine. Sélectionne un jour puis utilise **Nouvelle tâche** ou **Ajouter pour ce jour** pour créer une tâche à cette date.
- Pomodoro réglable en heures et minutes pour la concentration et les pauses, avec son de fin.
- Assistant IA conversationnel local en français, anglais ou arabe via Ollama. Il peut aider à planifier, expliquer des notions et découper un projet. Les demandes et résumés de tâches restent sur l’ordinateur.
- Modes d’étude sélectionnables et sauvegardés par profil : douceur, concentration, révision active, énergie, lecture calme et pause.
- Thème clair/sombre, citation quotidienne, statistiques, progression, export JSON.

## Données et sécurité

Les profils, tâches et préférences sont stockés localement dans le navigateur, sans synchronisation. L’inscription ne remplace pas une authentification serveur. L’assistant appelle Ollama sur `127.0.0.1`; les messages et résumés de tâches ne sont pas envoyés à OpenAI. Les rappels s’affichent quand l’application est ouverte; les notifications système nécessitent l’autorisation du navigateur.

## Fichiers

- `index.html`, `style.css`, `script.js` : interface et fonctionnalités navigateur.
- `server.js` : serveur local, fichiers statiques et relais API sécurisé pour l’assistant.
- `.env.example` : modèle de configuration sans secret.
- `package.json` : commande de démarrage, sans dépendance externe.


- Espace English : cinq mots quotidiens avec définitions, exemples, traductions et favoris ; exercice de traduction ; trois mini-leçons audio anglaises intégrées avec voix du navigateur, vitesse réglable, transcription et questions de compréhension ; tableau des verbes irréguliers ; quiz de grammaire, vocabulaire et compréhension noté sur 15 avec chrono, corrections et suivi des scores ; sujet d’écriture avec brouillon et grille d’auto-évaluation.
- Check-in d’humeur quotidien (happy, excited, focused, calm, tired, stressed), enregistré par profil.

## Installation mobile PWA

Sur localhost ou après déploiement HTTPS, ouvre l’application dans un navigateur compatible et choisis **Installer l’application** ou **Ajouter à l’écran d’accueil**. La première visite doit être en ligne pour mettre l’interface en cache. Les données restent propres à chaque navigateur et ne sont pas synchronisées. Consulte RELEASE.md pour la livraison et les limites de l’assistant IA hébergé.

## Publication GitHub Pages

Le workflow .github/workflows/pages.yml publie l’interface statique sur GitHub Pages. Dans le dépôt, active **Settings → Pages → Build and deployment → GitHub Actions**. Après le premier déploiement réussi, le site du dépôt Student_Planner sera à l’adresse https://maryemboukyoud.github.io/Student_Planner/. Les tâches, révisions, statistiques et leçons audio fonctionnent côté navigateur. GitHub Pages n’exécute pas le serveur Node/Ollama : l’Assistant IA complet nécessite de lancer la version locale, ou d’héberger séparément un backend sécurisé.
