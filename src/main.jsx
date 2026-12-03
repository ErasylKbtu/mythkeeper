import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router';
import { router } from './app/router.jsx';
import { store } from './app/store.js';
import { startAuthListener } from './app/authListener.js';
import { startFavoritesListener } from './app/favoritesListener.js';
import { startOfflineBestiarySync } from './app/offlineBestiarySync.js';
import { startSanctuaryListener } from './app/sanctuaryListener.js';
import './styles/global.css';

startSanctuaryListener(store);
startFavoritesListener(store);
startAuthListener(store);
startOfflineBestiarySync();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>,
);
