import React, { useState } from 'react';
import { StudentProfile } from '../../types';
import { DataService } from '../../services/dataService';
import { useLanguage } from '../../i18n/LanguageContext';
import { PDFUtils } from '../../utils/pdfGenerator';
import { StudentIDCard } from '../common/StudentIDCard';
import { ProgressReportCard } from '../common/ProgressReportCard';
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
} from 'lucide-react';

interface StudentManagerProps {
  onOpenAddModal?: () => void;
}

export const StudentManager: React.FC<StudentManagerProps> = () => {
  const { t, language } = useLanguage();
  const [students, setStudents] = useState<StudentProfile[]>(() => DataService.getStudents());
  const subjects = DataService.getSubjects();

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [schoolFilter, setSchoolFilter] = useState('ALL');

  // Modals
  const [selectedStudentForID, setSelectedStudentForID] = useState<StudentProfile | null>(null);
  const [selectedStudentForReport, setSelectedStudentForReport] = useState<StudentProfile | null>(null);
  const [viewingProfile, setViewingProfile] = useState<StudentProfile | null>(null);
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State
  const emptyForm: StudentProfile = {
    id: '',
    name: '',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
    studentId: `DEV-2026-${String(students.length + 1).padStart(3, '0')}`,
    dob: '2010-01-01',
    gender: 'Male',
    parentName: '',
    parentContact: '',
    studentContact: '',
    email: '',
    residentialAddress: '',
    schoolName: '',
    studyingClass: 'Class 10',
    academicYear: '2026-2027',
    tuitionBatch: 'Morning Batch A (6:00 AM - 7:30 AM)',
    enrolledSubjects: ['sub-sci-10', 'sub-mat-10'],
    admissionDate: new Date().toISOString().split('T')[0],
    upcomingExamDates: [{ examName: 'Term Assessment', date: '2026-12-15' }],
    additionalInfo: '',
    isActive: true,
  };

  const [formData, setFormData] = useState<StudentProfile>(emptyForm);

  const refreshList = () => {
    setStudents(DataService.getStudents());
  };

  // Distinct Filter options
  const uniqueClasses = Array.from(new Set(students.map((s) => s.studyingClass)));
  const uniqueBatches = Array.from(new Set(students.map((s) => s.tuitionBatch)));
  const uniqueSchools = Array.from(new Set(students.map((s) => s.schoolName)));

  // Filtered Students
  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.schoolName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.parentName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesClass = classFilter === 'ALL' || s.studyingClass === classFilter;
    const matchesBatch = batchFilter === 'ALL' || s.tuitionBatch === batchFilter;
    const matchesSchool = schoolFilter === 'ALL' || s.schoolName === schoolFilter;

    return matchesSearch && matchesClass && matchesBatch && matchesSchool;
  });

  const handleToggleActive = (student: StudentProfile) => {
    const updated = { ...student, isActive: !student.isActive };
    DataService.saveStudent(updated);
    refreshList();
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to permanently delete student "${name}"?`)) {
      DataService.deleteStudent(id);
      refreshList();
    }
  };

  const handleOpenAdd = () => {
    setFormData({
      ...emptyForm,
      studentId: `DEV-2026-${String(students.length + 1).padStart(3, '0')}`,
    });
    setEditingStudent(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (student: StudentProfile) => {
    setFormData({ ...student });
    setEditingStudent(student);
    setIsAddModalOpen(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const studentToSave: StudentProfile = {
      ...formData,
      id: formData.id || 'std-' + Date.now(),
    };
    DataService.saveStudent(studentToSave);
    setIsAddModalOpen(false);
    refreshList();
  };

  const handleExportCSV = () => {
    const headers = [
      'Student ID',
      'Name',
      'Class',
      'Batch',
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
      s.tuitionBatch,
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
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'மாணவர் பதிவு & சுயவிவர மேலாண்மை' : 'Student Management & Admissions'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'அனைத்து மாணவர்களின் முழுமையான 18 விவரங்கள், அடையாள அட்டை, வடிகட்டிகள் மற்றும் அறிக்கைகள்'
              : 'Complete 18-detail student profiles, filter by class/batch, ID cards, and progress records'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('exportCSV')}</span>
          </button>
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>{t('addStudent')}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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

          {/* Batch Filter */}
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">{t('allBatches')}</option>
            {uniqueBatches.map((b) => (
              <option key={b} value={b}>{b}</option>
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
                <th className="py-3 px-4">ID & Batch</th>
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

                    {/* ID & Batch */}
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {s.studentId}
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[180px]">
                        {s.tuitionBatch}
                      </p>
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
                          className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          title="Edit Student"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(s.id, s.name)}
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
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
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

                {/* 3. Photo URL */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Profile Photo URL
                  </label>
                  <input
                    type="url"
                    value={formData.photo}
                    onChange={(e) => setFormData({ ...formData, photo: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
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
                    Student Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="student@example.com"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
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

                {/* 11. Class / Standard */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Studying Class / Standard *
                  </label>
                  <select
                    value={formData.studyingClass}
                    onChange={(e) => setFormData({ ...formData, studyingClass: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Class 10">Class 10</option>
                    <option value="Class 11">Class 11</option>
                    <option value="Class 12">Class 12</option>
                    <option value="Class 9">Class 9</option>
                  </select>
                </div>

                {/* 12. Batch */}
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Tuition Batch *
                  </label>
                  <select
                    value={formData.tuitionBatch}
                    onChange={(e) => setFormData({ ...formData, tuitionBatch: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Morning Batch A (6:00 AM - 7:30 AM)">Morning Batch A (6:00 AM - 7:30 AM)</option>
                    <option value="Evening Batch B (5:30 PM - 7:30 PM)">Evening Batch B (5:30 PM - 7:30 PM)</option>
                    <option value="Weekend Intensive Batch">Weekend Intensive Batch</option>
                  </select>
                </div>

                {/* 13. Academic Year */}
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

                {/* 14. Admission Date */}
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

                {/* 15. Enrolled Subjects Selection */}
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Enrolled Subjects *
                  </label>
                  <div className="flex flex-wrap gap-2 p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                    {subjects.map((sub) => {
                      const isEnrolled = formData.enrolledSubjects.includes(sub.id);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            const newSubs = isEnrolled
                              ? formData.enrolledSubjects.filter((id) => id !== sub.id)
                              : [...formData.enrolledSubjects, sub.id];
                            setFormData({ ...formData, enrolledSubjects: newSubs });
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                            isEnrolled
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600'
                          }`}
                        >
                          {sub.name}
                        </button>
                      );
                    })}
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
                  className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors font-medium"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors shadow-sm"
                >
                  {t('save')}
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
              {/* Profile Header */}
              <div className="flex items-center gap-4">
                <img
                  src={viewingProfile.photo}
                  alt={viewingProfile.name}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-500 shadow-md"
                />
                <div>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">{viewingProfile.name}</h4>
                  <p className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                    {viewingProfile.studentId} • {viewingProfile.studyingClass}
                  </p>
                  <p className="text-slate-400 text-[11px]">{viewingProfile.schoolName}</p>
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
                <div className="col-span-2">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Tuition Batch</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{viewingProfile.tuitionBatch}</p>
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
                      const found = subjects.find((s) => s.id === subId);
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

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => {
                    setSelectedStudentForID(viewingProfile);
                    setViewingProfile(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium"
                >
                  <IdCard className="w-3.5 h-3.5" />
                  Print ID Card
                </button>
                <button
                  onClick={() => {
                    setSelectedStudentForReport(viewingProfile);
                    setViewingProfile(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium"
                >
                  <Award className="w-3.5 h-3.5" />
                  Progress Report Card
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
    </div>
  );
};
