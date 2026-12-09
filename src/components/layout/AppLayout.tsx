import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { Breadcrumb } from '@/components/layout/Breadcrumb';

// Libellés de page affichés dans l'en-tête, cohérents avec la Sidebar et le breadcrumb.
const PAGE_TITLES: Record<string, string> = {
  '/app/dashboard': 'Tableau de bord',
  '/app/exploitation': 'Exploitation agricole',
  '/app/elevage': 'Élevage',
  '/app/finance': 'Gestion financière',
  '/app/surveillance': 'Surveillance',
  '/app/configuration': 'Configuration',
  '/app/users': 'Utilisateurs',
  '/app/media': 'Médiathèque',
  '/app/profile': 'Mon profil',
};

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] || '';

  return (
    <div data-theme="app" className="app-container">
      <aside className={`sidebar ${!mobileOpen ? 'sidebar--inert' : ''}`}>
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      </aside>
      <div className="main-content">
        <header className="header">
          <Header
            onOpenMobile={() => setMobileOpen(true)}
            pageTitle={pageTitle}
          />
        </header>
        <Breadcrumb />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
