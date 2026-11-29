import { useCallback, useEffect, useState } from 'react';

/**
 * Lets the app offer its own «Установить» button.
 * The browser fires `beforeinstallprompt` when the PWA is installable; we keep the event
 * and replay it on click. After installation (or in the installed app) there is nothing to offer.
 */
export function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState(null);

  useEffect(() => {
    const handlePrompt = (event) => {
      event.preventDefault(); // keep the browser's mini-bar from showing; we have a button
      setPromptEvent(event);
    };
    const handleInstalled = () => setPromptEvent(null);

    window.addEventListener('beforeinstallprompt', handlePrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!promptEvent) return;
    promptEvent.prompt();
    await promptEvent.userChoice;
    setPromptEvent(null); // the event can only be used once
  }, [promptEvent]);

  return { canInstall: promptEvent !== null, install };
}
