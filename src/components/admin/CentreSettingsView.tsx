import React, { useState } from 'react';
import { DataService, CentreSettings } from '../../services/dataService';
import { FirebaseService } from '../../services/firebase';
import { CloudinaryService, CloudinaryConfig } from '../../services/cloudinary';
import { AIService } from '../../services/aiService';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  Settings,
  Building2,
  Key,
  Database,
  Cloud,
  Save,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';

export const CentreSettingsView: React.FC = () => {
  const { t, language } = useLanguage();

  const [settings, setSettings] = useState<CentreSettings>(() => DataService.getSettings());
  const [apiKey, setApiKey] = useState(() => AIService.getApiKey());
  const [cloudinaryConfig, setCloudinaryConfig] = useState<CloudinaryConfig>(() => CloudinaryService.getConfig());
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    try {
      await DataService.saveSettings({
        ...settings,
        cloudinaryCloudName: cloudinaryConfig.cloudName,
        cloudinaryUploadPreset: cloudinaryConfig.uploadPreset,
      });
      AIService.setApiKey(apiKey);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Settings could not be saved to Firebase.');
    }
  };

  const isCloudinaryActive = CloudinaryService.isConfigured();
  const isFirebaseActive = FirebaseService.isConfigured();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          {language === 'ta' ? 'மைய அமைப்புகள் & தொழில்நுட்ப ஒருங்கிணைப்பு' : 'Centre Settings & Cloud Integrations'}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {language === 'ta'
            ? 'மையத்தின் பெயர், முகவரி, Cloudinary, Firebase மற்றும் Gemini AI இணைப்பு'
            : 'Tuition institute branding, Cloudinary file storage, Firebase database, and Gemini AI credentials'}
        </p>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Centre settings and Cloudinary configuration were saved to Firebase. The Gemini key is active for this session only.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* 1. Tuition Centre Information */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              1. Academy Profile & Branding
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">Centre / Institute Name *</label>
              <input
                type="text"
                required
                value={settings.centreName}
                onChange={(e) => setSettings({ ...settings, centreName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Tagline</label>
              <input
                type="text"
                value={settings.centreTagline}
                onChange={(e) => setSettings({ ...settings, centreTagline: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Contact Phone *</label>
              <input
                type="tel"
                required
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Contact Email *</label>
              <input
                type="email"
                required
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Active Academic Year</label>
              <input
                type="text"
                value={settings.academicYear}
                onChange={(e) => setSettings({ ...settings, academicYear: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block font-semibold mb-1">Centre Address (Printed on ID Cards & Reports)</label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* 2. Cloudinary Cloud Storage Integration */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-sky-500" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                2. Cloudinary Cloud Storage (Study Materials, Question Papers & Notes)
              </h3>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                isCloudinaryActive
                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
              }`}
            >
              {isCloudinaryActive ? 'Cloudinary Configured' : 'Cloudinary Required for Uploads'}
            </span>
          </div>

          <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
            All uploaded study materials, PDF notes, question papers, and archived profile documents are securely uploaded directly to your Cloudinary cloud account.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Cloud Name *</label>
              <input
                type="text"
                placeholder="e.g. devitution-cloud"
                value={cloudinaryConfig.cloudName}
                onChange={(e) => setCloudinaryConfig({ ...cloudinaryConfig, cloudName: e.target.value.trim() })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Found in your Cloudinary Dashboard under "Product Environment Details".
              </span>
            </div>

            <div>
              <label className="block font-semibold mb-1">Upload Preset (Unsigned) *</label>
              <input
                type="text"
                placeholder="e.g. devitution_uploads"
                value={cloudinaryConfig.uploadPreset}
                onChange={(e) => setCloudinaryConfig({ ...cloudinaryConfig, uploadPreset: e.target.value.trim() })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Create in Cloudinary Settings → Upload → Upload Presets → Signing Mode: Unsigned.
              </span>
            </div>
          </div>
        </div>

        {/* 3. Firebase Cloud Database Configuration */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                3. Firebase Cloud Database & Authentication
              </h3>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                isFirebaseActive
                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
              }`}
            >
              {isFirebaseActive ? 'Firebase Configured' : 'Offline / Standalone Mode'}
            </span>
          </div>

          <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
            Firebase configuration is supplied by the deployment environment. Application records are stored in Firestore.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Firebase Project ID *</label>
              <input
                type="text"
                value={FirebaseService.getConfig().projectId || ''}
                readOnly
                placeholder="devitution-lms"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Firebase API Key *</label>
              <input
                type="password"
                value={FirebaseService.getConfig().apiKey || ''}
                readOnly
                placeholder="AIzaSy..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Auth Domain</label>
              <input
                type="text"
                value={FirebaseService.getConfig().authDomain || ''}
                readOnly
                placeholder="devitution.firebaseapp.com"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Storage Bucket</label>
              <input
                type="text"
                value={FirebaseService.getConfig().storageBucket || ''}
                readOnly
                placeholder="devitution.appspot.com"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">App ID</label>
              <input
                type="text"
                value={FirebaseService.getConfig().appId || ''}
                readOnly
                placeholder="1:123456789:web:abcdef"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Messaging Sender ID</label>
              <input
                type="text"
                value={FirebaseService.getConfig().messagingSenderId || ''}
                readOnly
                placeholder="123456789"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* 4. AI Integration (Gemini API) */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Key className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              4. Google Gemini AI API Configuration
            </h3>
          </div>

          <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
            Powers the AI Question Paper Scanner, Question Generator, Student AI Study Assistant, and Descriptive Answer Evaluator. Configure the key through the deployment environment; a key entered here remains in memory for this session only.
          </p>

          <div>
            <label className="block font-semibold mb-1">Gemini API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value.trim())}
              placeholder="AIzaSy..."
              className="w-full max-w-lg px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
            />
          </div>
        </div>

        {/* Action Buttons */}
        {saveError && <p role="alert" className="text-rose-600 text-xs">{saveError}</p>}

        <div className="flex flex-col sm:flex-row items-center justify-end gap-4 pt-2">

          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Save All Centre Configurations</span>
          </button>
        </div>
      </form>
    </div>
  );
};
