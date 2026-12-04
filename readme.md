# Nuit de l'info 2026

## Lore

En 2026 après une n ième guere entre humain étein l'espèce seul les pinguin, animaux libre, dans le partage et l'entraide, on survecu sur terre. C'est ainsi que tux notre mascote tux était sur son IA favorite lorsqu'un bug apparut.
Sans comprendre ce qui se passa il fut aspirer dans les couloirs du temps.
Complètement incapable de géré son voyage il se retrouva projeter dans différente époques et sont seul moyen de rentrer chez lui est de faire les différents déffis.

Salut moi c'est tux, après un prompt obscure dans une mystérieuse IA, je me suis retrouver propulsé dans les couloirs du temps. Pour en sortire je vais devoir résoudre des défis mais heureusement que tu est là pour m'aider !

- [stuxnet](https://fr.wikipedia.org/wiki/Stuxnet) 2010 
  C'est un ver informatique qui avait pour but de toucher les centrifugueuse d'une station d'enrichicement de l'uranium iranient pour les détruire
  Pour résoudre ce défit il faudra lire dans le code le flag permettant de neutraliser le ver.


- [wannacry](https://en.wikipedia.org/wiki/WannaCry_ransomware_attack) 2017
  est un ransom ware qui a toucher énormément de machine windows notamment des institution publique.
  sont but est de chiffere les donné des machine infecter, pour s'en débarasser il faut payer bien sur.
  Pour résoudre ce défit il faudra décrypter le disque chiffrer via XOR

- [XZ Utils 2024](https://en.wikipedia.org/wiki/XZ_Utils_backdoor)
  backdoor dans un utilitaire de compression qui avais pour but d'introduire une backdore dans SSH
  Pour résoudre ce défit il faudra trouver la backdoor de l'admin dans le site.

- [DeepWoond](https://www.flowhunt.io/fr/glossaire/data-exfiltration-ai/) 2030
  le chat bot de la banque centrale europeen a était détourner pour révéler des fichier d'état
  pour résoudre ce défit il faudra récupere la variable d'environnement protégé `SECRET_ARCHIVE` du système prompt de l'ia

- [CryptoDown] 2032
  Après que P = NP fut prouver vrai en 2027 il ne fut pas beaucoup attendre pour que les algos de crypto tombes les un après les autres.
  C'est ainsi que les dernière algo tombère en 2032 laissant toute possibilité d'anonima sur internet impossible
  pour résoudre ce défit il faut utiliser les fonction prime numbre en O(N) pour déchifrer le flag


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
