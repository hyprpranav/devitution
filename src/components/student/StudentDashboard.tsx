import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { DataService } from '../../services/dataService';
import { ActiveTab } from '../layout/Sidebar';
import { getEnrolledSubjectRecords } from '../../data/studentSubjectCatalog';
import {
  BookOpen,
  CalendarCheck,
  FileSpreadsheet,
  CheckSquare,
  Award,
  Sparkles,
  Clock,
  ArrowRight,
  TrendingUp,
  IdCard,
} from 'lucide-react';

interface StudentDashboardProps {
  onNavigate: (tab: ActiveTab) => void;
  onOpenIdCard: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  onNavigate,
  onOpenIdCard,
}) => {
  const { user } = useAuth();
  const { t, language } = useLanguage();

  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  );

  const subjects = getEnrolledSubjectRecords(student, DataService.getSubjects());

  const attendanceRecords = DataService.getAttendance().filter(
    (a) => a.studentId === student?.studentId
  );

  const totalClasses = attendanceRecords.length;
  const presentCount = attendanceRecords.filter((a) => a.status === 'present').length;
  const lateCount = attendanceRecords.filter((a) => a.status === 'late').length;
  const attendanceRate = totalClasses > 0 ? Math.round(((presentCount + lateCount * 0.5) / totalClasses) * 100) : 0;

  const submissions = DataService.getSubmissions().filter(
    (s) => s.studentId === student?.studentId
  );

  const totalScore = submissions.reduce((acc, curr) => acc + curr.score, 0);
  const totalPossible = submissions.reduce((acc, curr) => acc + curr.totalMarks, 0);
  const avgPercentage = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;

  const assignments = DataService.getAssignments().filter(
    (a) => a.studyingClass === student?.studyingClass
  );

  if (!student) {
    return <p role="alert" className="p-4 rounded-xl bg-amber-50 text-amber-800">Your Firebase student profile is not linked to this account. Contact the administrator.</p>;
  }

  return (
    <div className="space-y-6">
      {/* Student Welcome Banner */}
      <div className="p-6 bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="px-3 py-1 bg-white/10 text-indigo-200 text-xs font-semibold rounded-full uppercase tracking-wider border border-white/10">
            {language === 'ta' ? 'மாணவர் போர்ட்டல்' : 'Student Academic Portal'}
          </span>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
            {language === 'ta' ? `வணக்கம், ${student?.name}!` : `Welcome back, ${student?.name}!`}
          </h1>
          <p className="text-xs text-indigo-200/90 max-w-xl">
            {language === 'ta'
              ? `${student?.studyingClass} • ${student?.tuitionBatch} • உங்கள் பாடக்குறிப்புகள், ஆன்லைன் தேர்வுகள் மற்றும் வருகையை கண்காணிக்கலாம்.`
              : `${student?.studyingClass} • ${student?.tuitionBatch} • Track your enrolled subjects, attend scheduled tests, and submit daily assessments.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => onNavigate('tests')}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white text-indigo-900 hover:bg-indigo-50 rounded-xl transition-all shadow-md"
          >
            <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
            <span>Online Examinations</span>
          </button>
          <button
            onClick={onOpenIdCard}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-700/80 hover:bg-indigo-700 text-white border border-indigo-500/40 rounded-xl transition-all shadow-md"
          >
            <IdCard className="w-4 h-4" />
            <span>My Student ID Card</span>
          </button>
          <button
            onClick={() => onNavigate('aiAssistant')}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl transition-all shadow-md"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Study Assistant</span>
          </button>
        </div>
      </div>

      {/* Quick Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigate('attendance')}
          className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Attendance</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{attendanceRate}%</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {presentCount} Present • {lateCount} Late
          </p>
        </div>

        <div
          onClick={() => onNavigate('results')}
          className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Average Marks</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{avgPercentage}%</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Based on completed tests</p>
        </div>

        <div
          onClick={() => onNavigate('tests')}
          className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Tests Completed</span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{submissions.length}</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Online Exams Attended</p>
        </div>

        <div
          onClick={() => onNavigate('assignments')}
          className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Assignments</span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 flex items-center justify-center">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{assignments.length}</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Tasks & Daily Quizzes</p>
        </div>
      </div>

      {/* Two Column Layout: Enrolled Subjects & Upcoming Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Enrolled Subjects */}
        <div className="lg:col-span-2 p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                My Enrolled Subjects ({subjects.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigate('subjects')}
              className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
            >
              View All Notes →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {subjects.map((sub) => (
              <div
                key={sub.id}
                onClick={() => onNavigate('subjects')}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800 cursor-pointer transition-all space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono">
                    {sub.code}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {sub.chaptersCount} Chapters
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 dark:text-white text-xs leading-snug">
                  {sub.name}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                  {sub.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Examination Schedule */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              Upcoming Exams Calendar
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            {student?.upcomingExamDates?.map((ex, i) => (
              <div
                key={i}
                className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 space-y-1"
              >
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 dark:text-white">{ex.examName}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-600 text-white font-mono">
                    {ex.date}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Annual Board / Centre Preparation Assessment
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
