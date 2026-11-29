import { createSlice, nanoid } from '@reduxjs/toolkit';

/** Short success / error messages shown by <Toaster />, e.g. «Вольер создан». */
const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: [],
  reducers: {
    notify: {
      reducer(state, action) {
        state.push(action.payload);
        if (state.length > 3) state.shift();
      },
      prepare(message, type = 'success') {
        return { payload: { id: nanoid(), message, type } };
      },
    },
    dismiss(state, action) {
      return state.filter((notification) => notification.id !== action.payload);
    },
  },
});

export const { notify, dismiss } = notificationsSlice.actions;
export default notificationsSlice.reducer;
export const selectNotifications = (state) => state.notifications;
