import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import api, { TOKEN_KEY, REFRESH_KEY } from '../lib/api';

export interface CompanyInfo {
  id: string;
  nameEn: string;
  nameAr?: string | null;
  logoUrl?: string | null;
  crNumber?: string | null;
}

export interface MobileUser {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  roleId?: string | null;
  companyId: string;
  isSuperAdmin?: boolean;
  permissions?: Record<string, string[]>;
  company?: CompanyInfo | null;
  employee?: {
    id: string;
    empCode: string;
    firstName: string;
    lastName: string;
    designation?: string;
    department?: string;
    qidNumber?: string;
    phone?: string;
    joinDate?: string;
    profileImageUrl?: string | null;
    employeeCategory?: string;
  } | null;
}

interface AuthContextValue {
  user: MobileUser | null;
  company: CompanyInfo | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (module: string, action?: string) => boolean;
  isManagerOrAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSession = useCallback(async () => {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!token) {
        setUser(null);
        setCompany(null);
        return;
      }
      const res = await api.get('/auth/me');
      const userData: MobileUser = res.data?.data;
      setUser(userData);
      if (userData?.company) {
        setCompany(userData.company);
      } else {
        const compRes = await api.get('/company/settings').catch(() => null);
        if (compRes?.data?.data) {
          setCompany(compRes.data.data);
        }
      }
    } catch {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(REFRESH_KEY);
      setUser(null);
      setCompany(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', {
      email: email.trim(),
      password,
    });

    const { accessToken, refreshToken, user: loggedUser } = res.data;
    if (!accessToken || !loggedUser) {
      throw new Error('Invalid login response');
    }

    await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
    if (refreshToken) {
      await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
    }

    // Fetch full profile + company branding immediately
    const meRes = await api.get('/auth/me').catch(() => null);
    const fullUser: MobileUser = meRes?.data?.data || loggedUser;
    setUser(fullUser);

    if (fullUser.company) {
      setCompany(fullUser.company);
    } else if (loggedUser.company) {
      setCompany(loggedUser.company);
    } else {
      const compRes = await api.get('/company/settings').catch(() => null);
      if (compRes?.data?.data) setCompany(compRes.data.data);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore network error on logout
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_KEY);
    setUser(null);
    setCompany(null);
  };

  const hasPermission = (module: string, action?: string) => {
    if (!user) return false;
    if (user.isSuperAdmin || user.role === 'SUPER_ADMIN' || user.role === 'Super Admin') return true;
    const modPerms = user.permissions?.[module];
    if (!modPerms) return false;
    if (action) return modPerms.includes(action);
    return modPerms.length > 0;
  };

  const isManagerOrAdmin = Boolean(
    user &&
      (user.isSuperAdmin ||
        user.role === 'SUPER_ADMIN' ||
        user.role === 'HR_MANAGER' ||
        user.role === 'LINE_MANAGER' ||
        hasPermission('approvals', 'read'))
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        isLoading,
        login,
        logout,
        refreshUser: loadSession,
        hasPermission,
        isManagerOrAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
