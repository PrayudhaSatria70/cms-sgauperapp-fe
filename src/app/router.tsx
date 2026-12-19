import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { AccessGate, RequireAuth, RequireGuest } from "./guards";
import { LoginPage } from "@/features/auth/LoginPage";
import { CatalogPage } from "@/features/auth/CatalogPage";
import { ProfilePage } from "@/features/auth/ProfilePage";
import { SettingsPage } from "@/features/auth/SettingsPage";
import { AuthHomePage } from "@/features/auth/AuthHomePage";
import { AccountsPage } from "@/features/auth/AccountsPage";
import { AccessBindingPage } from "@/features/auth/AccessBindingPage";
import { RolesPage } from "@/features/auth/RolesPage";
import { PermissionsMatrixPage } from "@/features/auth/PermissionsMatrixPage";
import { SessionsPage } from "@/features/auth/SessionsPage";
import { SgaHomePage } from "@/features/sga-profile/SgaHomePage";
import { SgaMissionsPage } from "@/features/sga-profile/SgaMissionsPage";
import { SgaDivisionsPage } from "@/features/sga-profile/SgaDivisionsPage";
import { SgaRolesPage } from "@/features/sga-profile/SgaRolesPage";
import { SgaMembersPage } from "@/features/sga-profile/SgaMembersPage";
import { SgaEventsPage } from "@/features/sga-profile/SgaEventsPage";
import { UkmHomePage } from "@/features/ukm-profile/UkmHomePage";
import { UkmCategoriesPage } from "@/features/ukm-profile/UkmCategoriesPage";
import { UkmProfilesPage } from "@/features/ukm-profile/UkmProfilesPage";
import { UkmProfileDetailPage } from "@/features/ukm-profile/UkmProfileDetailPage";
import { CakfestHomePage } from "@/features/cakfest/CakfestHomePage";
import { CakfestCategoriesPage } from "@/features/cakfest/CakfestCategoriesPage";
import { CakfestTimelinesPage } from "@/features/cakfest/CakfestTimelinesPage";
import { CakfestCompetitionsPage } from "@/features/cakfest/CakfestCompetitionsPage";
import { CakfestCompetitionDetailPage } from "@/features/cakfest/CakfestCompetitionDetailPage";
import { CakfestSystemLogsPage } from "@/features/cakfest/CakfestSystemLogsPage";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/catalog" replace /> },
  {
    element: <RequireGuest />,
    children: [{ path: "/login", element: <LoginPage /> }],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: "/catalog", element: <CatalogPage /> },
      { path: "/profile", element: <ProfilePage /> },
      { path: "/settings", element: <SettingsPage /> },

      // Service 1: Auth & RBAC (Admin Only)
      {
        path: "/services/superapp-auth/home",
        element: (
          <AccessGate abacKey={null} adminOnly>
            <AuthHomePage />
          </AccessGate>
        ),
      },
      {
        path: "/services/superapp-auth/accounts",
        element: (
          <AccessGate abacKey={null} adminOnly>
            <AccountsPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/superapp-auth/access-binding",
        element: (
          <AccessGate abacKey={null} adminOnly>
            <AccessBindingPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/superapp-auth/roles",
        element: (
          <AccessGate abacKey={null} adminOnly>
            <RolesPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/superapp-auth/permissions",
        element: (
          <AccessGate abacKey={null} adminOnly>
            <PermissionsMatrixPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/superapp-auth/sessions",
        element: (
          <AccessGate abacKey={null} adminOnly>
            <SessionsPage />
          </AccessGate>
        ),
      },

      // Service 2: SGA Profile
      {
        path: "/services/sga-profile/home",
        element: (
          <AccessGate abacKey="sga-superapp-profile">
            <SgaHomePage />
          </AccessGate>
        ),
      },
      {
        path: "/services/sga-profile/missions",
        element: (
          <AccessGate abacKey="sga-superapp-profile" resource="mission" action="read">
            <SgaMissionsPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/sga-profile/divisions",
        element: (
          <AccessGate abacKey="sga-superapp-profile" resource="division" action="read">
            <SgaDivisionsPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/sga-profile/roles",
        element: (
          <AccessGate abacKey="sga-superapp-profile" resource="role" action="read">
            <SgaRolesPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/sga-profile/members",
        element: (
          <AccessGate abacKey="sga-superapp-profile" resource="member" action="read">
            <SgaMembersPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/sga-profile/events",
        element: (
          <AccessGate abacKey="sga-superapp-profile" resource="event" action="read">
            <SgaEventsPage />
          </AccessGate>
        ),
      },

      // Service 3: UKM Profile
      {
        path: "/services/ukm-profile/home",
        element: (
          <AccessGate abacKey="sga-superapp-ukm-profile">
            <UkmHomePage />
          </AccessGate>
        ),
      },
      {
        path: "/services/ukm-profile/categories",
        element: (
          <AccessGate abacKey="sga-superapp-ukm-profile" resource="category" action="read">
            <UkmCategoriesPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/ukm-profile/profiles",
        element: (
          <AccessGate abacKey="sga-superapp-ukm-profile" resource="profile" action="read">
            <UkmProfilesPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/ukm-profile/profiles/:id",
        element: (
          <AccessGate abacKey="sga-superapp-ukm-profile" resource="profile" action="read">
            <UkmProfileDetailPage />
          </AccessGate>
        ),
      },

      // Service 4: Cakfest
      {
        path: "/services/cakfest/home",
        element: (
          <AccessGate abacKey="sga-superapp-cakfest">
            <CakfestHomePage />
          </AccessGate>
        ),
      },
      {
        path: "/services/cakfest/categories",
        element: (
          <AccessGate abacKey="sga-superapp-cakfest" resource="category" action="read">
            <CakfestCategoriesPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/cakfest/timelines",
        element: (
          <AccessGate abacKey="sga-superapp-cakfest" resource="timeline" action="read">
            <CakfestTimelinesPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/cakfest/competitions",
        element: (
          <AccessGate abacKey="sga-superapp-cakfest" resource="competition" action="read">
            <CakfestCompetitionsPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/cakfest/competitions/:id",
        element: (
          <AccessGate abacKey="sga-superapp-cakfest" resource="competition" action="read">
            <CakfestCompetitionDetailPage />
          </AccessGate>
        ),
      },
      {
        path: "/services/cakfest/system-logs",
        element: (
          <AccessGate abacKey="sga-superapp-cakfest" resource="system_log" action="read">
            <CakfestSystemLogsPage />
          </AccessGate>
        ),
      },
    ],
  },
  { path: "*", element: <Navigate to="/catalog" replace /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
