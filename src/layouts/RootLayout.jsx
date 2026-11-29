import { Suspense } from 'react';
import { Outlet } from 'react-router';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import PageLoader from '../components/ui/PageLoader.jsx';

export default function RootLayout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Перейти к содержимому</a>
      <Header />
      <main id="main" className="app-main">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
