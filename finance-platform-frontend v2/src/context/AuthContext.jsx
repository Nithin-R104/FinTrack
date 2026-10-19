import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const DEFAULT_USER = {
  id: 1,
  name: 'Ajitesh Mohan',
  email: 'ajitesh@example.com',
  account_name: 'Primary Checking / Savings',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('fintrack_user');
      return stored ? JSON.parse(stored) : DEFAULT_USER;
    } catch {
      return DEFAULT_USER;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('fintrack_token') || 'demo-token';
  });

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem('fintrack_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('fintrack_user');
      }
    } catch (e) {
      console.warn('Failed to persist user in storage:', e);
    }
  }, [user]);

  function login(userData, authToken) {
    setUser(userData);
    if (authToken) {
      setToken(authToken);
      localStorage.setItem('fintrack_token', authToken);
    }
  }

  function logout() {
    setUser(null);
    setToken(null);
    localStorage.removeItem('fintrack_user');
    localStorage.removeItem('fintrack_token');
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
