import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Rehydrate from localStorage on mount
    const token = localStorage.getItem('gt_token');
    const role = localStorage.getItem('gt_role');
    const name = localStorage.getItem('gt_name');
    const userId = localStorage.getItem('gt_userId');

    if (token && role) {
      setUser({ token, role, name, userId });
    }
    setLoading(false);
  }, []);

  const login = ({ token, role, name, userId }) => {
    localStorage.setItem('gt_token', token);
    localStorage.setItem('gt_role', role);
    localStorage.setItem('gt_name', name);
    localStorage.setItem('gt_userId', userId);
    setUser({ token, role, name, userId });
  };

  const logout = () => {
    localStorage.removeItem('gt_token');
    localStorage.removeItem('gt_role');
    localStorage.removeItem('gt_name');
    localStorage.removeItem('gt_userId');
    setUser(null);
  };

  const getDashboardPath = (role) => {
    const paths = {
      customer: '/customer/dashboard',
      driver: '/driver/dashboard',
      operator: '/operator/dashboard',
      admin: '/admin',
    };
    return paths[role] || '/';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, getDashboardPath }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
