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

  const login = async (identifier: string, password?: string): Promise<{ success: boolean; message?: string }> => {
    const cleanId = identifier.trim().toLowerCase();
    const digitsOnly = identifier.replace(/\D/g, '');
    const users = DataService.getUsers();

    // 1. Try finding in Users
    let found = users.find(
      (u) =>
        u.email.toLowerCase() === cleanId ||
        (u.username && u.username.toLowerCase() === cleanId) ||
        (u.studentId && u.studentId.toLowerCase() === cleanId) ||
        (digitsOnly.length >= 7 && u.phone && u.phone.replace(/\D/g, '') === digitsOnly)
    );

    // 2. If not found in users, check if a student record exists with ID (DT001), email, or parent/student phone
    if (!found) {
      const students = DataService.getStudents();
      const studentMatch = students.find(
        (s) =>
          s.studentId.toLowerCase() === cleanId ||
          s.email.toLowerCase() === cleanId ||
          (digitsOnly.length >= 7 &&
            (s.parentContact.replace(/\D/g, '') === digitsOnly ||
              (s.studentContact && s.studentContact.replace(/\D/g, '') === digitsOnly)))
      );

      if (studentMatch) {
        found = {
          id: 'usr-' + studentMatch.studentId,
          name: studentMatch.name,
          email: studentMatch.email || `${studentMatch.studentId.toLowerCase()}@devitution.com`,
          username: studentMatch.studentId.toLowerCase(),
          role: 'student',
          studentId: studentMatch.studentId,
          phone: studentMatch.studentContact || studentMatch.parentContact,
          isActive: studentMatch.isActive,
          createdAt: studentMatch.admissionDate || '2026-11-22',
        };
        DataService.saveUser(found);
      }
    }

    if (!found) {
      return {
        success: false,
        message: 'No account registered with this Student ID, phone number, or email. Please check your credentials.',
      };
    }

    if (!found.isActive) {
      return {
        success: false,
        message: 'This account has been deactivated. Please contact tuition administration.',
      };
    }

    // 3. Password Verification
    const providedPass = password?.trim() || '';
    
    // For root administrator account
    if (
      found.email.toLowerCase() === 'devitution7@gmail.com' ||
      found.username?.toLowerCase() === 'devitution7'
    ) {
      if (providedPass !== 'devigopi@7') {
        return { success: false, message: 'Invalid administrator password. Please check and try again.' };
      }
    } else if (found.role === 'student') {
      // Default student password is 'devi'
      const storedPass =
        DataService.getPassword(cleanId) ||
        DataService.getPassword(found.studentId || '') ||
        DataService.getPassword(found.email);

      const isValidStudentPass =
        providedPass === 'devi' ||
        (storedPass && providedPass === storedPass) ||
        (!storedPass && providedPass === 'devi');

      if (!isValidStudentPass) {
        return {
          success: false,
          message: 'Invalid password. (Default student password is "devi"). Please check and try again.',
        };
      }
    } else {
      // Teacher or other staff
      const storedPass = DataService.getPassword(cleanId) || DataService.getPassword(found.email);
      if (storedPass && providedPass && storedPass !== providedPass) {
        return { success: false, message: 'Invalid password. Please check and try again.' };
      }
    }

    setUser(found);
    DataService.logActivity(found.role, 'User Sign In', `${found.name} (${found.email || found.studentId})`);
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
