import { lazy, Suspense } from "react";
import { PageLoader } from "../components/ui/PageLoader";

const LoginPage = lazy(() =>
  import("../features/auth/LoginPage").then((module) => ({
    default: module.LoginPage,
  }))
);

const RegisterPage = lazy(() =>
  import("../features/auth/RegisterPage").then((module) => ({
    default: module.RegisterPage,
  }))
);

const DashboardPage = lazy(() =>
  import("../features/summaries/DashboardPage").then((module) => ({
    default: module.DashboardPage,
  }))
);

const AccountsPage = lazy(() =>
  import("../features/accounts/AccountsPage").then((module) => ({
    default: module.AccountsPage,
  }))
);

const CategoriesPage = lazy(() =>
  import("../features/categories/CategoriesPage").then((module) => ({
    default: module.CategoriesPage,
  }))
);

const TransactionsPage = lazy(() =>
  import("../features/transactions/TransactionsPage").then((module) => ({
    default: module.TransactionsPage,
  }))
);

const TransfersPage = lazy(() =>
  import("../features/transfers/TransfersPage").then((module) => ({
    default: module.TransfersPage,
  }))
);

const MonthlySummaryPage = lazy(() =>
  import("../features/summaries/MonthlySummaryPage").then((module) => ({
    default: module.MonthlySummaryPage,
  }))
);

function LazyPage({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

export function LoginRoute() {
  return (
    <LazyPage>
      <LoginPage />
    </LazyPage>
  );
}

export function RegisterRoute() {
  return (
    <LazyPage>
      <RegisterPage />
    </LazyPage>
  );
}

export function DashboardRoute() {
  return (
    <LazyPage>
      <DashboardPage />
    </LazyPage>
  );
}

export function AccountsRoute() {
  return (
    <LazyPage>
      <AccountsPage />
    </LazyPage>
  );
}

export function CategoriesRoute() {
  return (
    <LazyPage>
      <CategoriesPage />
    </LazyPage>
  );
}

export function TransactionsRoute() {
  return (
    <LazyPage>
      <TransactionsPage />
    </LazyPage>
  );
}

export function TransfersRoute() {
  return (
    <LazyPage>
      <TransfersPage />
    </LazyPage>
  );
}

export function MonthlySummaryRoute() {
  return (
    <LazyPage>
      <MonthlySummaryPage />
    </LazyPage>
  );
}


const RecurrencesPage = lazy(() =>
  import("../features/recurrences/RecurrencesPage").then((module) => ({
    default: module.RecurrencesPage,
  }))
);

export function RecurrencesRoute() {
  return (
    <LazyPage>
      <RecurrencesPage />
    </LazyPage>
  );
}

const InvestmentsPage = lazy(async () => {
  const [{ InvestmentsPage }, { PortfolioSummary }, { InvestmentNavigation }] = await Promise.all([
    import("../features/investments/InvestmentsPage"),
    import("../features/investments/PortfolioSummary"),
    import("../features/market/InvestmentNavigation"),
  ]);
  return { default: () => <div className="space-y-6"><InvestmentNavigation /><PortfolioSummary /><InvestmentsPage /></div> };
});

export function InvestmentsRoute() {
  return <LazyPage><InvestmentsPage /></LazyPage>;
}

const ProjectionsPage = lazy(() =>
  import("../features/projections/ProjectionsPage").then((module) => ({
    default: module.ProjectionsPage,
  }))
);

export function ProjectionsRoute() {
  return <LazyPage><ProjectionsPage /></LazyPage>;
}

const MarketPage = lazy(() =>
  import("../features/market/MarketPage").then((module) => ({
    default: module.MarketPage,
  }))
);

export function MarketRoute() {
  return <LazyPage><MarketPage /></LazyPage>;
}

const GoalsPage = lazy(() =>
  import("../features/goals/GoalsPage").then((module) => ({
    default: module.GoalsPage,
  }))
);

export function GoalsRoute() {
  return <LazyPage><GoalsPage /></LazyPage>;
}

const JournalPage = lazy(() =>
  import("../features/journal/JournalPage").then((module) => ({
    default: module.JournalPage,
  }))
);

export function JournalRoute() {
  return <LazyPage><JournalPage /></LazyPage>;
}

const GamificationPage = lazy(() =>
  import("../features/gamification/GamificationPage").then((module) => ({
    default: module.GamificationPage,
  }))
);

export function GamificationRoute() {
  return <LazyPage><GamificationPage /></LazyPage>;
}

const AlertsPage = lazy(() =>
  import("../features/alerts/AlertsPage").then((module) => ({
    default: module.AlertsPage,
  }))
);

export function AlertsRoute() {
  return <LazyPage><AlertsPage /></LazyPage>;
}

const InsightsPage = lazy(() =>
  import("../features/insights/InsightsPage").then((module) => ({
    default: module.InsightsPage,
  }))
);

export function InsightsRoute() {
  return <LazyPage><InsightsPage /></LazyPage>;
}

const MyProfilePage = lazy(() =>
  import("../features/profiles/ProfilePages").then((module) => ({ default: module.MyProfilePage }))
);
const EditProfilePage = lazy(() =>
  import("../features/profiles/ProfilePages").then((module) => ({ default: module.EditProfilePage }))
);
const CommunityPage = lazy(() =>
  import("../features/profiles/ProfilePages").then((module) => ({ default: module.CommunityPage }))
);
const CommunityProfilePage = lazy(() =>
  import("../features/profiles/ProfilePages").then((module) => ({ default: module.CommunityProfilePage }))
);

export function MyProfileRoute() {
  return <LazyPage><MyProfilePage /></LazyPage>;
}

export function EditProfileRoute() {
  return <LazyPage><EditProfilePage /></LazyPage>;
}

export function CommunityRoute() {
  return <LazyPage><CommunityPage /></LazyPage>;
}

export function CommunityProfileRoute() {
  return <LazyPage><CommunityProfilePage /></LazyPage>;
}
