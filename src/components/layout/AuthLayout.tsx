import { Link, Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../router/paths";
import { Logo } from "../ui/Logo";

export function AuthLayout() {
  const { isAuthenticated } = useAuth();
  const { state } = useLocation();
  const from = (state as { from?: string } | null)?.from;

  // Авторизованному пользователю нечего делать на страницах входа/регистрации
  if (isAuthenticated) return <Navigate to={from ?? ROUTES.profile} replace />;

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <header className="flex h-22 items-center justify-between border-b border-line bg-white px-4 sm:px-7">
        <Logo />
        <Link
          to={ROUTES.home}
          className="text-sm text-muted sm:text-xl transition-colors hover:text-ink"
        >
          Главная страница
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-[530px] rounded-2xl border border-line bg-white p-6 sm:p-9 shadow-[8px_10px_0_0_rgba(30,36,51,0.06)]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
