import React from 'react';
import { StudentProfile } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';
import { DataService } from '../../services/dataService';
import { PDFUtils } from '../../utils/pdfGenerator';
import { Printer, X, ShieldCheck, Phone, Mail, MapPin, School, Calendar, BookOpen } from 'lucide-react';

interface StudentIDCardProps {
  student: StudentProfile;
  onClose: () => void;
}

export const StudentIDCard: React.FC<StudentIDCardProps> = ({ student, onClose }) => {
  const { t, language } = useLanguage();
  const settings = DataService.getSettings();

  const handlePrint = () => {
    PDFUtils.printElement('student-id-card-print');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-semibold text-slate-800 dark:text-slate-100">
              {language === 'ta' ? 'மாணவர் அடையாள அட்டை' : 'Student Identity Card'}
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

        {/* Printable Card Area */}
        <div className="p-6 flex justify-center bg-slate-100 dark:bg-slate-950/80">
          <div
            id="student-id-card-print"
            className="w-full max-w-md bg-white dark:bg-slate-900 border-2 border-indigo-500/30 rounded-2xl shadow-xl overflow-hidden text-slate-800 dark:text-slate-100 font-sans"
            style={{ minHeight: '440px' }}
          >
            {/* Top Banner */}
            <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-800 p-4 text-white text-center relative overflow-hidden">
              <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />
              <div className="flex items-center justify-center gap-2 mb-1">
                <div className="w-7 h-7 bg-white/20 rounded-lg flex items-center justify-center font-bold text-sm tracking-wider">
                  D
                </div>
                <h4 className="font-bold text-base tracking-wide uppercase">{settings.centreName}</h4>
              </div>
              <p className="text-xs text-indigo-100 font-light tracking-wider">{settings.centreTagline}</p>
              <span className="inline-block mt-1 px-2.5 py-0.5 bg-indigo-500/40 text-[10px] font-semibold tracking-wider rounded-full uppercase border border-indigo-300/30">
                Official Student Identity Card • {student.academicYear}
              </span>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              <div className="flex gap-4 items-start">
                {/* Photo & ID Badge */}
                <div className="flex flex-col items-center">
                  <div className="w-24 h-28 rounded-xl overflow-hidden border-2 border-indigo-400 shadow-md bg-slate-100 dark:bg-slate-800">
                    <img
                      src={student.photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
                      alt={student.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-2 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-semibold">Admission ID</span>
                    <p className="font-mono font-bold text-xs text-indigo-600 dark:text-indigo-400">
                      {student.studentId}
                    </p>
                  </div>
                </div>

                {/* Main Details */}
                <div className="flex-1 space-y-2 text-xs">
                  <div>
                    <h5 className="font-bold text-base text-slate-900 dark:text-white leading-tight">
                      {student.name}
                    </h5>
                    <p className="text-indigo-600 dark:text-indigo-400 font-semibold text-xs mt-0.5">
                      {student.studyingClass}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{student.schoolName}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>DOB: {student.dob} ({student.gender})</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{student.tuitionBatch}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Parent: {student.parentContact}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Details & QR simulation */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px]">
                <div>
                  <p className="text-slate-500 text-[10px]">Residential Address</p>
                  <p className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[240px]">
                    {student.residentialAddress}
                  </p>
                </div>

                {/* Simulated QR Code for Attendance Scanner */}
                <div className="flex flex-col items-center">
                  <div className="p-1 bg-white border border-slate-300 rounded shadow-xs">
                    <svg className="w-12 h-12 text-slate-900" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M2 2h8v8H2V2zm2 2v4h4V4H4zm10-2h8v8h-8V2zm2 2v4h4V4h-4zM2 14h8v8H2v-8zm2 2v4h4v-4H4zm13-2h2v2h-2v-2zm3 0h2v2h-2v-2zm-3 3h2v2h-2v-2zm3 3h2v2h-2v-2zm-3 2h2v2h-2v-2zm-2-5h2v2h-2v-2z" />
                    </svg>
                  </div>
                  <span className="text-[8px] text-slate-400 mt-0.5 uppercase tracking-tighter">Scan for In/Out</span>
                </div>
              </div>

              {/* Card Footer Signature */}
              <div className="pt-2 flex justify-between items-end text-[9px] text-slate-400 border-t border-dashed border-slate-200 dark:border-slate-800">
                <span>Centre Contact: {settings.phone}</span>
                <span className="font-semibold text-slate-600 dark:text-slate-400 text-right">
                  Authorized Signatory
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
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
            {t('print')} / PDF
          </button>
        </div>
      </div>
    </div>
  );
};
