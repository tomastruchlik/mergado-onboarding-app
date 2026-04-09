import { useState, useCallback } from 'react';

const SESSION_KEY = 'admin_session';

export function useAuth() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(
    () => sessionStorage.getItem(SESSION_KEY) === 'true'
  );

  const login = useCallback((pin: string): boolean => {
    const correctPin = import.meta.env.VITE_ADMIN_PIN || '1234';
    // Also check localStorage override
    const overridePin = localStorage.getItem('admin_pin');
    const valid = pin === correctPin || (overridePin !== null && pin === overridePin);
    if (valid) {
      sessionStorage.setItem(SESSION_KEY, 'true');
      setIsLoggedIn(true);
    }
    return valid;
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setIsLoggedIn(false);
  }, []);

  return { isLoggedIn, login, logout };
}
