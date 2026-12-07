import { useState } from 'react';
import { Outlet, useMatches } from 'react-router';
import type { DashboardOutletContext } from '../../hooks/usePageTitle';
import type { RouteHandle } from '../../router/paths';
import { Sidebar } from './Sidebar';

export function DashboardLayout() {
  const matches = useMatches();
  const [titleOverride, setTitleOverride] = useState<string | null>(null);

  // Заголовок берём из handle самого глубокого совпавшего маршрута,
  // если страница не задала свой (например, название резюме)
  const handleTitle =
    [...matches].reverse().map((m) => (m.handle as RouteHandle | undefined)?.title).find(Boolean) ?? '';
  const title = titleOverride ?? handleTitle;

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 items-center border-b border-line bg-white px-4 sm:px-8 lg:min-h-24">
          <p className="text-xl font-medium text-ink">{title}</p>
        </header>
        <main className="flex-1 bg-page px-4 py-6 sm:px-10 sm:py-10">
          <Outlet context={{ setTitle: setTitleOverride } satisfies DashboardOutletContext} />
        </main>
      </div>
    </div>
  );
}