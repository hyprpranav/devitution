import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { DataService } from '../../services/dataService';
import { ActiveTab } from '../layout/Sidebar';
import {
  Users,
  CalendarCheck,
  ClipboardList,
  Sparkles,
  BookOpen,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  ArrowRight,
  PlusCircle,
} from 'lucide-react';

interface TeacherDashboardProps {
  onNavigate: (tab: ActiveTab) => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { t, language } = useLanguage();

  const students = DataService.getStudents();
  const attendance = DataService.getAttendance();
  const tests = DataService.getTests();
  const submissions = DataService.getSubmissions();
  const assignments = DataService.getAssignments();

  const todayStr = new Date().toISOString().split('T')[0];
  const todayAttendance = attendance.filter((a) => a.date === todayStr);
  const presentCount = todayAttendance.filter((a) => a.status === 'present').length;
  const pendingSubs = submissions.filter((s) => s.status === 'pending_evaluation');

  return (
    <div className="space-y-6">
      {/* Teacher Welcome Banner */}
      <div className="p-6 bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="px-3 py-1 bg-white/10 text-emerald-200 text-xs font-semibold rounded-full uppercase tracking-wider border border-white/10">
            {language === 'ta' ? 'ஆசிரியர் பணித்தளம்' : 'Faculty Workstation'}
          </span>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
            {language === 'ta' ? `வணக்கம், ${user?.name?.split(',')[0]}!` : `Welcome back, ${user?.name?.split(',')[0]}!`}
          </h1>
          <p className="text-xs text-emerald-100/90 max-w-xl">
            {language === 'ta'
              ? 'உங்கள் பிரிவுகளின் வருகைப் பதிவு, தேர்வுகள் உருவாக்கம் மற்றும் விடைத்தாள் மதிப்பீடுகளை எளிதாக மேற்கொள்ளலாம்.'
              : 'Review your enrolled students, record arrival times, scan question papers with AI, and evaluate answers.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => onNavigate('attendance')}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl transition-all shadow-md"
          >
            <CalendarCheck className="w-4 h-4 text-emerald-600" />
            <span>{t('markAttendance')}</span>
          </button>
          <button
            onClick={() => onNavigate('aiExtractor')}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/40 rounded-xl transition-all shadow-md"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Question Scanner</span>
          </button>
          <button
            onClick={() => onNavigate('tests')}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-teal-900/80 hover:bg-teal-900 text-white border border-teal-500/40 rounded-xl transition-all shadow-md"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Test</span>
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigate('students')}
          className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">My Students</span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{students.length}</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Assigned Class 10 & 12</p>
        </div>

        <div
          onClick={() => onNavigate('attendance')}
          className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Present Today</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{presentCount}</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Morning & Evening Batches</p>
        </div>

        <div
          onClick={() => onNavigate('evaluate')}
          className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending Evaluation</span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 flex items-center justify-center">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{pendingSubs.length}</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Descriptive answers to grade</p>
        </div>

        <div
          onClick={() => onNavigate('tests')}
          className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Scheduled Tests</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{tests.length}</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Active examination windows</p>
        </div>
      </div>

      {/* Two Column Layout: Pending Submissions & Today's Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Answer Submissions to Grade */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Recent Submissions Requiring Evaluation
              </h3>
            </div>
            <button
              onClick={() => onNavigate('evaluate')}
              className="text-xs font-semibold text-emerald-600 hover:underline"
            >
              Grade All →
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {submissions.slice(0, 4).map((sub) => (
              <div key={sub.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{sub.studentName}</p>
                  <p className="text-[11px] text-slate-400">{sub.testTitle}</p>
                  <span className="text-[10px] text-slate-400 font-mono">Submitted: {sub.submittedAt}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">
                    {sub.score} / {sub.totalMarks}
                  </span>
                  <button
                    onClick={() => onNavigate('evaluate')}
                    className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold rounded-lg hover:bg-emerald-100"
                  >
                    Review
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Today's Teaching Schedule */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              Today's Teaching Batches & Sessions
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-900 dark:text-white block">
                  Morning Batch A – Class 10 Science
                </span>
                <span className="text-[11px] text-slate-400">
                  06:00 AM - 07:30 AM • Optics & Lens Ray Diagrams
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                Completed
              </span>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-900 dark:text-white block">
                  Evening Batch B – Class 12 Physics
                </span>
                <span className="text-[11px] text-slate-400">
                  05:30 PM - 07:30 PM • Gauss Law Applications & Numericals
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                Upcoming
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
