# Student Planner — livraison

## Démarrer sur ordinateur
1. Décompresser l’archive dans un dossier.
2. Installer Node.js 18 ou plus récent.
3. Ouvrir ce dossier dans VS Code.
4. Dans le terminal : npm start.
5. Ouvrir l’adresse affichée, en général http://127.0.0.1:3000.

L’application peut être installée comme une PWA depuis Chrome ou Edge quand elle est servie par localhost ou une adresse HTTPS. La première visite doit être en ligne pour mettre les fichiers en cache; ensuite, les pages d’étude de base restent disponibles hors ligne.

## Installer sur un téléphone
Il faut héberger cette livraison sur une adresse HTTPS, puis l’ouvrir dans Chrome/Edge (Android) ou Safari (iPhone) et choisir **Ajouter à l’écran d’accueil / Installer l’application**. L’adresse 127.0.0.1 de l’ordinateur ne désigne pas le téléphone.

## Limites de l’assistant IA en ligne
Le mode actuel utilise Ollama sur l’ordinateur qui lance server.js. Sur un hébergeur public, Ollama ne sera pas installé automatiquement : il faudra un serveur compatible et configurer un fournisseur IA côté serveur. Ne publie jamais le fichier .env ni une clé API. La version locale, elle, continue d’utiliser Ollama comme avant.

Les profils, tâches et statistiques sont conservés dans le stockage local du navigateur; ils ne se synchronisent pas automatiquement entre l’ordinateur et le téléphone.
