# Frontend — Musée du Futur (React)

Interface du jeu : intro cinématique, roulette temporelle, cinq époques jouables, machine à café Litha Espresso, Tux et diaporama final. Le scénario est décrit dans le [readme racine](../readme.md).

## Lancer

Prérequis : Node.js 18 ou plus récent.

```sh
npm install
npm run dev       # http://localhost:5173
npm run build     # vérification TypeScript puis build Vite dans dist/
npm run preview   # sert le build
```

Le serveur de développement redirige `/api` vers `http://127.0.0.1:8000`. Pour jouer DeepWoond avec l'IA locale, lancer `python3 server.py` à la racine (voir le [readme racine](../readme.md)). Sans lui, DeepWoond bascule sur une simulation locale.

## Structure

| Dossier | Contenu |
| --- | --- |
| `src/screens/` | Intro, outro, roulette et un écran par époque (Stuxnet, WannaCry, XZ Utils, DeepWoond, CryptoDown) |
| `src/components/` | Machine à café, modale espresso, barre de tasses, Tux pixel art, indices |
| `src/data/eras.ts` | Les cinq époques, leurs flags et leurs indices |
| `src/data/rsaCrypto.ts` | Arithmétique `BigInt` du défi CryptoDown (RSA) |
| `src/state/GameContext.tsx` | État du jeu, progression sauvegardée dans `localStorage` |

## Choix de conception

- Pixel art net, sans coins arrondis ni ombres portées.
- Police Plus Jakarta Sans pour l'interface, IBM Plex Mono réservée au code et aux terminaux.
- Dialogues : une touche fait avancer le texte une fois la phrase terminée.
- Respect de `prefers-reduced-motion`.

Le défi partenaire Litha Espresso est détaillé dans [`defis/litha-coffee-loading`](../defis/litha-coffee-loading/README.md).
</parameter>
</invoke>
