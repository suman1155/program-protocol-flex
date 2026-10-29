import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useOwnerLayoutData } from '@/hooks/useOwnerLayoutData';
import { APP_CONFIG } from '@/config/app.config';
import { cn } from '@/lib/utils';
import ApperIcon from '@/components/ApperIcon';
import UserMenu from '@/components/UserMenu';
import { ErrorBoundary } from '@/components/ui/error-boundary';

export default function OwnerLayout() {
  const { user, logout, homeRoute, navItems, initials, displayName } = useOwnerLayoutData();
  const [navOpen, setNavOpen] = useState(false);

  const desktopLinks = navItems.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        cn(
          'flex h-(--spacing-header) items-center gap-2 border-b-2 px-3 text-base font-medium transition-colors duration-(--transition-fast)',
          isActive
            ? 'border-sidebar-primary text-sidebar-accent-foreground'
            : 'border-transparent text-sidebar-foreground/75 hover:text-sidebar-accent-foreground'
        )
      }
    >
      <ApperIcon name={item.icon ?? 'Circle'} size={18} />
      <span>{item.label}</span>
    </NavLink>
  ));

  const mobileLinks = navItems.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.to === '/'}
      onClick={() => setNavOpen(false)}
      className={({ isActive }) =>
        cn(
          'flex min-h-11 items-center gap-3 rounded-md px-3 text-base font-medium',
          isActive
            ? 'bg-sidebar-accent text-sidebar-accent-foreground'
            : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60'
        )
      }
    >
      <ApperIcon name={item.icon ?? 'Circle'} size={20} />
      <span>{item.label}</span>
    </NavLink>
  ));

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-(--z-sticky) border-b border-sidebar-border bg-sidebar text-sidebar-foreground shadow-sm">
        <div className="mx-auto flex h-(--spacing-header) max-w-6xl items-center gap-4 px-4 md:px-6">
          <Link to={homeRoute} className="flex items-center gap-2.5 font-heading text-xl font-bold">
            <span className="flex size-8 items-center justify-center rounded-md bg-highlight text-highlight-foreground">
              <ApperIcon name={APP_CONFIG.icon} size={18} />
            </span>
            {APP_CONFIG.name}
          </Link>
          <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Main">
            {desktopLinks}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <UserMenu user={user} initials={initials} displayName={displayName} logout={logout} />
            <button
              type="button"
              className="flex size-11 items-center justify-center rounded-md hover:bg-sidebar-accent lg:hidden"
              aria-label="Toggle navigation"
              aria-expanded={navOpen}
              onClick={() => setNavOpen((o) => !o)}
            >
              <ApperIcon name={navOpen ? 'X' : 'Menu'} size={22} />
            </button>
          </div>
        </div>
        {navOpen && (
          <nav className="border-t border-sidebar-border px-3 py-2 lg:hidden" aria-label="Main">
            <div className="mx-auto flex max-w-6xl flex-col gap-1">{mobileLinks}</div>
          </nav>
        )}
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-8">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}
