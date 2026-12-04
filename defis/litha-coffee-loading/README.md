# Défi Litha Espresso Chartres — « Litha Coffee Loading »

> Faites couler le café, pas les performances !

Réponse de l'équipe au défi partenaire **Litha Espresso Chartres** de la Nuit de l'Info 2026 : un indicateur de chargement en fenêtre modale, sous la forme d'une machine à café Litha Espresso.

## Ce qu'on a livré

Le défi est traité de deux façons.

1. **Dans le jeu.** La machine à café reste visible à gauche de l'écran. Elle vibre, laisse échapper de la vapeur et affiche des bulles de texte drôles (`Capsulating...`, `Cafettating...`, `Crema-compiling...`). Un clic ouvre la modale de préparation, décrite plus bas. Le code est dans [`frontend/src/components/EspressoModal.tsx`](../../frontend/src/components/EspressoModal.tsx) et [`espressoRenderer.ts`](../../frontend/src/components/espressoRenderer.ts).
2. **Comme composant réutilisable.** Le paquet [`litha-espresso-loading`](../../packages/litha-espresso-loading/README.md) reprend la même idée sans dépendance : Vanilla JS, Web Component, adaptateurs React et Vue. Le jeu a son propre rendu et n'importe pas ce paquet.

## La modale de chargement

- Machine pixel art animée aux couleurs de la marque (`#0B663A`, `#168A52`, crème `#FBF7EE`).
- Trois boissons au choix : espresso, café long (lungo) et cappuccino, avec un temps d'extraction et un remplissage propres à chacune.
- Deux modes : progression de 0 à 100 % sur 9 bars, ou infusion continue qu'on arrête soi-même.
- Messages d'attente humoristiques sur le thème du café pendant l'extraction.
- Fermeture avec `Échap`.

## Ce que le café change dans le jeu

Le café n'est pas un décor. Tux se fatigue au fil du temps et à chaque mauvaise réponse, et une barre de tasses façon Zelda affiche son énergie. Quand elle est presque vide, la machine s'affole façon dessin animé. Servir un café à Tux le réveille et débloque un indice pour l'époque en cours.

## Accessibilité et éco-conception

- La modale utilise `role="dialog"`, `aria-modal="true"` et `aria-labelledby`. La progression a un `role="progressbar"` avec `aria-valuemin` et `aria-valuemax`. Le message d'attente est dans une zone `aria-live="polite"`.
- Les animations respectent `prefers-reduced-motion`.
- Le son est désactivé par défaut et s'active avec le bouton `SON`.
- Aucune image : tout est dessiné sur un canvas, ce qui garde le site léger. Le paquet autonome n'a aucune dépendance.

## Tester

Prérequis : Node.js 18 ou plus récent.

**Dans le jeu**

```sh
cd frontend
npm install
npm run dev
```

Ouvrir http://localhost:5173, passer l'intro, puis cliquer sur la machine à café à gauche.

**Le composant autonome**

```sh
cd packages/litha-espresso-loading
npm install
npm run build
npm test
```

Après le build, ouvrir `demo/index.html` avec un petit serveur statique (par exemple `npx serve .` depuis le dossier du paquet), car la page importe `../dist/index.js`.

## Technologies

React 19, TypeScript, Vite, canvas 2D pour le pixel art, Web Audio pour les sons optionnels, Vitest pour les tests du paquet.

## Démo en ligne

https://nuitinfo.nizarsaidi.fr

Le site est statique et tourne dans un conteneur nginx. Sur la démo en ligne, l'époque DeepWoond (2030) utilise une simulation locale à la place d'Ollama.

## Équipe

Samuel Klein-Bichain et Nizar Saidi, Nuit de l'Info 2026.
