import React, { useState } from 'react';
import { StudentProfile, AttendanceStatus } from '../../types';
import { DataService } from '../../services/dataService';
import { useAuth } from '../../context/AuthContext';
import {
  CheckCircle2,
  Clock,
  X,
  ShieldCheck,
  User,
  School,
  Phone,
  Calendar,
  AlertCircle,
  Eye,
  Check,
} from 'lucide-react';

interface StudentQRVerificationModalProps {
  student: StudentProfile;
  onClose: () => void;
  onViewProfile?: (student: StudentProfile) => void;
  onAttendanceMarked?: () => void;
}

export const StudentQRVerificationModal: React.FC<StudentQRVerificationModalProps> = ({
  student,
  onClose,
  onViewProfile,
  onAttendanceMarked,
}) => {
  const { user, role } = useAuth();
  const settings = DataService.getSettings();

  const [markedStatus, setMarkedStatus] = useState<AttendanceStatus | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check if current user is Staff / Admin authorized to mark attendance
  const isAuthorizedStaff = user && (role === 'admin' || role === 'teacher');

  const handleMarkAttendance = async (status: AttendanceStatus) => {
    setIsSubmitting(true);
    const markedBy = user ? `${user.name} (${user.role === 'admin' ? 'Admin' : 'Teacher'})` : 'Faculty Mentor';
    try {
      const res = await DataService.markAttendanceViaQR(student.studentId, status, markedBy);
      setStatusMessage(res.message);
      if (res.success) {
        setMarkedStatus(status);
        onAttendanceMarked?.();
      }
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Attendance could not be saved to Firebase.');
      setMarkedStatus(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-800 text-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-300" />
            <div>
              <h3 className="font-bold text-sm tracking-wide uppercase">
                {isAuthorizedStaff ? 'Staff QR Attendance Terminal' : 'Official Student Verification Badge'}
              </h3>
              <p className="text-[11px] text-indigo-100">{settings.centreName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Student Badge Visual */}
        <div className="p-6 space-y-5">
          {/* Status Alert if attendance was just marked */}
          {statusMessage && (
            <div
              className={`p-3.5 rounded-2xl flex items-center gap-3 text-xs font-semibold animate-fade-in ${
                markedStatus === 'present'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                  : markedStatus === 'late'
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
              }`}
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Student Profile Card Header */}
          <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div className="relative">
              <img
                src={student.photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
                alt={student.name}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-indigo-500 shadow-md bg-white dark:bg-slate-900"
              />
              <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 bg-emerald-500 text-white text-[9px] font-bold rounded-md shadow-xs">
                VERIFIED
              </span>
            </div>

            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-bold rounded-lg border border-indigo-200 dark:border-indigo-800">
                  {student.studentId}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Class: {student.studyingClass}</span>
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white truncate">{student.name}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{student.schoolName}</p>
              {student.boardSyllabus && (
                <span className="inline-block text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  Board: {student.boardSyllabus} {student.groupSpecialization ? `• ${student.groupSpecialization}` : ''}
                </span>
              )}
            </div>
          </div>

          {/* Details Table */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Tuition Batch</span>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 truncate">{student.tuitionBatch}</p>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Academic Year</span>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{student.academicYear}</p>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Parent / Guardian</span>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 truncate">{student.parentName}</p>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Emergency Contact</span>
              <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {student.parentContact}
              </p>
            </div>
          </div>

          {/* Dual-Use Conditional Action Buttons */}
          {isAuthorizedStaff ? (
            /* ADMIN / TEACHER LOGGED IN: Action buttons to mark attendance or view profile */
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center">
                Staff Quick Actions for Today
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleMarkAttendance('present')}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold rounded-2xl transition-all shadow-md text-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Mark Present Today</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleMarkAttendance('late')}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-bold rounded-2xl transition-all shadow-md text-xs"
                >
                  <Clock className="w-4 h-4" />
                  <span>Mark Late Arrival</span>
                </button>
              </div>

              <div className="flex gap-2 pt-1">
                {onViewProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      onViewProfile(student);
                      onClose();
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold rounded-xl text-xs transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    <span>View Full Profile</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-3 py-2.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 font-medium rounded-xl text-xs transition-colors"
                >
                  Cancel / Close
                </button>
              </div>
            </div>
          ) : (
            /* PUBLIC / UNAUTHENTICATED VIEWER: Display details as verification badge, NO attendance buttons */
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 text-center">
              <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-900 text-indigo-800 dark:text-indigo-200 text-xs">
                <p className="font-semibold">Official Student of Devitution Academy</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  This identity credential is authenticated and active for academic session {student.academicYear}.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-2xl text-xs transition-colors shadow-sm"
              >
                Close / Continue to Academy Portal
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
