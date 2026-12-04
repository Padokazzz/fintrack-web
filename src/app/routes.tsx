import { RouteErrorPage } from "./RouteErrorPage";
import { NotFoundPage } from "./NotFoundPage";
import { PasswordRecoveryPage } from "../features/auth/PasswordRecoveryPage";
import { MyDataPage, PrivacyNoticePage } from "../features/privacy/PrivacyPages";
import { createBrowserRouter, createHashRouter, Navigate, type RouteObject } from "react-router-dom";
import { isDesktop } from "../lib/platform/desktop";
import { AppLayout } from "../components/layout/AppLayout";
import { ProtectedRoute } from "../components/layout/ProtectedRoute";
import {
  AccountsRoute,
  CategoriesRoute,
  CommunityRoute,
  CommunityProfileRoute,
  MyProfileRoute,
  EditProfileRoute,
  DashboardRoute,
  InvestmentsRoute,
  InsightsRoute,
  AlertsRoute,
  GamificationRoute,
  JournalRoute,
  GoalsRoute,
  MarketRoute,
  ProjectionsRoute,
  LoginRoute,
  MonthlySummaryRoute,
  RegisterRoute,
  RecurrencesRoute,
  TransactionsRoute,
  TransfersRoute,
} from "./lazy-pages";

const createRouter = isDesktop ? createHashRouter : createBrowserRouter;

const pages: RouteObject[] = [
  {
    path: "/",
    element: <Navigate to="/dashboard" replace />,
  },
  { path: "/forgot-password", element: <PasswordRecoveryPage /> },
  { path: "/privacy", element: <PrivacyNoticePage /> },
  {
    path: "/login",
    element: <LoginRoute />,
  },
  {
    path: "/register",
    element: <RegisterRoute />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/profile", element: <MyProfileRoute />, handle: { fullProfile: true } },
          { path: "/profile/edit", element: <EditProfileRoute /> },
          { path: "/community", element: <CommunityRoute /> },
          { path: "/community/:username", element: <CommunityProfileRoute />, handle: { fullProfile: true } },
          { path: "/my-data", element: <MyDataPage /> },
          { path: "/investments", element: <InvestmentsRoute /> },
          { path: "/insights", element: <InsightsRoute /> },
          { path: "/alerts", element: <AlertsRoute /> },
          { path: "/gamification", element: <GamificationRoute /> },
          { path: "/journal", element: <JournalRoute /> },
          { path: "/goals", element: <GoalsRoute /> },
          { path: "/market", element: <MarketRoute /> },
          { path: "/projections", element: <ProjectionsRoute /> },
          {
            path: "/dashboard",
            element: <DashboardRoute />,
          },
          {
            path: "/accounts",
            element: <AccountsRoute />,
          },
          {
            path: "/categories",
            element: <CategoriesRoute />,
          },
          {
            path: "/transactions",
            element: <TransactionsRoute />,
          },
          {
            path: "/recurrences",
            element: <RecurrencesRoute />,
          },
          {
            path: "/transfers",
            element: <TransfersRoute />,
          },
          {
            path: "/reports/monthly-summary",
            element: <MonthlySummaryRoute />,
          },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
];

export const routes: RouteObject[] = pages.map((route) => ({ ...route, errorElement: <RouteErrorPage /> }));

export const router = createRouter(routes);
