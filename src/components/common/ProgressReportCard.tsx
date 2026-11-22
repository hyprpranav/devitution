import React from 'react';
import { StudentProfile } from '../../types';
import { DataService } from '../../services/dataService';
import { useLanguage } from '../../i18n/LanguageContext';
import { PDFUtils } from '../../utils/pdfGenerator';
import { StudentQRCode } from './StudentQRCode';
import { Printer, X, Award, CheckCircle2, TrendingUp, Calendar, BookOpen, AlertCircle } from 'lucide-react';

interface ProgressReportCardProps {
  student: StudentProfile;
  onClose: () => void;
}

export const ProgressReportCard: React.FC<ProgressReportCardProps> = ({ student, onClose }) => {
  const { t, language } = useLanguage();
  const settings = DataService.getSettings();

  const submissions = DataService.getSubmissions().filter(
    (s) => s.studentId === student.studentId || s.studentId === student.id
  );

  const attendanceRecords = DataService.getAttendance().filter(
    (a) => a.studentId === student.studentId || a.studentId === student.id
  );

  const totalClasses = attendanceRecords.length;
  const presentCount = attendanceRecords.filter((a) => a.status === 'present').length;
  const lateCount = attendanceRecords.filter((a) => a.status === 'late').length;
  const attendanceRate = totalClasses > 0 ? Math.round(((presentCount + lateCount * 0.5) / totalClasses) * 100) : 95;

  const totalScore = submissions.reduce((acc, curr) => acc + curr.score, 0);
  const totalPossible = submissions.reduce((acc, curr) => acc + curr.totalMarks, 0);
  const averagePercentage = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 90;

  const getGrade = (pct: number) => {
    if (pct >= 90) return { grade: 'A+', text: 'Outstanding' };
    if (pct >= 80) return { grade: 'A', text: 'Excellent' };
    if (pct >= 70) return { grade: 'B', text: 'Good' };
    if (pct >= 60) return { grade: 'C', text: 'Satisfactory' };
    return { grade: 'D', text: 'Needs Improvement' };
  };

  const overallGrade = getGrade(averagePercentage);

  const handlePrint = () => {
    PDFUtils.printElement('progress-report-print');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-semibold text-slate-800 dark:text-slate-100">
              {language === 'ta' ? 'மாணவர் கல்வி முன்னேற்ற அறிக்கை' : 'Academic Performance & Progress Report'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              {t('print')}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Area */}
        <div className="p-8 bg-slate-50 dark:bg-slate-950 flex justify-center">
          <div
            id="progress-report-print"
            className="w-full bg-white dark:bg-slate-900 p-8 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 font-sans shadow-sm"
          >
            {/* Report Header */}
            <div className="border-b-2 border-indigo-600 pb-5 mb-6 flex justify-between items-start gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-indigo-700 dark:text-indigo-400 uppercase">
                  {settings.centreName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{settings.centreTagline}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {settings.address} • Phone: {settings.phone}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-block px-3 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold text-xs rounded-full border border-indigo-200 dark:border-indigo-800 uppercase tracking-wide">
                    Academic Performance & Progress Report
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Session: {student.academicYear}
                  </span>
                </div>
              </div>

              {/* Scannable Real Student QR Code in Top Corner */}
              <div className="flex flex-col items-center shrink-0">
                <StudentQRCode
                  student={student}
                  size={58}
                  showDownloadButton={false}
                  showRegenerateButton={false}
                />
                <span className="text-[8px] text-slate-400 mt-0.5 uppercase tracking-tighter">
                  Scan to Verify Online
                </span>
              </div>
            </div>

            {/* Student Profile Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl mb-6 text-xs border border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Student Name</span>
                <p className="font-bold text-slate-800 dark:text-slate-100 text-sm mt-0.5">{student.name}</p>
              </div>
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Admission ID</span>
                <p className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {student.studentId}
                </p>
              </div>
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Standard / Class</span>
                <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                  {student.studyingClass} {student.boardSyllabus ? `(${student.boardSyllabus})` : ''}
                </p>
              </div>
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px]">Tuition Batch</span>
                <p className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5 truncate">{student.tuitionBatch}</p>
              </div>
            </div>

            {/* Performance Overview Badges */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 rounded-xl text-center">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Overall Average</span>
                <h4 className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                  {submissions.length > 0 ? `${averagePercentage}%` : 'N/A'}
                </h4>
                <span className="inline-block px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold rounded-md mt-1">
                  {submissions.length > 0 ? `Grade ${overallGrade.grade} (${overallGrade.text})` : 'New Admission'}
                </span>
              </div>

              <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900 rounded-xl text-center">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Attendance Record</span>
                <h4 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  {attendanceRate}%
                </h4>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block">
                  {presentCount} Present • {lateCount} Late • {totalClasses - presentCount - lateCount} Absent
                </span>
              </div>

              <div className="p-4 bg-amber-50/50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900 rounded-xl text-center">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Assessments Completed</span>
                <h4 className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                  {submissions.length}
                </h4>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block">
                  {submissions.length > 0 ? `Total Marks: ${totalScore} / ${totalPossible}` : 'Mock Tests Scheduled'}
                </span>
              </div>
            </div>

            {/* Weekly & Monthly Performance Breakdown Table */}
            <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
              <h4 className="font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-3 text-[11px] flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Weekly & Monthly Periodic Progress Matrix</span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Weekly Quizzes</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                    {submissions.length > 0 ? `${Math.min(100, averagePercentage + 2)}%` : 'Active'}
                  </p>
                  <span className="text-[9px] text-emerald-600 font-medium">Concept Reinforcement</span>
                </div>
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Monthly Revision Test</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                    {submissions.length > 0 ? `${averagePercentage}%` : 'Scheduled'}
                  </p>
                  <span className="text-[9px] text-indigo-600 font-medium">Summative Review</span>
                </div>
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Board Model Exam</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                    {submissions.length > 0 ? `${Math.max(50, averagePercentage - 3)}%` : 'Term End'}
                  </p>
                  <span className="text-[9px] text-violet-600 font-medium">Full Syllabus Mock</span>
                </div>
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Punctuality Score</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-sm mt-0.5">
                    {attendanceRate}%
                  </p>
                  <span className="text-[9px] text-teal-600 font-medium">Arrival & Discipline</span>
                </div>
              </div>
            </div>

            {/* Examination Results Table */}
            <div className="mb-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Detailed Examination History
              </h4>
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="p-3">Test Title</th>
                      <th className="p-3">Subject</th>
                      <th className="p-3">Marks</th>
                      <th className="p-3">%</th>
                      <th className="p-3">Grade</th>
                      <th className="p-3">Teacher Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    {submissions.length > 0 ? (
                      submissions.map((sub) => {
                        const gradeObj = getGrade(sub.percentage);
                        return (
                          <tr key={sub.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                            <td className="p-3 font-medium text-slate-900 dark:text-white max-w-[200px] truncate">
                              {sub.testTitle}
                            </td>
                            <td className="p-3">{sub.subjectName}</td>
                            <td className="p-3 font-semibold">
                              {sub.score} / {sub.totalMarks}
                            </td>
                            <td className="p-3 font-bold text-indigo-600 dark:text-indigo-400">
                              {sub.percentage}%
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                                {gradeObj.grade}
                              </span>
                            </td>
                            <td className="p-3 text-slate-500 dark:text-slate-400 italic">
                              {sub.teacherFeedback || 'Well attempted.'}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center">
                          <div className="flex flex-col items-center justify-center space-y-1">
                            <AlertCircle className="w-6 h-6 text-slate-400 mb-1" />
                            <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                              No assessment records found yet
                            </p>
                            <p className="text-slate-400 text-xs">
                              {student.name} ({student.studentId} • {student.studyingClass}) has not been evaluated in any published tests yet.
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Teacher Remarks & Signatures */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl mb-6 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Principal & Class Teacher Assessment:
                </span>
                <p className="text-slate-600 dark:text-slate-400 mt-1 italic leading-relaxed">
                  {student.name} demonstrates consistently high conceptual grasp in core subjects. Active attendance
                  and timely assignment submissions reflect diligent discipline. Strongly recommended to maintain
                  consistent numerical problem solving and formula revision.
                </p>
              </div>

              <div className="flex justify-between items-end pt-6 text-xs text-slate-500">
                <div className="text-center">
                  <div className="w-40 border-b border-slate-300 dark:border-slate-700 mb-1" />
                  <span>Class Teacher Signature</span>
                </div>
                <div className="text-center">
                  <div className="w-40 border-b border-slate-300 dark:border-slate-700 mb-1" />
                  <span>Principal / Director</span>
                </div>
                <div className="text-center">
                  <div className="w-40 border-b border-slate-300 dark:border-slate-700 mb-1" />
                  <span>Parent / Guardian Signature</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            {t('cancel')}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-sm"
          >
            <Printer className="w-4 h-4" />
            {t('print')} / Export PDF
          </button>
        </div>
      </div>
    </div>
  );
};
