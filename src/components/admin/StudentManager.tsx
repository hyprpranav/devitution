import React, { useState } from 'react';
import { StudentProfile } from '../../types';
import { DataService } from '../../services/dataService';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../services/firebase';
import {
  getStudentSubjectGroups,
  getStudentSubjectOptions,
  isHigherSecondaryClass,
  isTamilNaduHigherSecondary,
} from '../../data/studentSubjectCatalog';
import { useLanguage } from '../../i18n/LanguageContext';
import { PDFUtils } from '../../utils/pdfGenerator';
import { StudentIDCard } from '../common/StudentIDCard';
import { ProgressReportCard } from '../common/ProgressReportCard';
import { PhotoUploadInput } from '../common/PhotoUploadInput';
import { StudentQRCode } from '../common/StudentQRCode';
import { QRCameraScannerModal } from '../common/QRCameraScannerModal';
import { StudentQRVerificationModal } from '../common/StudentQRVerificationModal';
import {
  UserPlus,
  Search,
  Filter,
  IdCard,
  Award,
  Edit2,
  Trash2,
  Download,
  Upload,
  CheckCircle,
  XCircle,
  X,
  Plus,
  Eye,
  School,
  Calendar,
  Phone,
  Mail,
  MapPin,
  BookOpen,
  Scan,
  QrCode,
  RefreshCw,
  Camera,
} from 'lucide-react';

interface StudentManagerProps {
  onOpenAddModal?: () => void;
}

const getCloudErrorMessage = (error: unknown): string => {
  const code =
    error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
      ? error.code
      : '';
  const message = error instanceof Error ? error.message : '';
  if (code === 'functions/permission-denied' || code === 'permission-denied') {
    return message || 'Firebase denied this operation. Confirm that the signed-in account has administrator access.';
  }
  if (code === 'functions/unauthenticated') {
    return 'Firebase rejected the request as unauthenticated. Sign in again with a verified administrator account; if it persists, check App Check configuration and deployed Cloud Functions.';
  }
  if (code === 'functions/failed-precondition') {
    return message || 'Firebase rejected the request. Check the Cloud Function and App Check configuration.';
  }
  if (code === 'functions/internal') {
    return `The Firebase Cloud Function failed internally${message ? `: ${message}` : '.'} Check the deployed function logs.`;
  }
  if (code.startsWith('functions/')) {
    return `Firebase Cloud Function error (${code}): ${message || 'No additional details were returned.'}`;
  }
  return message || 'Firebase student sync failed.';
};

export const StudentManager: React.FC<StudentManagerProps> = () => {
  const { t, language } = useLanguage();
  const [students, setStudents] = useState<StudentProfile[]>(() => DataService.getStudents());
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const [cloudWarning, setCloudWarning] = useState('');
  const canEditStudents = !cloudError && !isSavingCloud;
  const subjects = DataService.getSubjects();

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [schoolFilter, setSchoolFilter] = useState('ALL');

  // Modals
  const [selectedStudentForID, setSelectedStudentForID] = useState<StudentProfile | null>(null);
  const [selectedStudentForReport, setSelectedStudentForReport] = useState<StudentProfile | null>(null);
  const [viewingProfile, setViewingProfile] = useState<StudentProfile | null>(null);
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannedStudentForModal, setScannedStudentForModal] = useState<StudentProfile | null>(null);

  // Form State
  const emptyForm: StudentProfile = {
    id: '',
    name: '',
    photo: '',
    studentId: DataService.generateNextStudentId(),
    dob: '',
    gender: 'Other',
    parentName: '',
    parentContact: '',
    studentContact: '',
    email: '',
    residentialAddress: '',
    schoolName: '',
    studyingClass: '',
    boardSyllabus: 'CBSE',
    groupSpecialization: '',
    academicYear: DataService.getSettings().academicYear,
    tuitionBatch: '',
    enrolledSubjects: [],
    admissionDate: new Date().toISOString().split('T')[0],
    upcomingExamDates: [],
    additionalInfo: '',
    isActive: true,
  };

  const [formData, setFormData] = useState<StudentProfile>(emptyForm);
  const subjectGroups = getStudentSubjectGroups(
    formData.studyingClass,
    formData.boardSyllabus
  );
  const subjectOptions = getStudentSubjectOptions(
    formData.studyingClass,
    formData.boardSyllabus,
    formData.groupSpecialization,
    subjects
  );
  const isTamilNaduHse = isTamilNaduHigherSecondary(
    formData.studyingClass,
    formData.boardSyllabus
  );
  const isHigherSecondary = isHigherSecondaryClass(formData.studyingClass);

  const refreshList = () => {
    setStudents(DataService.getStudents());
  };

  // Distinct Filter options
  const uniqueClasses = Array.from(new Set(students.map((s) => s.studyingClass)));
  const uniqueSchools = Array.from(new Set(students.map((s) => s.schoolName)));

  // Filtered Students
  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.schoolName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.parentName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesClass = classFilter === 'ALL' || s.studyingClass === classFilter;
    const matchesSchool = schoolFilter === 'ALL' || s.schoolName === schoolFilter;

    return matchesSearch && matchesClass && matchesSchool;
  });

  const handleToggleActive = async (student: StudentProfile) => {
    const updated = { ...student, isActive: !student.isActive };
    setIsSavingCloud(true);
    try {
      await DataService.provisionStudentAccount(updated);
      refreshList();
      setCloudError('');
      setCloudWarning('');
    } catch (error) {
      setCloudError(getCloudErrorMessage(error));
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to permanently delete student "${name}"?`)) {
      setIsSavingCloud(true);
      try {
        await DataService.deleteStudent(id);
        refreshList();
        setCloudError('');
        setCloudWarning('');
      } catch (error) {
        setCloudError(getCloudErrorMessage(error));
      } finally {
        setIsSavingCloud(false);
      }
    }
  };

  const handleOpenAdd = () => {
    setCloudWarning('');
    setFormData({
      ...emptyForm,
      studentId: DataService.generateNextStudentId(),
    });
    setEditingStudent(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (student: StudentProfile) => {
    setCloudWarning('');
    setFormData({
      ...student,
      tuitionBatch: student.tuitionBatch || '',
      enrolledSubjects: Array.isArray(student.enrolledSubjects)
        ? student.enrolledSubjects
        : [],
    });
    setEditingStudent(student);
    setIsAddModalOpen(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const studentToSave: StudentProfile = {
      ...formData,
      id: formData.id || 'std-' + Date.now(),
      email: typeof formData.email === 'string' ? formData.email.trim() : '',
      enrolledSubjects: Array.isArray(formData.enrolledSubjects)
        ? formData.enrolledSubjects
        : [],
    };
    if (!studentToSave.email) {
      setCloudError('A student email is required to create and link the Firebase login account.');
      return;
    }
    if (subjectOptions.length === 0) {
      setCloudError(
        isHigherSecondary
          ? 'Choose a higher-secondary group before selecting subjects.'
          : 'Select a class and curriculum before selecting subjects.'
      );
      return;
    }
    const missingRequired = subjectOptions.filter(
      (option) =>
        option.required &&
        !studentToSave.enrolledSubjects.includes(option.value) &&
        !studentToSave.enrolledSubjects.includes(option.name)
    );
    if (missingRequired.length > 0) {
      setCloudError(`Select the required group subjects: ${missingRequired.map((option) => option.name).join(', ')}.`);
      return;
    }
    if (isTamilNaduHse) {
      const selectedPartOneLanguages = subjectOptions.filter(
        (option) =>
          (option.name === 'Tamil' || option.name.startsWith('Other permitted Part I language')) &&
          (studentToSave.enrolledSubjects.includes(option.value) ||
            studentToSave.enrolledSubjects.includes(option.name))
      );
      if (selectedPartOneLanguages.length !== 1) {
        setCloudError('Choose exactly one Part I language from the subjects list.');
        return;
      }
    }
    if (
      !studentToSave.enrolledSubjects.some((selected) =>
        subjectOptions.some((option) => option.value === selected || option.name === selected)
      )
    ) {
      setCloudError('Select at least one enrolled subject.');
      return;
    }

    setIsSavingCloud(true);
    setCloudError('');
    setCloudWarning('');
    try {
      const { created } = await DataService.provisionStudentAccount(studentToSave);
      setIsAddModalOpen(false);
      refreshList();
      if (created) {
        try {
          await sendPasswordResetEmail(auth, studentToSave.email);
        } catch (error) {
          setCloudWarning(
            `Student details were saved in Firebase, but the password setup email could not be sent: ${getCloudErrorMessage(error)}`
          );
        }
      }
    } catch (error) {
      setCloudError(getCloudErrorMessage(error));
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Student ID',
      'Name',
      'Class',
      'School',
      'Parent Name',
      'Parent Contact',
      'Email',
      'Admission Date',
      'Status',
    ];
    const rows = filteredStudents.map((s) => [
      s.studentId,
      s.name,
      s.studyingClass,
      s.schoolName,
      s.parentName,
      s.parentContact,
      s.email,
      s.admissionDate,
      s.isActive ? 'Active' : 'Inactive',
    ]);
    PDFUtils.exportToCSV('Devitution_Students_List', headers, rows);
  };

  return (
    <div className="space-y-6">
      {cloudError && (
        <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300">
          Firebase operation failed: {cloudError}
          <button type="button" onClick={() => window.location.reload()} className="ml-2 font-bold underline">
            Reload and retry
          </button>
        </div>
      )}
      {cloudWarning && (
        <div role="status" className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-200">
          {cloudWarning}
        </div>
      )}
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'மாணவர் பதிவு & சுயவிவர மேலாண்மை' : 'Student Management & Admissions'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'அனைத்து மாணவர்களின் முழுமையான 18 விவரங்கள், அடையாள அட்டை, வடிகட்டிகள் மற்றும் அறிக்கைகள்'
              : 'Manage student profiles, filter by class or school, and access ID cards and progress records'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsScannerOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-900 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors shadow-xs"
          >
            <Camera className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Scan Student QR</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('exportCSV')}</span>
          </button>
          <button
            onClick={handleOpenAdd}
            disabled={!canEditStudents || isSavingCloud}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>{t('addStudent')}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={language === 'ta' ? 'பெயர் அல்லது ID தேடுக...' : 'Search by Name or ID...'}
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>

          {/* Class Filter */}
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">{t('allClasses')}</option>
            {uniqueClasses.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {/* School Filter */}
          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Schools</option>
            {uniqueSchools.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Student ID</th>
                <th className="py-3 px-4">School & Standard</th>
                <th className="py-3 px-4">Parent Details</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    {/* Student Name & Photo */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={s.photo}
                          alt={s.name}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                        />
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{s.name}</p>
                          <span className="text-[11px] text-slate-400">{s.email || 'No email registered'}</span>
                        </div>
                      </div>
                    </td>

                    {/* Student ID with Scannable QR Code */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <StudentQRCode
                          student={s}
                          size={36}
                          showDownloadButton={false}
                          showRegenerateButton={false}
                        />
                        <div>
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {s.studentId}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* School & Class */}
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {s.studyingClass}
                      </span>
                      <p className="text-[11px] text-slate-400 truncate max-w-[180px]">
                        {s.schoolName}
                      </p>
                    </td>

                    {/* Parent Contact */}
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{s.parentName}</p>
                      <span className="text-[11px] text-slate-400">{s.parentContact}</span>
                    </td>

                    {/* Status Active/Inactive */}
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => handleToggleActive(s)}
                        disabled={!canEditStudents}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors ${
                          s.isActive
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                        title="Click to toggle status"
                      >
                        {s.isActive ? (
                          <>
                            <CheckCircle className="w-3 h-3" />
                            <span>{t('active')}</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3" />
                            <span>{t('inactive')}</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Action buttons */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setScannedStudentForModal(s)}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded-lg transition-colors"
                          title="Instant QR Card & Attendance Terminal"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setViewingProfile(s)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="View Full 18-Detail Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setSelectedStudentForID(s)}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded-lg transition-colors"
                          title="Generate & Print Student ID Card"
                        >
                          <IdCard className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setSelectedStudentForReport(s)}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950 rounded-lg transition-colors"
                          title="View Academic Progress Report Card"
                        >
                          <Award className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(s)}
                          disabled={!canEditStudents}
                          className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="Edit Student"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(s.id, s.name)}
                          disabled={!canEditStudents}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                          title="Delete Student"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No students found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Student Full Modal (All 18 Fields) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                {editingStudent ? t('editStudent') : t('addStudent')}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                disabled={isSavingCloud}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              {cloudError && (
                <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300">
                  Firebase operation failed: {cloudError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* 1. Name */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Karthik Raja"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* 2. Admission ID */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Student ID / Admission No *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.studentId}
                    onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                    placeholder="DEV-2026-001"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* 3. Photo Upload / Camera (Optional) */}
                <div className="sm:col-span-2">
                  <PhotoUploadInput
                    value={formData.photo}
                    onChange={(url) => setFormData({ ...formData, photo: url })}
                    label="Student Profile Picture"
                    subLabel="(Optional — upload from gallery or take picture with camera)"
                  />
                </div>

                {/* 4. DOB */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Date of Birth *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* 5. Gender */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Gender *
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* 6. Email */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Student Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="student@example.com"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="mt-1 text-[10px] text-slate-500">
                    Required to create and link the student's Firebase login.
                  </p>
                </div>

                {/* 7. Student Contact Phone */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Student Contact Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.studentContact}
                    onChange={(e) => setFormData({ ...formData, studentContact: e.target.value })}
                    placeholder="+91 94440 12345"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* 8. Parent Name */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Parent / Guardian Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.parentName}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    placeholder="e.g. R. Raja (Father)"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* 9. Parent Phone */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Parent Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.parentContact}
                    onChange={(e) => setFormData({ ...formData, parentContact: e.target.value })}
                    placeholder="+91 98401 98765"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* 10. School Name */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    School Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.schoolName}
                    onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                    placeholder="Kendriya Vidyalaya / DAV"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* 11. Class / Standard (Class 1 to Class 12) */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Studying Class / Standard *
                  </label>
                  <select
                    required
                    value={formData.studyingClass}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        studyingClass: e.target.value,
                        groupSpecialization: '',
                        enrolledSubjects: [],
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 font-semibold"
                  >
                    <option value="">Select class...</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
                      <option key={num} value={`Class ${num}`}>
                        Class {num}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 11b. Board of Education */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Board / Curriculum Syllabus *
                  </label>
                  <select
                    required
                    value={formData.boardSyllabus || 'CBSE'}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        boardSyllabus: e.target.value as StudentProfile['boardSyllabus'],
                        groupSpecialization: '',
                        enrolledSubjects: [],
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                  >
                    <option value="CBSE">CBSE (Central Board)</option>
                    <option value="Matriculation">Matriculation (Tamil Nadu)</option>
                    <option value="Tamil Nadu State Board">Tamil Nadu State Board (Samacheer)</option>
                    <option value="ICSE">ICSE / ISC</option>
                  </select>
                </div>

                {/* Higher-secondary subject groups vary by board */}
                {isHigherSecondary && (
                  <div className="sm:col-span-2 bg-indigo-50/50 dark:bg-indigo-950/30 p-3 rounded-xl border border-indigo-100 dark:border-indigo-900">
                    <label className="block font-bold text-indigo-900 dark:text-indigo-200 mb-1">
                      Higher Secondary Group / Stream *
                    </label>
                    <select
                      required
                      value={formData.groupSpecialization || ''}
                      onChange={(e) => {
                        const nextGroup = e.target.value;
                        const nextOptions = getStudentSubjectOptions(
                          formData.studyingClass,
                          formData.boardSyllabus,
                          nextGroup,
                          subjects
                        );
                        const selectedLanguage = subjectOptions.find(
                          (option) =>
                            (option.name === 'Tamil' ||
                              option.name.startsWith('Other permitted Part I language')) &&
                            (formData.enrolledSubjects.includes(option.value) ||
                              formData.enrolledSubjects.includes(option.name))
                        );
                        const requiredSubjects = nextOptions
                          .filter((option) => option.required)
                          .map((option) => option.value);
                        setFormData({
                          ...formData,
                          groupSpecialization: nextGroup,
                          enrolledSubjects: selectedLanguage
                            ? [...requiredSubjects, selectedLanguage.value]
                            : requiredSubjects,
                        });
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium text-xs"
                    >
                      <option value="">Select Group Specialization...</option>
                      {formData.groupSpecialization &&
                        !subjectGroups.some((group) => group.name === formData.groupSpecialization) && (
                          <option value={formData.groupSpecialization}>
                            Existing group: {formData.groupSpecialization}
                          </option>
                        )}
                      {subjectGroups.map((group) => (
                        <option key={group.name} value={group.name}>
                          {group.category}: {group.name}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1.5 text-[10px] text-indigo-800/80 dark:text-indigo-200/80">
                      {formData.boardSyllabus === 'ICSE'
                        ? 'The supplied guide does not define ISC subject combinations. These are general options; confirm the exact offerings with the school.'
                        : formData.boardSyllabus === 'Matriculation'
                          ? 'These options follow Tamil Nadu State Board categories as a guide. Confirm the Matriculation school offerings before admission.'
                          : 'Subject combinations and electives depend on the school. Confirm the offered group with the school before admission.'}
                    </p>
                  </div>
                )}

                {/* Academic Year */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Academic Year *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.academicYear}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                    placeholder="2026-2027"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Admission Date */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Admission Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.admissionDate}
                    onChange={(e) => setFormData({ ...formData, admissionDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Subject selection is available without Firestore subject documents */}
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Enrolled Subjects *
                  </label>
                  <p className="mb-2 text-[10px] text-slate-500 dark:text-slate-400">
                    Options are based on the selected class and board. Actual subjects and electives may vary by school.
                    {isTamilNaduHse && ' For Tamil Nadu HSE, choose one Part I language; English and the selected group subjects are required.'}
                  </p>
                  <div className="flex flex-wrap gap-2 p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl min-h-12">
                    {subjectOptions.map((option) => {
                      const isEnrolled =
                        formData.enrolledSubjects.includes(option.value) ||
                        formData.enrolledSubjects.includes(option.name);
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={isEnrolled}
                          disabled={option.required && isEnrolled}
                          onClick={() => {
                            const isPartOneLanguage =
                              option.name === 'Tamil' ||
                              option.name.startsWith('Other permitted Part I language');
                            const languageValues = subjectOptions
                              .filter(
                                (item) =>
                                  item.name === 'Tamil' ||
                                  item.name.startsWith('Other permitted Part I language')
                              )
                              .flatMap((item) => [item.value, item.name]);
                            const currentSubjects = isPartOneLanguage
                              ? formData.enrolledSubjects.filter(
                                  (selected) => !languageValues.includes(selected)
                                )
                              : formData.enrolledSubjects.filter(
                                  (selected) =>
                                    selected !== option.value && selected !== option.name
                                );
                            const nextSubjects = isEnrolled
                              ? currentSubjects
                              : [...currentSubjects, option.value];
                            setFormData({ ...formData, enrolledSubjects: nextSubjects });
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                            isEnrolled
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600'
                          }`}
                        >
                          {option.name}{option.required ? ' *' : ''}
                        </button>
                      );
                    })}
                    {subjectOptions.length === 0 && (
                      <p className="px-1 py-2 text-[11px] text-slate-500">
                        {isHigherSecondary
                          ? 'Choose a higher-secondary group to display subjects.'
                          : 'Select a class and curriculum to display subjects.'}
                      </p>
                    )}
                  </div>
                </div>

                {/* 16. Residential Address */}
                <div className="sm:col-span-3">
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Residential Address *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={formData.residentialAddress}
                    onChange={(e) => setFormData({ ...formData, residentialAddress: e.target.value })}
                    placeholder="Door No, Street Name, Area, City, Pincode"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* 17 & 18. Additional Information */}
                <div className="sm:col-span-3">
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Additional Information / Medical / Target Ambitions
                  </label>
                  <input
                    type="text"
                    value={formData.additionalInfo || ''}
                    onChange={(e) => setFormData({ ...formData, additionalInfo: e.target.value })}
                    placeholder="e.g. Preparing for NEET / Olympiad; needs special focus on Trigonometry"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={isSavingCloud}
                  className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors font-medium"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingCloud}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors shadow-sm"
                >
                  {isSavingCloud ? 'Saving to Firebase...' : t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Full Student Profile Drawer / Modal */}
      {viewingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Student Complete Academic Record
              </h3>
              <button
                onClick={() => setViewingProfile(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 text-xs">
              {/* Profile Header with Mobile Friendly QR & Photo */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4 p-4 bg-gradient-to-r from-indigo-50 to-indigo-100/50 dark:from-indigo-950/40 dark:to-slate-800/60 rounded-2xl border border-indigo-100 dark:border-indigo-900">
                <div className="flex items-center gap-4 text-center sm:text-left">
                  <img
                    src={viewingProfile.photo}
                    alt={viewingProfile.name}
                    className="w-20 h-20 rounded-2xl object-cover border-2 border-indigo-500 shadow-md bg-white dark:bg-slate-900"
                  />
                  <div>
                    <h4 className="text-xl font-bold text-slate-900 dark:text-white">{viewingProfile.name}</h4>
                    <p className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-sm mt-0.5">
                      {viewingProfile.studentId} • {viewingProfile.studyingClass}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">{viewingProfile.schoolName}</p>
                    {viewingProfile.boardSyllabus && (
                      <span className="inline-block mt-1 px-2 py-0.5 bg-indigo-200/60 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 text-[10px] font-semibold rounded-md">
                        {viewingProfile.boardSyllabus} {viewingProfile.groupSpecialization ? `• ${viewingProfile.groupSpecialization}` : ''}
                      </span>
                    )}
                  </div>
                </div>

                {/* Scannable Real QR Component with Download & Regenerate */}
                <div className="shrink-0 flex flex-col items-center">
                  <StudentQRCode
                    student={viewingProfile}
                    size={72}
                    showDownloadButton={true}
                    showRegenerateButton={true}
                  />
                </div>
              </div>

              {/* 18-Detail Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Date of Birth</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{viewingProfile.dob}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Gender</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{viewingProfile.gender}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Parent / Guardian</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{viewingProfile.parentName}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Parent Contact</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{viewingProfile.parentContact}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Student Contact</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{viewingProfile.studentContact || '-'}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Admission Date</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{viewingProfile.admissionDate}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Academic Year</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{viewingProfile.academicYear}</p>
                </div>
                <div className="col-span-3">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Residential Address</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{viewingProfile.residentialAddress}</p>
                </div>
                <div className="col-span-3">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Enrolled Subjects</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {viewingProfile.enrolledSubjects.map((subId) => {
                      const found = subjects.find(
                        (s) => s.id === subId || s.name === subId
                      );
                      return (
                        <span key={subId} className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-medium rounded-md border border-indigo-200 dark:border-indigo-800">
                          {found?.name || subId}
                        </span>
                      );
                    })}
                  </div>
                </div>
                {viewingProfile.additionalInfo && (
                  <div className="col-span-3">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Academic Notes & Aspirations</span>
                    <p className="text-slate-600 dark:text-slate-300 italic mt-0.5">{viewingProfile.additionalInfo}</p>
                  </div>
                )}
              </div>

              {/* Mobile-Friendly Large Touch Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    handleOpenEdit(viewingProfile);
                    setViewingProfile(null);
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-2xl font-bold text-xs transition-colors shadow-xs"
                >
                  <Edit2 className="w-4 h-4 text-indigo-500" />
                  <span>Edit Student Data</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedStudentForID(viewingProfile);
                    setViewingProfile(null);
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-xs transition-colors shadow-sm"
                >
                  <IdCard className="w-4 h-4" />
                  <span>Print ID Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedStudentForReport(viewingProfile);
                    setViewingProfile(null);
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs transition-colors shadow-sm"
                >
                  <Award className="w-4 h-4" />
                  <span>Performance Report</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Student ID Card Modal */}
      {selectedStudentForID && (
        <StudentIDCard
          student={selectedStudentForID}
          onClose={() => setSelectedStudentForID(null)}
        />
      )}

      {/* Progress Report Card Modal */}
      {selectedStudentForReport && (
        <ProgressReportCard
          student={selectedStudentForReport}
          onClose={() => setSelectedStudentForReport(null)}
        />
      )}

      {/* Live Camera Scanner Modal */}
      {isScannerOpen && (
        <QRCameraScannerModal
          onClose={() => setIsScannerOpen(false)}
          onScanSuccess={(scannedId) => {
            const match = DataService.getStudentById(scannedId);
            if (match) {
              setScannedStudentForModal(match);
            } else {
              alert(`Student ID "${scannedId}" not found in database.`);
            }
          }}
        />
      )}

      {/* Scanned Student QR Terminal Modal */}
      {scannedStudentForModal && (
        <StudentQRVerificationModal
          student={scannedStudentForModal}
          onClose={() => setScannedStudentForModal(null)}
          onViewProfile={(std) => setViewingProfile(std)}
          onAttendanceMarked={() => refreshList()}
        />
      )}
    </div>
  );
};
