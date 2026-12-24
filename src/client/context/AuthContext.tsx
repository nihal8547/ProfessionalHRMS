import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '@/lib/api';

type Role = 'SUPER_ADMIN' | 'HR_MANAGER' | 'LINE_MANAGER' | 'EMPLOYEE';

export interface User {
  id: string;
  email: string;
  name?: string;
  role: string;
  isSuperAdmin?: boolean;
  companyId: string;
  profileImageUrl?: string;
  employee?: {
    id: string;
    empCode: string;
    firstName: string;
    lastName: string;
    designation: string;
    department: string;
    qidNumber: string;
    phone?: string;
    joinDate?: string;
    profileImageUrl?: string;
    employeeCategory?: string;
  };
  company?: {
    id: string;
    nameEn: string;
    nameAr?: string;
    crNumber?: string;
    crExpiry?: string;
    establishmentCard?: string;
    establishmentExpiry?: string;
    molId?: string;
    bankName?: string;
    bankIban?: string;
    documentHeader?: string;
    logoUrl?: string;
  };
  permissions?: Record<string, string[]>;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (accessToken: string, user: User) => void;
  logout: () => void;
  hasPermission: (module: string, action?: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token =
        localStorage.getItem('access_token') || sessionStorage.getItem('access_token');

      // No token stored at all — skip the network call entirely
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        // Try /me with the stored token. The axios interceptor in api.ts will
        // automatically call /auth/refresh (using the httpOnly cookie) if the
        // access token is expired, then retry /me — so this single call handles
        // both the valid-token and the expired-but-refreshable cases.
        const { data } = await api.get('/auth/me');
        setUser(data.data);
      } catch {
        // Both /me AND the silent refresh failed — token is truly invalid.
        // Clear storage silently; the interceptor already redirects to /login
        // only when the user performs an authenticated action, so we just null
        // the user state here to render the login screen cleanly.
        localStorage.removeItem('access_token');
        sessionStorage.removeItem('access_token');
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = (accessToken: string, user: User) => {
    localStorage.setItem('access_token', accessToken);
    setUser(user);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* ignore — server-side cookie is cleared even if this fails */
    }
    localStorage.removeItem('access_token');
    sessionStorage.removeItem('access_token');
    setUser(null);
    window.location.href = '/login';
  };

  const hasPermission = (module: string, action?: string) => {
    // Super admins always have full access. We can allow 'SUPER_ADMIN' role string check as a fallback
    if (user?.role === 'SUPER_ADMIN' || user?.role === 'Super Admin') return true;
    
    const modPerms = user?.permissions?.[module];
    if (!modPerms) return false;
    
    if (action) {
      return modPerms.includes(action);
    }
    
    // If no action specified, just checking if they have ANY permission on this module
    return modPerms.length > 0;
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
