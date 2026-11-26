import React, { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { DataService } from '../../services/dataService';
import { ActiveTab } from '../layout/Sidebar';
import { RegistrationRequest } from '../../types';
import {
  Users,
  UserCheck,
  CalendarCheck,
  FileSpreadsheet,
  BookOpen,
  ClipboardCheck,
  TrendingUp,
  UserPlus,
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  IdCard,
  UserX,
  Check,
  X,
  Mail,
  Phone,
  School,
  Sparkles,
  Database,
  Download,
  Search,
  FileText,
  Shield,
  Layers,
} from 'lucide-react';

interface AdminDashboardProps {
  onNavigate: (tab: ActiveTab) => void;
  onOpenAddStudent: () => void;
  onOpenAddTeacher: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onNavigate,
  onOpenAddStudent,
  onOpenAddTeacher,
}) => {
  const { t, language } = useLanguage();

  const [requests, setRequests] = useState<RegistrationRequest[]>(() => DataService.getRegistrationRequests());
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [approvalError, setApprovalError] = useState<string | null>(null);
  const [approvingRequestId, setApprovingRequestId] = useState<string | null>(null);

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  const handleApproveRequest = async (id: string) => {
    setApprovingRequestId(id);
    setApprovalError(null);
    try {
      const res = await DataService.approveRegistrationRequest(id);
      if (res.success) {
        setActionNotice(res.message);
        setRequests(DataService.getRegistrationRequests());
        setTimeout(() => setActionNotice(null), 5000);
      } else {
        setApprovalError(res.message);
      }
    } catch (error) {
      setApprovalError(
        `Student admission was not approved because its Firebase save failed: ${
          error instanceof Error ? error.message : 'Unknown Firebase error.'
        }`
      );
    } finally {
      setApprovingRequestId(null);
    }
  };

  const handleRejectRequest = async (id: string) => {
    if (window.confirm('Reject this admission/staff registration request?')) {
      setApprovalError(null);
      try {
        await DataService.rejectRegistrationRequest(id);
        setRequests(DataService.getRegistrationRequests());
        setActionNotice('Registration request has been rejected.');
        setTimeout(() => setActionNotice(null), 4000);
      } catch (error) {
        setApprovalError(
          `The request was not rejected because Firebase returned an error: ${
            error instanceof Error ? error.message : 'Unknown Firebase error.'
          }`
        );
      }
    }
  };

  // Data Export States & Handlers
  const [exportClass, setExportClass] = useState<string>('ALL');
  const [exportSearch, setExportSearch] = useState<string>('');
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const downloadFile = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportStatus(`Downloaded: ${filename}`);
    setTimeout(() => setExportStatus(null), 4000);
  };

  const handleDownloadJSON = () => {
    const jsonStr = DataService.exportDatabaseJSON();
    const today = new Date().toISOString().split('T')[0];
    downloadFile(`Devitution_Complete_Database_Backup_${today}.json`, jsonStr, 'application/json');
  };

  const handleDownloadStudentsCSV = (targetClass: string) => {
    const csvStr = DataService.exportStudentsCSV(targetClass);
    const today = new Date().toISOString().split('T')[0];
    const label = targetClass === 'ALL' ? 'All_Students' : targetClass.replace(/\s+/g, '_');
    downloadFile(`Devitution_Students_${label}_${today}.csv`, csvStr, 'text/csv');
  };

  const handleDownloadAttendanceCSV = () => {
    const csvStr = DataService.exportAttendanceCSV();
    const today = new Date().toISOString().split('T')[0];
    downloadFile(`Devitution_Attendance_Registry_${today}.csv`, csvStr, 'text/csv');
  };

  const handleSearchAndDownloadCSV = () => {
    if (!exportSearch.trim()) {
      handleDownloadStudentsCSV('ALL');
      return;
    }
    const filtered = DataService.getStudents().filter(
      (s) =>
        s.name.toLowerCase().includes(exportSearch.toLowerCase()) ||
        s.studentId.toLowerCase().includes(exportSearch.toLowerCase()) ||
        s.schoolName.toLowerCase().includes(exportSearch.toLowerCase())
    );
    const headers = [
      'Student ID', 'Name', 'Class', 'Board', 'Group', 'Batch', 'School', 'Parent Phone', 'Email', 'Status'
    ];
    const rows = filtered.map((s) => [
      s.studentId,
      `"${s.name.replace(/"/g, '""')}"`,
      s.studyingClass,
      s.boardSyllabus || 'CBSE',
      `"${(s.groupSpecialization || '').replace(/"/g, '""')}"`,
      `"${s.tuitionBatch.replace(/"/g, '""')}"`,
      `"${s.schoolName.replace(/"/g, '""')}"`,
      s.parentContact,
      s.email,
      s.isActive ? 'Active' : 'Inactive',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadFile(`Devitution_Student_Search_${exportSearch.replace(/\s+/g, '_')}.csv`, csv, 'text/csv');
  };

  const students = DataService.getStudents();
  const teachers = DataService.getTeachers();
  const attendance = DataService.getAttendance();
  const tests = DataService.getTests();
  const subjects = DataService.getSubjects();
  const submissions = DataService.getSubmissions();
  const auditLogs = DataService.getAuditLogs().slice(0, 5);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayAttendance = attendance.filter((a) => a.date === todayStr);

  const presentCount = todayAttendance.filter((a) => a.status === 'present').length;
  const lateCount = todayAttendance.filter((a) => a.status === 'late').length;
  const absentCount = todayAttendance.filter((a) => a.status === 'absent').length;
  const totalMarked = todayAttendance.length;
  const attendanceRate = totalMarked > 0 ? Math.round(((presentCount + lateCount * 0.5) / totalMarked) * 100) : 0;

  const pendingEvaluations = submissions.filter((s) => s.status === 'pending_evaluation').length;

  const statCards = [
    {
      title: t('totalStudents'),
      value: students.length,
      subtitle: `${students.filter((s) => s.isActive).length} Active Enrolled`,
      icon: Users,
      color: 'from-blue-600 to-indigo-600',
      tab: 'students' as ActiveTab,
    },
    {
      title: t('totalTeachers'),
      value: teachers.length,
      subtitle: 'Faculty & Subject Mentors',
      icon: UserCheck,
      color: 'from-emerald-600 to-teal-600',
      tab: 'teachers' as ActiveTab,
    },
    {
      title: t('attendanceRate'),
      value: `${attendanceRate}%`,
      subtitle: `${presentCount} Present • ${lateCount} Late • ${absentCount} Absent`,
      icon: CalendarCheck,
      color: 'from-violet-600 to-purple-600',
      tab: 'attendance' as ActiveTab,
    },
    {
      title: t('activeTests'),
      value: tests.filter((t) => t.isPublished).length,
      subtitle: `${tests.length} Total Examinations`,
      icon: FileSpreadsheet,
      color: 'from-amber-600 to-orange-600',
      tab: 'tests' as ActiveTab,
    },
    {
      title: t('pendingGrading'),
      value: pendingEvaluations,
      subtitle: `${submissions.length} Total Submissions`,
      icon: ClipboardCheck,
      color: 'from-rose-600 to-pink-600',
      tab: 'evaluate' as ActiveTab,
    },
    {
      title: t('subjects'),
      value: subjects.length,
      subtitle: 'CBSE & State Board',
      icon: BookOpen,
      color: 'from-cyan-600 to-blue-600',
      tab: 'subjects' as ActiveTab,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-1">
          <span className="px-3 py-1 bg-white/10 text-indigo-200 text-xs font-semibold rounded-full uppercase tracking-wider border border-white/10">
            {language === 'ta' ? 'நிர்வாக கட்டுப்பாட்டு அறை' : 'Main Admin Control Centre'}
          </span>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
            {language === 'ta' ? 'வணக்கம், தலைமை நிர்வாகி!' : 'Welcome back, Principal Admin!'}
          </h1>
          <p className="text-xs text-indigo-200/90 max-w-xl">
            {language === 'ta'
              ? 'மையத்தின் மாணவர்கள், ஆசிரியர்கள், தினசரி வருகை மற்றும் தேர்வுகள் அனைத்தையும் ஒரே பார்வையில் கண்காணிக்கலாம்.'
              : 'Monitor academy students, faculty attendance, question papers, assessments, and academic performance in one unified system.'}
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="relative z-10 flex flex-wrap gap-2.5">
          <button
            onClick={onOpenAddStudent}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white text-indigo-900 hover:bg-indigo-50 rounded-xl transition-all shadow-md"
          >
            <UserPlus className="w-4 h-4 text-indigo-600" />
            <span>{t('addStudent')}</span>
          </button>
          <button
            onClick={onOpenAddTeacher}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-700/80 hover:bg-indigo-700 text-white border border-indigo-500/40 rounded-xl transition-all shadow-md"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t('addTeacher')}</span>
          </button>
          <button
            onClick={() => onNavigate('attendance')}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-700/80 hover:bg-indigo-700 text-white border border-indigo-500/40 rounded-xl transition-all shadow-md"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{t('markAttendance')}</span>
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              onClick={() => onNavigate(card.tab)}
              className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.title}
                </span>
                <div
                  className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${card.color} text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {card.value}
                </h3>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {card.subtitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Notice Toast */}
      {approvalError && (
        <div role="alert" className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl text-xs font-semibold text-rose-700 dark:text-rose-300">
          {approvalError}
        </div>
      )}
      {actionNotice && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-2xl flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300 animate-fade-in shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{actionNotice}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. ADMISSION & STAFF REGISTRATION APPROVAL QUEUE */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  {language === 'ta' ? 'மாணவர் மற்றும் ஆசிரியர் சேர்க்கை கோரிக்கைகள்' : 'Admission & Faculty Approval Queue'}
                </h3>
                {pendingRequests.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500 text-white animate-pulse">
                    {pendingRequests.length} Pending
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Self-service requests submitted by students &amp; teachers via the landing page waiting for your approval.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenAddStudent}
              className="flex items-center gap-1 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-xs font-semibold rounded-xl transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Direct Add Student</span>
            </button>
            <button
              onClick={onOpenAddTeacher}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 text-xs font-semibold rounded-xl transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Direct Add Staff</span>
            </button>
          </div>
        </div>

        {/* Requests List */}
        {pendingRequests.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 flex items-center justify-center">
                    {req.photo ? (
                      <img src={req.photo} alt={req.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-bold text-slate-400">
                        {req.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white text-sm">
                        {req.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          req.type === 'student'
                            ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                            : 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                        }`}
                      >
                        {req.type === 'student' ? req.studyingClass || 'Student' : 'Staff Applicant'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {req.schoolName && <span>School: {req.schoolName}</span>}
                      {req.parentName && <span>Parent: {req.parentName}</span>}
                      {req.phone && <span>Phone: {req.phone}</span>}
                      {req.email && <span>Email: {req.email}</span>}
                      {req.qualifications && <span>Specialization: {req.qualifications}</span>}
                      <span>Requested: {new Date(req.requestedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => handleRejectRequest(req.id)}
                    className="flex items-center gap-1 px-3 py-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl text-xs font-semibold transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>

                  <button
                    onClick={() => handleApproveRequest(req.id)}
                    disabled={approvingRequestId === req.id}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{approvingRequestId === req.id ? 'Saving...' : 'Approve & Enrol'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-slate-400 space-y-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
            <p className="font-semibold text-slate-600 dark:text-slate-300">
              No pending admission requests at this time
            </p>
            <p className="text-[11px]">
              When students or prospective staff apply on the landing page, their requests will appear here for one-click approval.
            </p>
          </div>
        )}
      </div>

      {/* Detailed Section: Attendance Today & Upcoming Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Summary */}
        <div className="lg:col-span-2 p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                {language === 'ta' ? 'இன்றைய வருகைப் பதிவு சுருக்கம்' : "Today's Attendance Overview"}
              </h3>
            </div>
            <button
              onClick={() => onNavigate('attendance')}
              className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
            >
              {language === 'ta' ? 'முழு பதிவு காண்க →' : 'View Full Attendance →'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 rounded-2xl text-center">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {t('present')}
              </span>
              <h4 className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-200 mt-1">
                {presentCount}
              </h4>
              <p className="text-[10px] text-emerald-600/80 mt-0.5">On-time</p>
            </div>
            <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 rounded-2xl text-center">
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                {t('late')}
              </span>
              <h4 className="text-2xl font-extrabold text-amber-800 dark:text-amber-200 mt-1">
                {lateCount}
              </h4>
              <p className="text-[10px] text-amber-600/80 mt-0.5">&gt; 15 mins</p>
            </div>
            <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-800/40 rounded-2xl text-center">
              <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                {t('absent')}
              </span>
              <h4 className="text-2xl font-extrabold text-rose-800 dark:text-rose-200 mt-1">
                {absentCount}
              </h4>
              <p className="text-[10px] text-rose-600/80 mt-0.5">Unexcused</p>
            </div>
          </div>

          {/* Quick List of students today */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3">
              {language === 'ta' ? 'அண்மைய வருகை பதிவுகள்' : 'Recent Check-ins Today'}
            </span>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {todayAttendance.length > 0 ? (
                todayAttendance.slice(0, 4).map((rec) => (
                  <div key={rec.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{rec.studentName}</p>
                      <span className="text-[11px] text-slate-400">
                        {rec.batch} • {rec.arrivalTime}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        rec.status === 'present'
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                          : rec.status === 'late'
                          ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                          : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-slate-400 text-xs py-3 text-center">
                  No attendance marked yet for today. Click "Mark Attendance" above.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right column: Audit Logs & Centre Shortcuts */}
        <div className="space-y-6">
          {/* Quick Shortcuts */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">
              {language === 'ta' ? 'விரைவு கருவிகள்' : 'Quick Admin Tools'}
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => onNavigate('aiExtractor')}
                className="p-3 bg-indigo-50/60 dark:bg-indigo-950/40 hover:bg-indigo-100/60 dark:hover:bg-indigo-900/60 border border-indigo-100 dark:border-indigo-900 rounded-xl font-medium text-indigo-700 dark:text-indigo-300 flex flex-col items-center gap-1.5 transition-colors"
              >
                <div className="p-1.5 bg-indigo-600 text-white rounded-lg">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
                <span>AI Paper Scanner</span>
              </button>
              <button
                onClick={() => onNavigate('students')}
                className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-700 dark:text-slate-300 flex flex-col items-center gap-1.5 transition-colors"
              >
                <div className="p-1.5 bg-slate-700 text-white rounded-lg">
                  <IdCard className="w-3.5 h-3.5" />
                </div>
                <span>Student ID Cards</span>
              </button>
            </div>
          </div>

          {/* Activity Logs */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                {language === 'ta' ? 'அண்மைய செயல்பாடுகள்' : 'System Activity Stream'}
              </h4>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {auditLogs.length > 0 ? (
                auditLogs.map((log) => (
                  <div key={log.id} className="py-2.5">
                    <div className="flex justify-between items-center text-[10px] text-slate-400">
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400 uppercase">
                        {log.actor}
                      </span>
                      <span>{log.timestamp}</span>
                    </div>
                    <p className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                      {log.action}: <span className="text-slate-500 dark:text-slate-400">{log.target}</span>
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-slate-400 text-xs py-2 text-center">No recent logs recorded.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Academy Data Export & Backup Centre */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Data Export & Academy Backup Centre
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Official export utilities for student lists by class, attendance logs, and full database backups
              </p>
            </div>
          </div>

          {exportStatus && (
            <div className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-semibold animate-fade-in flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>{exportStatus}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Card 1: Full System Backup */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold mb-1">
                <Shield className="w-4 h-4" />
                <span>Full Database Backup</span>
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                Complete JSON archive of all academy data including students, staff, attendance, questions, tests, and logs.
              </p>
            </div>
            <button
              onClick={handleDownloadJSON}
              className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Database JSON</span>
            </button>
          </div>

          {/* Card 2: Class 10 & 12 One-Click Exports */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold mb-1">
                <Layers className="w-4 h-4" />
                <span>Class Board Exports</span>
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                Direct one-click CSV downloads for board exam classes:
              </p>
            </div>
            <div className="space-y-1.5">
              <button
                onClick={() => handleDownloadStudentsCSV('Class 10')}
                className="w-full py-1.5 px-3 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium rounded-xl flex items-center justify-between transition-colors text-[11px]"
              >
                <span>Class 10 Students CSV</span>
                <Download className="w-3 h-3 text-indigo-500" />
              </button>
              <button
                onClick={() => handleDownloadStudentsCSV('Class 12')}
                className="w-full py-1.5 px-3 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium rounded-xl flex items-center justify-between transition-colors text-[11px]"
              >
                <span>Class 12 Students CSV</span>
                <Download className="w-3 h-3 text-indigo-500" />
              </button>
            </div>
          </div>

          {/* Card 3: Custom Class Filter CSV */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold mb-1">
                <FileText className="w-4 h-4" />
                <span>Export by Any Class</span>
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                Select any standard (Class 1 to 12) or export the entire active student roll:
              </p>
            </div>
            <div className="space-y-2">
              <select
                value={exportClass}
                onChange={(e) => setExportClass(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px]"
              >
                <option value="ALL">All Students ({students.length})</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
                  <option key={num} value={`Class ${num}`}>
                    Class {num}
                  </option>
                ))}
              </select>
              <button
                onClick={() => handleDownloadStudentsCSV(exportClass)}
                className="w-full py-2 px-3 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors text-[11px]"
              >
                <Download className="w-3 h-3" />
                <span>Download {exportClass === 'ALL' ? 'All' : exportClass} CSV</span>
              </button>
            </div>
          </div>

          {/* Card 4: Attendance & Search Export */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold mb-1">
                <Search className="w-4 h-4" />
                <span>Search & Attendance CSV</span>
              </div>
              <div className="space-y-1.5 mt-1">
                <input
                  type="text"
                  value={exportSearch}
                  onChange={(e) => setExportSearch(e.target.value)}
                  placeholder="Search name or DT001..."
                  className="w-full px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px]"
                />
                <button
                  onClick={handleSearchAndDownloadCSV}
                  className="w-full py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-semibold rounded-lg flex items-center justify-center gap-1 text-[11px] transition-colors"
                >
                  <Download className="w-3 h-3" />
                  <span>Export Search CSV</span>
                </button>
              </div>
            </div>

            <button
              onClick={handleDownloadAttendanceCSV}
              className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors text-[11px] shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Attendance Registry</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
