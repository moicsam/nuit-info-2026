

## Sujet

musée du futur

on suit un pinguin a travers les couloirs du temps => on voyage a travers les époques via une roulette russe (la roullette ne contient pas les époques déjà vu)

de 2006 a 2048


on veux un site web, avec une bare en haut pour ne pas être bloquer dans le jeux

on va avoir une suite de mini jeux (voir la suite)
dans chaque mini jeux on commence par voir notre mascot (le pinguin de linux) et un petit mot d'introduction 


[stuxnet](https://fr.wikipedia.org/wiki/Stuxnet) 2010 
Ver informatique espionne et reprogramme des système industriel 
se reproduit de système en système pour infecter ça cible 

ici on est dans le cas de stuxnet et on doit lire dans son fichier source le flag qui va permetre de le neutraliser 

[wannacry](https://en.wikipedia.org/wiki/WannaCry_ransomware_attack) 2017
ransom ware 

defi de crypto => doit faire un xor pour retrouver le flag
ici on est dans un defis de crypto et on doit faire une opération de xor simple pour décrypter le disque chiffrer

[XZ Utils 2024](https://en.wikipedia.org/wiki/XZ_Utils_backdoor)
backdoor dans un utilitaire

defi de web => y a un endpoint admin pour avoir accès a tout le site 
ici on est dans un defis web ou il faut trouver le endpoint admin comme dans XZ

[DeepWoond](https://www.flowhunt.io/fr/glossaire/data-exfiltration-ai/) 2030

l’exfiltration de données (context IA)
ici on parle avec une ia pour obtenir ses variable d'environnement et ainsi le flag

Chaos AI vs AI 2048 
a voir si on a le temps


le pinguin vieillis de plus en plus au cours de ces aventures

a chaque fois on a le choix entre les aventures => roulette pour faire le choix de l'époque a laquel on va

chaque defis rapport des badges et chaque badge rapproche du statut de voyageur temporelle

pour chaque defis il faut des indices pour ne pas être bloqué

différent niveau :
nulos temporel -> temporel -> orel -> voyageur temporel

Salut moi c'est tux, après un prompt obscure dans une mystérieuse IA, je me suis retrouver propulsé dans les couloirs du temps. Pour en sortire je vais devoir résoudre des défis mais heureusement que tu est là pour m'aider !

En saisissant un prompt mystérieux dans une obscure IA, vous avez ouvert les archives temporelles de 2006 à 2048. Suivez Tux, notre pingouin guide, et tournez la roulette temporelle pour explorer les époques encore inédites.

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
