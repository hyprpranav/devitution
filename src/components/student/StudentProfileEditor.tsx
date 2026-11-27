import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import type { StudentProfile } from '../../types';
import { PhotoUploadInput } from '../common/PhotoUploadInput';

interface StudentProfileEditorProps {
  student: StudentProfile;
  onClose: () => void;
}

export const StudentProfileEditor: React.FC<StudentProfileEditorProps> = ({ student, onClose }) => {
  const { user, updateOwnProfile, requestEmailChange } = useAuth();
  const { language } = useLanguage();
  const [form, setForm] = useState({
    name: student.name,
    photo: student.photo,
    dob: student.dob,
    gender: student.gender,
    parentName: student.parentName,
    parentContact: student.parentContact,
    studentContact: student.studentContact,
    email: user?.email || student.email,
    residentialAddress: student.residentialAddress,
    schoolName: student.schoolName,
    additionalInfo: student.additionalInfo || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const updateField = <K extends keyof typeof form>(field: K, value: typeof form[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      await updateOwnProfile({
        name: form.name,
        phone: form.studentContact,
        photoUrl: form.photo,
        student: {
          dob: form.dob,
          gender: form.gender,
          parentName: form.parentName,
          parentContact: form.parentContact,
          residentialAddress: form.residentialAddress,
          schoolName: form.schoolName,
          additionalInfo: form.additionalInfo,
        },
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your profile could not be saved.');
      setIsSaving(false);
      return;
    }

    if (form.email.trim().toLowerCase() !== user.email.toLowerCase()) {
      try {
        await requestEmailChange(form.email);
        setMessage(language === 'ta'
          ? 'சுயவிவரம் சேமிக்கப்பட்டது. புதிய மின்னஞ்சலை உறுதிப்படுத்திய பின் வெளியேறி மீண்டும் உள்நுழையவும்.'
          : 'Profile saved. Verify the new email, then sign out and back in to apply the change.');
      } catch (reason) {
        setError(reason instanceof Error
          ? `Profile saved, but the email change could not be requested: ${reason.message}`
          : 'Profile saved, but the email change could not be requested.');
      }
    } else {
      setMessage(language === 'ta' ? 'சுயவிவரம் Firebase-இல் சேமிக்கப்பட்டது.' : 'Your profile was saved to Firebase.');
    }
    setIsSaving(false);
  };

  const inputClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
  const labelClass = 'space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm">
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="max-h-[92vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-7"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {language === 'ta' ? 'என் சுயவிவரத்தைத் திருத்து' : 'Edit My Profile'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {language === 'ta'
                ? 'படிப்பு மற்றும் சேர்க்கை அடையாள விவரங்களை பணியாளர்கள் நிர்வகிக்கிறார்கள்.'
                : 'Class, student ID, batch, and enrolled subjects remain administrator-managed.'}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close profile editor">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">{message}</p>}

        <PhotoUploadInput value={form.photo} onChange={(photo) => updateField('photo', photo)} />

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            <span>Name</span>
            <input required maxLength={120} className={inputClass} value={form.name} onChange={(event) => updateField('name', event.target.value)} />
          </label>
          <label className={labelClass}>
            <span>Date of birth</span>
            <input type="date" className={inputClass} value={form.dob} onChange={(event) => updateField('dob', event.target.value)} />
          </label>
          <label className={labelClass}>
            <span>Gender</span>
            <select
              className={inputClass}
              value={form.gender}
              onChange={(event) => {
                const gender = event.target.value;
                if (gender === 'Male' || gender === 'Female' || gender === 'Other') updateField('gender', gender);
              }}
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label className={labelClass}>
            <span>School name</span>
            <input maxLength={160} className={inputClass} value={form.schoolName} onChange={(event) => updateField('schoolName', event.target.value)} />
          </label>
          <label className={labelClass}>
            <span>Parent / guardian name</span>
            <input maxLength={120} className={inputClass} value={form.parentName} onChange={(event) => updateField('parentName', event.target.value)} />
          </label>
          <label className={labelClass}>
            <span>Parent / guardian phone</span>
            <input type="tel" maxLength={40} className={inputClass} value={form.parentContact} onChange={(event) => updateField('parentContact', event.target.value)} />
          </label>
          <label className={labelClass}>
            <span>Student phone</span>
            <input type="tel" maxLength={40} className={inputClass} value={form.studentContact} onChange={(event) => updateField('studentContact', event.target.value)} />
          </label>
          <label className={labelClass}>
            <span>Sign-in email</span>
            <input required type="email" maxLength={254} className={inputClass} value={form.email} onChange={(event) => updateField('email', event.target.value)} />
            <span className="block font-normal text-slate-500">A change is applied only after verifying the new email.</span>
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            <span>Residential address</span>
            <textarea maxLength={500} rows={3} className={inputClass} value={form.residentialAddress} onChange={(event) => updateField('residentialAddress', event.target.value)} />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            <span>Additional information</span>
            <textarea maxLength={1000} rows={3} className={inputClass} value={form.additionalInfo} onChange={(event) => updateField('additionalInfo', event.target.value)} />
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
            {language === 'ta' ? 'மூடு' : 'Close'}
          </button>
          <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            <Save className="h-4 w-4" />
            {isSaving ? (language === 'ta' ? 'சேமிக்கிறது...' : 'Saving...') : (language === 'ta' ? 'சேமி' : 'Save Profile')}
          </button>
        </div>
      </form>
    </div>
  );
};
