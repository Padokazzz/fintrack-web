import { Link, useRouteError } from "react-router-dom";
import { useLanguage } from "../lib/i18n/useLanguage";

export function RouteErrorPage() {
  const error = useRouteError();
  const { locale } = useLanguage();
  const pt = locale.startsWith("pt");
  const moduleError = error instanceof Error
    && /dynamically imported module|loading chunk|importing a module script|module script load failed/i.test(error.message);

  return <main className="mx-auto flex min-h-dvh max-w-xl items-center px-4 py-8">
    <section aria-labelledby="route-error-title" className="w-full space-y-4 rounded-xl border border-slate-200 bg-white p-6">
      <h1 id="route-error-title" className="text-xl font-semibold">
        {pt ? "Não foi possível abrir esta página" : "Could not open this page"}
      </h1>
      <p className="text-sm text-slate-600">
        {moduleError
          ? pt ? "O arquivo desta página ficou indisponível. Recarregue para buscar a versão atual."
            : "This page’s file became unavailable. Reload to fetch the current version."
          : pt ? "Ocorreu um erro ao carregar a página. Tente recarregar."
            : "An error occurred while loading this page. Try reloading."}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => window.location.reload()}
          className="min-h-11 rounded-md bg-emerald-700 px-4 text-sm font-medium text-white">
          {pt ? "Recarregar página" : "Reload page"}
        </button>
        <Link to="/" className="inline-flex min-h-11 items-center text-sm font-medium underline">
          {pt ? "Voltar ao início" : "Back to home"}
        </Link>
      </div>
    </section>
  </main>;
}
