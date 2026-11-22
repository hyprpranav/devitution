import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { DataService } from '../services/dataService';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  isAuthenticated: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; message?: string }>;
  switchRole: (role: UserRole) => void;
  logout: () => void;
  updatePassword: (newPassword: string) => Promise<boolean>;
  mustChangePassword: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('devitution_current_user');
      if (saved) return JSON.parse(saved);
      // Default to admin for immediate convenience
      const users = DataService.getUsers();
      return users.find((u) => u.role === 'admin') || users[0] || null;
    } catch (e) {
      return null;
    }
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('devitution_current_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('devitution_current_user');
    }
  }, [user]);

  const login = async (email: string, _password?: string): Promise<{ success: boolean; message?: string }> => {
    const users = DataService.getUsers();
    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (!found) {
      return { success: false, message: 'User account not found with this email.' };
    }

    if (!found.isActive) {
      return { success: false, message: 'This account has been deactivated. Please contact tuition administration.' };
    }

    setUser(found);
    DataService.logActivity(found.role, 'User Sign In', found.email);
    return { success: true };
  };

  const switchRole = (newRole: UserRole) => {
    const users = DataService.getUsers();
    let target = users.find((u) => u.role === newRole);
    if (!target) {
      // Create fallback user
      target = {
        id: `usr-${newRole}-default`,
        name: newRole === 'admin' ? 'Principal Administrator' : newRole === 'teacher' ? 'Science Teacher' : 'Karthik Raja',
        email: `${newRole}@devitution.com`,
        role: newRole,
        isActive: true,
        createdAt: '2026-01-01',
      };
      DataService.saveUser(target);
    }
    setUser(target);
    DataService.logActivity(newRole, 'Role Switch (Demo)', `Switched to ${newRole}`);
  };

  const logout = () => {
    if (user) {
      DataService.logActivity(user.role, 'User Sign Out', user.email);
    }
    setUser(null);
  };

  const updatePassword = async (_newPassword: string): Promise<boolean> => {
    if (!user) return false;
    const updated = { ...user, mustChangePassword: false };
    setUser(updated);
    DataService.saveUser(updated);
    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'admin',
        isAuthenticated: !!user,
        login,
        switchRole,
        logout,
        updatePassword,
        mustChangePassword: !!user?.mustChangePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
