import React, { useState } from 'react';
import { DataService } from '../../services/dataService';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { StudentIDCard } from '../common/StudentIDCard';
import {
  IdCard,
  KeyRound,
  Pencil,
} from 'lucide-react';
import { StudentProfileEditor } from './StudentProfileEditor';

interface StudentProfileViewProps {
  onOpenChangePassword: () => void;
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  onOpenChangePassword,
}) => {
  const { user } = useAuth();
  const { t, language } = useLanguage();

  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  );

  const subjects = DataService.getSubjects();
  const [showIdCard, setShowIdCard] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  if (!student) {
    return <p role="alert" className="p-4 rounded-xl bg-amber-50 text-amber-800">Your Firebase student profile is not linked to this account. Contact the administrator.</p>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'என் சுயவிவரம் & மாணவர் அடையாள அட்டை' : 'My Student Profile & Official ID Card'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'உங்கள் சேர்க்கை விவரங்கள், பதிவு செய்த பாடங்கள் மற்றும் அடையாள அட்டை'
              : 'Complete academic admission records, enrolled subjects, and printable identity card.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsEditOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Pencil className="h-3.5 w-3.5 text-indigo-500" />
            <span>{language === 'ta' ? 'சுயவிவரத்தைத் திருத்து' : 'Edit Profile'}</span>
          </button>
          <button
            onClick={() => setShowIdCard(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
          >
            <IdCard className="w-4 h-4" />
            <span>{t('idCard')}</span>
          </button>
          <button
            onClick={onOpenChangePassword}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50"
          >
            <KeyRound className="w-3.5 h-3.5 text-slate-400" />
            <span>{t('changePassword')}</span>
          </button>
        </div>
      </div>

      {/* Main Profile Grid */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-6 text-xs">
        {/* Top Info Banner */}
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
          <img
            src={student.photo}
            alt={student.name}
            className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-500 shadow-md"
          />
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{student.name}</h3>
            <p className="font-mono font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
              {student.studentId} • {student.studyingClass}
            </p>
            <p className="text-slate-400 text-[11px] mt-0.5">{student.schoolName}</p>
          </div>
        </div>

        {/* 18-Detail Information Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Date of Birth</span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{student.dob}</p>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Gender</span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{student.gender}</p>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Academic Year</span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{student.academicYear}</p>
          </div>

          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Parent / Guardian Name</span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{student.parentName}</p>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Parent Contact Phone</span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{student.parentContact}</p>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Student Contact Phone</span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{student.studentContact}</p>
          </div>

          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Email Address</span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{student.email}</p>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Admission Date</span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{student.admissionDate}</p>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Tuition Batch</span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 truncate">{student.tuitionBatch}</p>
          </div>

          <div className="col-span-full">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Residential Address</span>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{student.residentialAddress}</p>
          </div>

          <div className="col-span-full">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Enrolled Subjects</span>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {student.enrolledSubjects.map((subId) => {
                const sub = subjects.find((s) => s.id === subId);
                return (
                  <span
                    key={subId}
                    className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold rounded-lg border border-indigo-200 dark:border-indigo-800"
                  >
                    {sub?.name || subId}
                  </span>
                );
              })}
            </div>
          </div>

          {student.additionalInfo && (
            <div className="col-span-full">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Additional Aspirations & Focus Areas</span>
              <p className="text-slate-600 dark:text-slate-300 italic mt-0.5">{student.additionalInfo}</p>
            </div>
          )}
        </div>
      </div>

      {/* ID Card Modal */}
      {showIdCard && (
        <StudentIDCard student={student} onClose={() => setShowIdCard(false)} />
      )}
      {isEditOpen && (
        <StudentProfileEditor student={student} onClose={() => setIsEditOpen(false)} />
      )}
    </div>
  );
};
