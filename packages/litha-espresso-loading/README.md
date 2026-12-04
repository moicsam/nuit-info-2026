# `litha-espresso-loading`

Part du [défi Litha Coffee Loading](../../defis/litha-coffee-loading/README.md) de la Nuit de l'Info 2026.

Indicateur de chargement modal animé en pixel art aux couleurs de **Litha Espresso Chartres** (`#0B663A`, `#168A52`, `#FBF7EE`), autonome, sans dépendance et compatible Vanilla JS, Web Component, React et Vue.

## Installation

Le paquet n'est pas publié sur npm. Depuis ce dépôt :

```bash
cd packages/litha-espresso-loading
npm install
npm run build   # génère dist/
npm test
```

Pour l'utiliser dans un autre projet, installer le dossier en local : `npm install ../chemin/vers/packages/litha-espresso-loading`.

## Utilisation rapide (Vanilla JS)

```ts
import { createLithaLoader } from 'litha-espresso-loading';

const loader = createLithaLoader({
  drink: 'espresso', // 'espresso' | 'lungo' | 'cappuccino'
  sound: false,
  reducedMotion: 'auto',
});

loader.start({ progress: 0 });
loader.setProgress(65);
loader.complete('Café prêt !');
```

## Web Component

```html
<litha-coffee-loader open drink="cappuccino" progress="42"></litha-coffee-loader>
```

## Adaptateurs React / Vue

- **React :** `import { LithaCoffeeModal, useLithaLoader } from 'litha-espresso-loading/react';`
- **Vue :** `import { useLithaLoader } from 'litha-espresso-loading/vue';`

## Accessibilité & Éco-conception

- `role="dialog"`, `aria-modal="true"`, `role="progressbar"` et fermeture via `Escape`.
- Prise en charge de `@media (prefers-reduced-motion: reduce)` (`reducedMotion: 'auto' | 'always' | 'never'`).
- Son Web Audio désactivé par défaut (`sound: false`).
