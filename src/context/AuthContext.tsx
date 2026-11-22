import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { DataService } from '../services/dataService';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  isAuthenticated: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; message?: string }>;
  registerAdmin: (email: string, password: string, name?: string) => Promise<User>;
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
      return null;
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

  const registerAdmin = async (email: string, password: string, name: string = 'Main Administrator'): Promise<User> => {
    const admin = DataService.createSuperAdmin(email, password, name);
    setUser(admin);
    return admin;
  };

  const login = async (email: string, password?: string): Promise<{ success: boolean; message?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    const users = DataService.getUsers();

    // If no users exist in system yet, the first login creates the Super Admin
    if (users.length === 0) {
      const newAdmin = DataService.createSuperAdmin(
        cleanEmail,
        password || '',
        'Main Administrator'
      );
      setUser(newAdmin);
      return { success: true };
    }

    const found = users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (!found) {
      return {
        success: false,
        message: 'No account registered with this email. Please contact the tuition administration.',
      };
    }

    if (!found.isActive) {
      return {
        success: false,
        message: 'This account has been deactivated. Please contact tuition administration.',
      };
    }

    // Check stored password if one exists
    const storedPass = DataService.getPassword(cleanEmail);
    if (storedPass && password && storedPass !== password) {
      return { success: false, message: 'Invalid password. Please check and try again.' };
    }

    setUser(found);
    DataService.logActivity(found.role, 'User Sign In', found.email);
    return { success: true };
  };

  const switchRole = (newRole: UserRole) => {
    const users = DataService.getUsers();
    const target = users.find((u) => u.role === newRole);
    if (target) {
      setUser(target);
      DataService.logActivity(newRole, 'Role Switch', `Switched to ${newRole} (${target.name})`);
    } else {
      alert(`No registered ${newRole} account found yet. Please create one in Admin Management.`);
    }
  };

  const logout = () => {
    if (user) {
      DataService.logActivity(user.role, 'User Sign Out', user.email);
    }
    setUser(null);
  };

  const updatePassword = async (newPassword: string): Promise<boolean> => {
    if (!user) return false;
    DataService.setPassword(user.email, newPassword);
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
        registerAdmin,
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
