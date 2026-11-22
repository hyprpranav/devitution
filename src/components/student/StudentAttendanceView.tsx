import React, { useState } from 'react';
import { DataService } from '../../services/dataService';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Calendar,
  Filter,
} from 'lucide-react';

export const StudentAttendanceView: React.FC = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();

  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  ) || DataService.getStudents()[0];

  const allAttendance = DataService.getAttendance();
  const studentAttendance = allAttendance.filter(
    (a) => a.studentId === student?.studentId || a.studentName === student?.name
  );

  const totalClasses = studentAttendance.length;
  const presentCount = studentAttendance.filter((a) => a.status === 'present').length;
  const lateCount = studentAttendance.filter((a) => a.status === 'late').length;
  const absentCount = studentAttendance.filter((a) => a.status === 'absent').length;
  const attendanceRate = totalClasses > 0 ? Math.round(((presentCount + lateCount * 0.5) / totalClasses) * 100) : 95;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          {language === 'ta' ? 'என் வருகைப் பதிவு வரலாறு' : 'My Attendance & Regularity Record'}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {language === 'ta'
            ? 'தினசரி வருகை நிலை, வந்த நேரம், தாமதங்கள் மற்றும் மாதாந்திர வருகை சதவீதம்'
            : 'Track your daily arrival times, class attendance regularity, and monthly percentage.'}
        </p>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs text-center">
          <span className="text-xs font-medium text-slate-500">Overall Regularity</span>
          <h3 className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
            {attendanceRate}%
          </h3>
          <p className="text-[10px] text-slate-400 mt-0.5">{totalClasses} Total Sessions</p>
        </div>

        <div className="p-5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 rounded-2xl text-center">
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Present</span>
          <h3 className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-200 mt-1">
            {presentCount}
          </h3>
          <p className="text-[10px] text-emerald-600/80 mt-0.5">On time check-ins</p>
        </div>

        <div className="p-5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-2xl text-center">
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">Late Arrivals</span>
          <h3 className="text-2xl font-extrabold text-amber-800 dark:text-amber-200 mt-1">
            {lateCount}
          </h3>
          <p className="text-[10px] text-amber-600/80 mt-0.5">&gt; 15 mins delay</p>
        </div>

        <div className="p-5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 rounded-2xl text-center">
          <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">Absent</span>
          <h3 className="text-2xl font-extrabold text-rose-800 dark:text-rose-200 mt-1">
            {absentCount}
          </h3>
          <p className="text-[10px] text-rose-600/80 mt-0.5">Leave / Unexcused</p>
        </div>
      </div>

      {/* Attendance History Table */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <CalendarCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">
            Session-wise Attendance Log
          </h3>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Tuition Batch</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Arrival Time</th>
                  <th className="py-3 px-4">Departure Time</th>
                  <th className="py-3 px-4">Remarks</th>
                  <th className="py-3 px-4">Verified By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {studentAttendance.length > 0 ? (
                  studentAttendance.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-3.5 px-4 font-mono font-medium">{rec.date}</td>
                      <td className="py-3.5 px-4 text-slate-500">{rec.batch}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            rec.status === 'present'
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              : rec.status === 'late'
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                              : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold">{rec.arrivalTime}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-400">{rec.departureTime || '-'}</td>
                      <td className="py-3.5 px-4 text-slate-500 italic">{rec.remarks || '-'}</td>
                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">{rec.markedBy}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No attendance marked yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
