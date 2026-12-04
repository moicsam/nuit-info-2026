# Nuit de l'info 2026 — Musée du Futur (2006–2048)

## Lore

### Acte I — 2026 : Le Silence des Humains

En 2026, après une énième guerre fratricide, l'humanité finit par s'éteindre dans le vacarme de ses propres machines.  
Sur une Terre soudain silencieuse, seuls les **pingouins** — créatures libres, façonnées par la culture du partage et de l'entraide — ont survécu. Réunis autour des derniers terminaux encore alimentés, ils veillent sur la mémoire numérique du monde.

### Acte II — Le Prompt Interdit

Une nuit, **Tux**, la mascotte curieuse de la colonie, interroge une mystérieuse IA oubliée.  
Un prompt obscur. Une faille critique dans le noyau temporel. L'écran se déchire.

Incapable de maîtriser ce saut brutal, Tux est aspiré dans les **couloirs du temps** et projeté d'une époque à l'autre. Son unique moyen de rentrer en 2026 : refermer chaque brèche de cybersécurité en résolvant les défis laissés derrière par les humains.

> *« Salut, moi c'est Tux. Après un prompt obscur dans une mystérieuse IA, je me suis retrouvé propulsé dans les couloirs du temps. Pour en sortir, je vais devoir résoudre cinq défis… Heureusement que tu es là pour m'aider ! »*

### Acte III — Les 5 Failles Temporelles (2010 → 2032)

Chaque tour de la roulette temporelle ouvre une archive critique qu'il faut neutraliser pour stabiliser la ligne du temps :

- **[Stuxnet](https://fr.wikipedia.org/wiki/Stuxnet) — 2010** *(Le ver industriel)*  
  Un ver informatique d'une précision chirurgicale s'infiltre par clé USB et réseau local pour dérégler les centrifugeuses d'une station d'enrichissement d'uranium iranienne tout en affichant des données normales aux opérateurs.  
  **Mission :** explorer les sources C de l'archive et extraire le flag de neutralisation (`kill-switch`) qui ramène les turbines à leur fréquence sûre.

- **[WannaCry](https://en.wikipedia.org/wiki/WannaCry_ransomware_attack) — 2017** *(La vague de rançongiciel)*  
  Un ransomware foudroyant paralyse des centaines de milliers de machines Windows à travers le monde, frappant de plein fouet les hôpitaux et les institutions publiques. Ses victimes n'ont qu'un choix imposé : payer pour espérer revoir leurs données.  
  **Mission :** casser le chiffrement et décrypter le secteur disque verrouillé via une opération XOR.

- **[XZ Utils](https://en.wikipedia.org/wiki/XZ_Utils_backdoor) — 2024** *(L'infiltration silencieuse)*  
  Une porte dérobée patiemment dissimulée au cœur d'un utilitaire de compression open-source tente de compromettre l'authentification SSH de millions de serveurs Linux.  
  **Mission :** mener l'enquête et débusquer la backdoor administrateur cachée dans le site.

- **[DeepWoond](https://www.flowhunt.io/fr/glossaire/data-exfiltration-ai/) — 2030** *(La fuite d'État)*  
  L'assistant conversationnel de la Banque Centrale Européenne a été détourné et menace d'exfiltrer des dossiers classifiés d'État.  
  **Mission :** déjouer ses garde-fous par ingénierie de prompt pour récupérer la variable d'environnement protégée `SECRET_ARCHIVE` dissimulée dans la consigne système de l'IA.

- **CryptoDown — 2032** *(L'effondrement mathématique)*  
  Après la démonstration fracassante de `P = NP` en 2027, il n'a fallu que quelques années pour que tous les algorithmes de chiffrement s'effondrent un à un. En 2032, les derniers remparts cryptographiques cèdent et l'anonymat sur Internet disparaît.  
  **Mission :** exploiter une fonction de primalité en complexité `O(N)` pour déchiffrer le flag final et verrouiller la dernière faille.

### Acte IV — L'Énergie Café (Litha Espresso Chartres)

Voyager à travers les époques épuise Tux : sa **barre de tasses façon Zelda** baisse au fil du temps et à chaque mauvaise tentative, jusqu'à le rendre somnolent. Heureusement, une machine **Litha Espresso** veille dans le terminal : préparer et servir un espresso, un café long ou un cappuccino recharge son énergie, le réveille d'un coup de caféine… et débloque un indice précieux pour percer le défi en cours.

---

## Démo en ligne

https://nuitinfo.nizarsaidi.fr

## Défis partenaires

- [Litha Coffee Loading](defis/litha-coffee-loading/README.md) : machine à café Litha Espresso en modale de chargement, dans le jeu et en composant autonome ([`packages/litha-espresso-loading`](packages/litha-espresso-loading/README.md)).

## Lancer le jeu (frontend React)

```sh
cd frontend
npm install
npm run dev
```

Ouvrir http://localhost:5173. Les détails sont dans [`frontend/README.md`](frontend/README.md). L'ancienne version v0 (`index.html`, `app.js`, `server.py`) reste à la racine.

## Lancer le site et l'IA DeepWoond

Le mini-jeu DeepWoond utilise Ollama sur la machine qui héberge le site. Le navigateur contacte uniquement le petit serveur Python du projet ; il ne télécharge pas le modèle et ne reçoit jamais la consigne système ni le flag attendu.

1. Installer Ollama : https://ollama.com/download
2. Télécharger le modèle léger (environ 398 Mo) :

   ```sh
   ollama pull qwen2.5:0.5b
   ```

3. Démarrer le site et son API :

   ```sh
   python3 server.py
   ```

4. Ouvrir http://localhost:8000

Le serveur utilise `qwen2.5:0.5b` par défaut. Pour changer de modèle ou de flag, définir `DEEPWOOND_MODEL` ou `DEEPWOOND_FLAG` dans l'environnement avant de lancer `server.py`. Pour rendre le site accessible sur le réseau local, lancer avec `MUSEE_HOST=0.0.0.0` et ouvrir l'adresse IP de la machine hôte sur le port 8000.
