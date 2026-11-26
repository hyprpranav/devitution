import React, { useState } from 'react';
import { TeacherProfile } from '../../types';
import { DataService } from '../../services/dataService';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../services/firebase';
import { useLanguage } from '../../i18n/LanguageContext';
import { PhotoUploadInput } from '../common/PhotoUploadInput';
import {
  UserPlus,
  BookOpen,
  Phone,
  Mail,
  Award,
  Edit2,
  Trash2,
  Calendar,
  X,
  CheckCircle,
  XCircle,
} from 'lucide-react';

export const TeacherManager: React.FC = () => {
  const { t, language } = useLanguage();
  const [teachers, setTeachers] = useState<TeacherProfile[]>(() => DataService.getTeachers());
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const emptyForm: TeacherProfile = {
    id: '',
    teacherId: `TCH-${String(teachers.length + 1).padStart(3, '0')}`,
    name: '',
    email: '',
    phone: '',
    photo: '',
    subjectsTaught: [],
    assignedBatches: [],
    qualifications: '',
    joinedDate: new Date().toISOString().split('T')[0],
    isActive: true,
  };

  const [formData, setFormData] = useState<TeacherProfile>(emptyForm);

  const refreshList = () => {
    setTeachers(DataService.getTeachers());
  };

  const handleOpenAdd = () => {
    setFormData({
      ...emptyForm,
      teacherId: `TCH-${String(teachers.length + 1).padStart(3, '0')}`,
    });
    setEditingTeacher(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (tch: TeacherProfile) => {
    setFormData({ ...tch });
    setEditingTeacher(tch);
    setIsAddModalOpen(true);
  };

  const handleToggleActive = async (tch: TeacherProfile) => {
    const updated = { ...tch, isActive: !tch.isActive };
    setSaving(true);
    setError('');
    try {
      await DataService.provisionTeacherAccount(updated);
      refreshList();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Failed to update teacher in Firebase.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove teacher "${name}"?`)) {
      setSaving(true);
      setError('');
      try {
        await DataService.deleteTeacher(id);
        refreshList();
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Failed to delete teacher from Firebase.');
      } finally {
        setSaving(false);
      }
    }
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const teacherToSave: TeacherProfile = {
      ...formData,
      id: formData.id || 'tch-' + Date.now(),
    };
    try {
      const { created } = await DataService.provisionTeacherAccount(teacherToSave);
      if (created) await sendPasswordResetEmail(auth, teacherToSave.email);
      setIsAddModalOpen(false);
      refreshList();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Failed to save teacher in Firebase.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && <div role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'ஆசிரியர்கள் & பணியாளர்கள் மேலாண்மை' : 'Faculty & Staff Management'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'பாடப் பொறுப்பாளர்கள், பிரிவுகள், தகுதிகள் மற்றும் அனுமதிகளை நிர்வகிக்கலாம்'
              : 'Manage tuition teachers, assigned subjects, batches, and academic permissions'}
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
        >
          <UserPlus className="w-4 h-4" />
          <span>{t('addTeacher')}</span>
        </button>
      </div>

      {/* Teachers Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {teachers.map((tch) => (
          <div
            key={tch.id}
            className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3.5">
                <img
                  src={tch.photo}
                  alt={tch.name}
                  className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-xs"
                />
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">{tch.name}</h3>
                  <p className="font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                    {tch.teacherId}
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    {tch.qualifications}
                  </span>
                </div>
              </div>

              {/* Status Badge */}
              <button
                onClick={() => handleToggleActive(tch)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  tch.isActive
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {tch.isActive ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                <span>{tch.isActive ? t('active') : t('inactive')}</span>
              </button>
            </div>

            {/* Contact details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 truncate">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{tch.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{tch.phone}</span>
              </div>
              <div className="flex items-center gap-2 col-span-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Joined Academy: {tch.joinedDate}</span>
              </div>
            </div>

            {/* Subjects and Batches */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 text-slate-500">
                <BookOpen className="w-3.5 h-3.5" />
                <span className="font-semibold text-[11px] uppercase tracking-wider">Subjects Taught:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tch.subjectsTaught.map((sub, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                  >
                    {sub}
                  </span>
                ))}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
              <span className="text-[11px] text-slate-400">
                {tch.assignedBatches.length} Assigned Batches
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenEdit(tch)}
                  className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  title="Edit Teacher"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(tch.id, tch.name)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                  title="Delete Teacher"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Teacher Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                {editingTeacher ? 'Edit Teacher Details' : t('addTeacher')}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeacher} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Teacher Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Dr. R. Arumugam, M.Sc., Ph.D."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Teacher ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.teacherId}
                    onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Qualifications *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.qualifications}
                    onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
                    placeholder="M.Sc. Physics, B.Ed."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="teacher@devitution.com"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98402 34567"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <PhotoUploadInput
                  value={formData.photo}
                  onChange={(url) => setFormData({ ...formData, photo: url })}
                  label="Faculty Profile Picture"
                  subLabel="(Optional — upload file or snap picture)"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Subjects Taught (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.subjectsTaught.join(', ')}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      subjectsTaught: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Mathematics, Physics, Chemistry"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-medium"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-sm"
                >
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
