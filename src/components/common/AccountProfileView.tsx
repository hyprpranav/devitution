import React, { useState } from 'react';
import { KeyRound, Mail, Save, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { PhotoUploadInput } from './PhotoUploadInput';

interface AccountProfileViewProps {
  onOpenChangePassword: () => void;
}

export const AccountProfileView: React.FC<AccountProfileViewProps> = ({ onOpenChangePassword }) => {
  const { user, updateOwnProfile, requestEmailChange } = useAuth();
  const { language } = useLanguage();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [photoUrl, setPhotoUrl] = useState(user?.photoUrl || '');
  const [email, setEmail] = useState(user?.email || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  if (!user) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSaving(true);
    try {
      await updateOwnProfile({ name, phone, photoUrl });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your profile could not be saved.');
      setIsSaving(false);
      return;
    }

    if (email.trim().toLowerCase() !== user.email.toLowerCase()) {
      try {
        await requestEmailChange(email);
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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'என் சுயவிவர அமைப்புகள்' : 'Profile Settings'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {language === 'ta'
              ? 'உங்கள் சுயவிவர விவரங்களையும் புகைப்படத்தையும் புதுப்பிக்கவும்.'
              : 'Update your account details and profile photo.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenChangePassword}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <KeyRound className="h-4 w-4 text-indigo-500" />
          {language === 'ta' ? 'கடவுச்சொல் மாற்று' : 'Change Password'}
        </button>
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-7"
      >
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">{message}</p>}

        <div className="flex items-center gap-3 border-b border-slate-100 pb-5 dark:border-slate-800">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300">
            <UserRound className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{user.name}</h3>
            <p className="text-xs capitalize text-slate-500 dark:text-slate-400">{user.role}</p>
          </div>
        </div>

        <PhotoUploadInput value={photoUrl} onChange={setPhotoUrl} />

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span>{language === 'ta' ? 'பெயர்' : 'Name'}</span>
            <input
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span>{language === 'ta' ? 'தொலைபேசி' : 'Phone'}</span>
            <input
              type="tel"
              maxLength={40}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 sm:col-span-2">
            <span>{language === 'ta' ? 'உள்நுழைவு மின்னஞ்சல்' : 'Sign-in email'}</span>
            <span className="relative block">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-800"
              />
            </span>
            <span className="block font-normal text-slate-500">
              {language === 'ta'
                ? 'மின்னஞ்சல் மாற்றத்திற்கு புதிய முகவரியில் உறுதிப்படுத்தல் தேவை.'
                : 'Changing this email requires verification at the new address.'}
            </span>
          </label>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {isSaving
              ? (language === 'ta' ? 'சேமிக்கிறது...' : 'Saving...')
              : (language === 'ta' ? 'சுயவிவரத்தைச் சேமி' : 'Save Profile')}
          </button>
        </div>
      </form>
    </div>
  );
};
