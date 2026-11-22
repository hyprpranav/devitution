import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { DataService } from '../../services/dataService';
import {
  GraduationCap,
  Sun,
  Moon,
  Globe,
  Bell,
  User as UserIcon,
  LogOut,
  KeyRound,
  Shield,
  BookOpen,
  UserCheck,
  Menu,
  IdCard,
} from 'lucide-react';
import { UserRole } from '../../types';

interface NavbarProps {
  onToggleSidebar: () => void;
  onOpenNotifications: () => void;
  onOpenChangePassword: () => void;
  onOpenIdCard?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleSidebar,
  onOpenNotifications,
  onOpenChangePassword,
  onOpenIdCard,
}) => {
  const { user, role, switchRole, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  const notifications = DataService.getNotifications();
  const unreadCount = notifications.filter(
    (n) => (n.targetRole === 'all' || n.targetRole === role) && !n.isRead
  ).length;

  const roleConfig: Record<UserRole, { labelEn: string; labelTa: string; color: string; icon: any }> = {
    admin: { labelEn: 'Admin', labelTa: 'நிர்வாகி', color: 'bg-indigo-600 text-white', icon: Shield },
    teacher: { labelEn: 'Teacher', labelTa: 'ஆசிரியர்', color: 'bg-emerald-600 text-white', icon: BookOpen },
    student: { labelEn: 'Student', labelTa: 'மாணவர்', color: 'bg-blue-600 text-white', icon: UserCheck },
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="flex items-center justify-between px-4 lg:px-6 h-16">
        {/* Left: Mobile Toggle & Brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg lg:hidden hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-indigo-600 to-indigo-800 dark:from-indigo-400 dark:to-indigo-300 bg-clip-text text-transparent">
                  Devitution
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/50 dark:border-indigo-800/50">
                  LMS & Smart Centre
                </span>
              </div>
              <p className="hidden md:block text-[10px] text-slate-400 leading-none">
                {language === 'ta' ? 'ஸ்மார்ட் டியூஷன் மேலாண்மை தளம்' : 'Smart Tuition Centre Platform'}
              </p>
            </div>
          </div>
        </div>

        {/* Center: Quick Demo Role Switcher */}
        <div className="hidden md:flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
          <span className="text-[11px] font-semibold text-slate-400 px-2 uppercase tracking-wider">
            {language === 'ta' ? 'பங்கு' : 'Role'}:
          </span>
          {(['admin', 'teacher', 'student'] as UserRole[]).map((r) => {
            const isCurrent = role === r;
            const Icon = roleConfig[r].icon;
            return (
              <button
                key={r}
                onClick={() => switchRole(r)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                  isCurrent
                    ? `${roleConfig[r].color} shadow-xs font-semibold`
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{language === 'ta' ? roleConfig[r].labelTa : roleConfig[r].labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Controls & Profile */}
        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors"
            title="Switch Language"
          >
            <Globe className="w-3.5 h-3.5 text-indigo-500" />
            <span>{language === 'en' ? 'தமிழ்' : 'English'}</span>
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            title={theme === 'dark' ? t('lightMode') : t('darkMode')}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notifications */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            title={t('notifications')}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center w-4 h-4 text-[10px] font-bold text-white bg-indigo-600 rounded-full animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {/* User Profile Dropdown */}
          <div className="relative">
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-800">
                {user?.photoUrl ? (
                  <img src={user.photoUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-xs text-indigo-600 dark:text-indigo-400">
                    {user?.name?.charAt(0) || 'U'}
                  </div>
                )}
              </div>
              <div className="hidden xl:block text-left">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                  {user?.name?.split(' ')[0]}
                </p>
                <p className="text-[10px] text-slate-400 capitalize">
                  {language === 'ta' ? roleConfig[role]?.labelTa : roleConfig[role]?.labelEn}
                </p>
              </div>
            </button>

            {profileDropdownOpen && (
              <div
                className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl py-2 z-50 animate-fade-in text-xs"
                onClick={() => setProfileDropdownOpen(false)}
              >
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">{user?.name}</p>
                  <p className="text-slate-400 text-[11px] truncate">{user?.email}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                    {language === 'ta' ? roleConfig[role]?.labelTa : roleConfig[role]?.labelEn}
                  </span>
                </div>

                {role === 'student' && onOpenIdCard && (
                  <button
                    onClick={onOpenIdCard}
                    className="w-full px-4 py-2 text-left flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                  >
                    <IdCard className="w-4 h-4 text-indigo-500" />
                    <span>{t('idCard')}</span>
                  </button>
                )}

                <button
                  onClick={onOpenChangePassword}
                  className="w-full px-4 py-2 text-left flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  <KeyRound className="w-4 h-4 text-slate-400" />
                  <span>{t('changePassword')}</span>
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <button
                  onClick={logout}
                  className="w-full px-4 py-2 text-left flex items-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t('logout')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
