import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  CalendarCheck,
  BookOpen,
  FileQuestion,
  FileSpreadsheet,
  CheckSquare,
  Award,
  Sparkles,
  Bot,
  User,
  GraduationCap,
  ClipboardList,
} from 'lucide-react';

export type ActiveTab =
  | 'dashboard'
  | 'students'
  | 'teachers'
  | 'attendance'
  | 'subjects'
  | 'tests'
  | 'questionBank'
  | 'aiExtractor'
  | 'assignments'
  | 'evaluate'
  | 'results'
  | 'aiAssistant'
  | 'profile';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
}) => {
  const { role } = useAuth();
  const { t, language } = useLanguage();

  interface NavItem {
    id: ActiveTab;
    labelKey: any;
    labelFallback: string;
    labelTa: string;
    icon: any;
    badge?: string;
  }

  const getNavItems = (): NavItem[] => {
    if (role === 'admin') {
      return [
        { id: 'dashboard', labelKey: 'dashboard', labelFallback: 'Dashboard', labelTa: 'முகப்பு பலகை', icon: LayoutDashboard },
        { id: 'students', labelKey: 'students', labelFallback: 'Students', labelTa: 'மாணவர்கள்', icon: Users },
        { id: 'teachers', labelKey: 'teachers', labelFallback: 'Teachers / Staff', labelTa: 'ஆசிரியர்கள்', icon: UserCheck },
        { id: 'attendance', labelKey: 'attendance', labelFallback: 'Daily Attendance', labelTa: 'வருகைப் பதிவு', icon: CalendarCheck },
        { id: 'subjects', labelKey: 'subjects', labelFallback: 'Subjects & Materials', labelTa: 'பாடங்கள் & குறிப்புகள்', icon: BookOpen },
        { id: 'tests', labelKey: 'tests', labelFallback: 'Tests & Exams', labelTa: 'தேர்வுகள்', icon: FileSpreadsheet },
        { id: 'questionBank', labelKey: 'questionBank', labelFallback: 'Question Bank', labelTa: 'வினா வங்கி', icon: FileQuestion },
        { id: 'aiExtractor', labelKey: 'aiExtractor', labelFallback: 'AI Question Scanner', labelTa: 'AI வினா ஸ்கேனர்', icon: Sparkles, badge: 'AI' },
        { id: 'assignments', labelKey: 'assignments', labelFallback: 'Assignments', labelTa: 'ஒப்படைப்புகள்', icon: CheckSquare },
        { id: 'results', labelKey: 'results', labelFallback: 'Results & Analytics', labelTa: 'தேர்வு முடிவுகள்', icon: Award },
        { id: 'profile', labelKey: 'profile', labelFallback: 'My Profile', labelTa: 'என் சுயவிவரம்', icon: User },
      ];
    }

    if (role === 'teacher') {
      return [
        { id: 'dashboard', labelKey: 'dashboard', labelFallback: 'Dashboard', labelTa: 'முகப்பு பலகை', icon: LayoutDashboard },
        { id: 'attendance', labelKey: 'attendance', labelFallback: 'Mark Attendance', labelTa: 'வருகைப் பதிவு', icon: CalendarCheck },
        { id: 'students', labelKey: 'students', labelFallback: 'My Students', labelTa: 'என் மாணவர்கள்', icon: Users },
        { id: 'subjects', labelKey: 'subjects', labelFallback: 'Study Materials', labelTa: 'பாடக் குறிப்புகள்', icon: BookOpen },
        { id: 'aiExtractor', labelKey: 'aiExtractor', labelFallback: 'AI Paper Scanner', labelTa: 'AI வினா ஸ்கேனர்', icon: Sparkles, badge: 'AI' },
        { id: 'questionBank', labelKey: 'questionBank', labelFallback: 'Question Bank', labelTa: 'வினா வங்கி', icon: FileQuestion },
        { id: 'tests', labelKey: 'tests', labelFallback: 'Create Tests', labelTa: 'தேர்வுகள்', icon: FileSpreadsheet },
        { id: 'evaluate', labelKey: 'evaluate', labelFallback: 'Evaluate Submissions', labelTa: 'மதிப்பீடு செய்க', icon: ClipboardList, badge: 'New' },
        { id: 'assignments', labelKey: 'assignments', labelFallback: 'Assignments', labelTa: 'ஒப்படைப்புகள்', icon: CheckSquare },
        { id: 'results', labelKey: 'results', labelFallback: 'Student Performance', labelTa: 'செயல்திறன்', icon: Award },
        { id: 'profile', labelKey: 'profile', labelFallback: 'My Profile', labelTa: 'என் சுயவிவரம்', icon: User },
      ];
    }

    // Student Role
    return [
      { id: 'dashboard', labelKey: 'dashboard', labelFallback: 'Dashboard', labelTa: 'முகப்பு பலகை', icon: LayoutDashboard },
      { id: 'profile', labelKey: 'profile', labelFallback: 'My Profile & ID', labelTa: 'சுயவிவரம் & ID', icon: User },
      { id: 'attendance', labelKey: 'attendance', labelFallback: 'My Attendance', labelTa: 'என் வருகை', icon: CalendarCheck },
      { id: 'subjects', labelKey: 'subjects', labelFallback: 'My Subjects', labelTa: 'என் பாடங்கள்', icon: BookOpen },
      { id: 'tests', labelKey: 'tests', labelFallback: 'Online Examinations', labelTa: 'ஆன்லைன் தேர்வுகள்', icon: FileSpreadsheet },
      { id: 'assignments', labelKey: 'assignments', labelFallback: 'Daily Assessments', labelTa: 'தினசரி ஒப்படைப்புகள்', icon: CheckSquare },
      { id: 'results', labelKey: 'results', labelFallback: 'Report Card & Analytics', labelTa: 'மதிப்பெண் அறிக்கை', icon: Award },
      { id: 'aiAssistant', labelKey: 'aiAssistant', labelFallback: 'AI Study Assistant', labelTa: 'AI கற்றல் உதவியாளர்', icon: Bot, badge: 'AI' },
    ];
  };

  const navItems = getNavItems();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-16 bottom-0 left-0 z-30 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Navigation list */}
        <div className="flex-1 py-4 px-3 overflow-y-auto space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            const label = language === 'ta' ? item.labelTa : t(item.labelKey) || item.labelFallback;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-semibold shadow-xs border border-indigo-200/50 dark:border-indigo-800/60'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </div>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[9px] font-bold rounded-md bg-indigo-600 text-white shadow-xs">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 text-center">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-2">
            <GraduationCap className="w-4 h-4 text-indigo-500" />
            <span>Devitution Platform v2.0</span>
          </div>
        </div>
      </aside>
    </>
  );
};
