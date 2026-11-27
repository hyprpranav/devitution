import React, { useState } from 'react';
import { StudentProfile, TestSubmission } from '../../types';
import { DataService } from '../../services/dataService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { ProgressReportCard } from '../common/ProgressReportCard';
import {
  Award,
  TrendingUp,
  FileSpreadsheet,
  CheckCircle2,
  CalendarCheck,
  Printer,
  BarChart3,
} from 'lucide-react';

export const StudentPerformance: React.FC = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  );

  const submissions = DataService.getSubmissions().filter(
    (s) => s.studentId === student?.studentId
  );

  const [showReportCardModal, setShowReportCardModal] = useState(false);

  const totalScore = submissions.reduce((acc, curr) => acc + curr.score, 0);
  const totalPossible = submissions.reduce((acc, curr) => acc + curr.totalMarks, 0);
  const avgPercentage = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;

  const highestScore = submissions.reduce((max, curr) => Math.max(max, curr.score), 0);

  const attendanceRecords = DataService.getAttendance().filter(
    (a) => a.studentId === student?.studentId
  );
  const presentCount = attendanceRecords.filter((a) => a.status === 'present').length;
  const attendanceRate = attendanceRecords.length > 0
    ? Math.round((presentCount / attendanceRecords.length) * 100)
    : 0;

  if (!student) {
    return <p role="alert" className="p-4 rounded-xl bg-amber-50 text-amber-800">Your Firebase student profile is not linked to this account. Contact the administrator.</p>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'கல்வி முன்னேற்றம் & தேர்வு முடிவுகள்' : 'Academic Performance & Results Analytics'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'உங்கள் தேர்வு மதிப்பெண்கள், சராசரி, தரவரிசை மற்றும் பதிவிறக்கம் செய்யக்கூடிய அறிக்கை அட்டை'
              : 'Individual examination analytics, subject progression, and downloadable official progress report card.'}
          </p>
        </div>

        <button
          onClick={() => setShowReportCardModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Download Progress Card (PDF)</span>
        </button>
      </div>

      {/* Analytics Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <span className="text-xs font-medium text-slate-500">Average Percentage</span>
          <h3 className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-2">
            {avgPercentage}%
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Based on completed tests</p>
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <span className="text-xs font-medium text-slate-500">Tests Attended</span>
          <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {submissions.length}
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Total online assessments</p>
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <span className="text-xs font-medium text-slate-500">Highest Score</span>
          <h3 className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">
            {highestScore} Marks
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Peak assessment result</p>
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
          <span className="text-xs font-medium text-slate-500">Attendance Ratio</span>
          <h3 className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-2">
            {attendanceRate}%
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Session regularity</p>
        </div>
      </div>

      {/* Test Results Table */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">
            Detailed Examination Results History
          </h3>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Test Name</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Submitted Date</th>
                  <th className="py-3 px-4">Score Awarded</th>
                  <th className="py-3 px-4">Percentage</th>
                  <th className="py-3 px-4">Administrator Evaluation Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {submissions.length > 0 ? (
                  submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                        {sub.testTitle}
                      </td>
                      <td className="py-3.5 px-4">{sub.subjectName}</td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">{sub.submittedAt}</td>
                      <td className="py-3.5 px-4 font-extrabold text-indigo-600 dark:text-indigo-400">
                        {sub.score} / {sub.totalMarks}
                      </td>
                      <td className="py-3.5 px-4 font-bold">
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                          {sub.percentage}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 italic">
                        {sub.teacherFeedback || 'Verified by Administrator.'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No examination results published yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Progress Report Card Modal */}
      {showReportCardModal && student && (
        <ProgressReportCard
          student={student}
          onClose={() => setShowReportCardModal(false)}
        />
      )}
    </div>
  );
};
