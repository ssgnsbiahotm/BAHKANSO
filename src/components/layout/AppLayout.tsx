import { useState, useEffect } from 'react';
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

// Meta descriptions par route pour le SEO.
const PAGE_DESCRIPTIONS: Record<string, string> = {
  '/app/dashboard': "Pilotez votre exploitation agricole : synthèse des KPIs, priorités et activités en temps réel.",
  '/app/exploitation': "Gérez vos campagnes et parcelles agricoles avec un suivi complet des cultures et des opérations.",
  '/app/elevage': "Suivez votre cheptel : lots, animaux, naissances et mortalités pour un élevage maîtrisé.",
  '/app/finance': "Suivez vos recettes et dépenses agricoles, calculez votre marge brute et votre coût de revient.",
  '/app/surveillance': "Consultez les alertes et l'historique d'activité de votre exploitation agricole.",
  '/app/configuration': "Configurez votre exploitation : sites, utilisateurs, rôles et paramètres généraux.",
  '/app/users': "Gérez les utilisateurs et leurs droits d'accès sur la plateforme Bahkanso.",
  '/app/media': "Gérez vos médias : images, icônes et logos pour le site vitrine et l'application.",
  '/app/profile': "Gérez votre profil utilisateur et vos informations personnelles.",
};

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] || 'Tableau de bord';
  const pageDescription = PAGE_DESCRIPTIONS[location.pathname] || PAGE_DESCRIPTIONS['/app/dashboard'];

  // Mettre à jour le <title> et la <meta name="description"> selon la route courante (SEO).
  useEffect(() => {
    const appName = 'Bahkanso';
    document.title = `${pageTitle} — ${appName}`;
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', pageDescription);
  }, [pageTitle, pageDescription]);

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
        <main className="flex-1 overflow-y-auto">
          <Breadcrumb />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
