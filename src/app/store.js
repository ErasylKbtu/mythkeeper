import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice.js';
import favoritesReducer from '../features/favorites/favoritesSlice.js';
import notificationsReducer from '../features/notifications/notificationsSlice.js';
import sanctuaryReducer from '../features/sanctuary/sanctuarySlice.js';

/**
 * Global application state (Redux Toolkit).
 * Only shared, cross-page data lives here: who is signed in, their sanctuary,
 * favorites and notifications. Form fields, open menus and the catalog search stay local
 * (useState / the URL).
 */
export const store = configureStore({
  reducer: {
    auth: authReducer,
    sanctuary: sanctuaryReducer,
    favorites: favoritesReducer,
    notifications: notificationsReducer,
  },
});
