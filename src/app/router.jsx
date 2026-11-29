import { lazy } from 'react';
import { createBrowserRouter } from 'react-router';

import RootLayout from '../layouts/RootLayout.jsx';
import AuthLayout from '../layouts/AuthLayout.jsx';
import SanctuaryLayout from '../layouts/SanctuaryLayout.jsx';
import ProtectedRoute from '../routes/ProtectedRoute.jsx';
import GuestOnlyRoute from '../routes/GuestOnlyRoute.jsx';

// Small or always-needed pages are loaded eagerly.
import LoginPage from '../pages/LoginPage.jsx';
import SignupPage from '../pages/SignupPage.jsx';
import OfflinePage from '../pages/OfflinePage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';
import RouteErrorPage from '../pages/RouteErrorPage.jsx';

// Heavier pages are split into their own chunks (React.lazy + Suspense in the layouts).
const HomePage = lazy(() => import('../pages/HomePage.jsx'));
const AboutPage = lazy(() => import('../pages/AboutPage.jsx'));
const CreaturesPage = lazy(() => import('../pages/CreaturesPage.jsx'));
const CreatureDetailsPage = lazy(() => import('../pages/CreatureDetailsPage.jsx'));
const DashboardPage = lazy(() => import('../pages/DashboardPage.jsx'));
const EnclosuresPage = lazy(() => import('../pages/EnclosuresPage.jsx'));
const EnclosureDetailsPage = lazy(() => import('../pages/EnclosureDetailsPage.jsx'));
const EnclosureFormPage = lazy(() => import('../pages/EnclosureFormPage.jsx'));
const ProfilePage = lazy(() => import('../pages/ProfilePage.jsx'));
const FavoritesPage = lazy(() => import('../pages/FavoritesPage.jsx'));

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'favorites', element: <FavoritesPage /> },
      {
        path: 'creatures',
        children: [
          { index: true, element: <CreaturesPage /> },
          { path: ':creatureId', element: <CreatureDetailsPage /> },
        ],
      },
      {
        element: <GuestOnlyRoute />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              { path: 'login', element: <LoginPage /> },
              { path: 'signup', element: <SignupPage /> },
            ],
          },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <SanctuaryLayout />,
            children: [
              { path: 'dashboard', element: <DashboardPage /> },
              {
                path: 'enclosures',
                children: [
                  { index: true, element: <EnclosuresPage /> },
                  { path: 'new', element: <EnclosureFormPage /> },
                  { path: ':enclosureId', element: <EnclosureDetailsPage /> },
                  { path: ':enclosureId/edit', element: <EnclosureFormPage /> },
                ],
              },
              { path: 'profile', element: <ProfilePage /> },
            ],
          },
        ],
      },
      { path: 'offline', element: <OfflinePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
