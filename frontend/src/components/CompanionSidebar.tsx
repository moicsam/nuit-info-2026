import React from 'react';
import { FloatingEspressoMachine } from './FloatingEspressoMachine';
import { FloatingTux } from './FloatingTux';
import { ZeldaCoffeeBar } from './ZeldaCoffeeBar';
import styles from './CompanionSidebar.module.css';

export const CompanionSidebar: React.FC = () => {
  return (
    <aside
      className={styles.sidebar}
      data-companion-sidebar="true"
      aria-label="Panneaux Café et Tux"
    >
      <div className={styles.coffeePanel} data-coffee-panel="true">
        <ZeldaCoffeeBar />
        <FloatingEspressoMachine />
      </div>

      <div className={styles.tuxPanel} data-tux-panel="true">
        <FloatingTux />
      </div>
    </aside>
  );
};
