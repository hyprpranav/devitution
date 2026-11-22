import React, { useState } from 'react';
import { DataService, CentreSettings } from '../../services/dataService';
import { FirebaseService, FirebaseConfig } from '../../services/firebase';
import { AIService } from '../../services/aiService';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  Settings,
  Building2,
  Key,
  Database,
  Save,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export const CentreSettingsView: React.FC = () => {
  const { t, language } = useLanguage();

  const [settings, setSettings] = useState<CentreSettings>(() => DataService.getSettings());
  const [apiKey, setApiKey] = useState(() => AIService.getApiKey());
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseConfig>(() => FirebaseService.getConfig());
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    DataService.saveSettings(settings);
    AIService.setApiKey(apiKey);
    FirebaseService.saveConfig(firebaseConfig);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleResetDefaults = () => {
    if (
      window.confirm(
        'Are you sure you want to restore initial demo data? This will reset students, teachers, subjects, and sample test submissions.'
      )
    ) {
      DataService.resetToDefaults();
      window.location.reload();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          {language === 'ta' ? 'மைய அமைப்புகள் & தொழில்நுட்ப ஒருங்கிணைப்பு' : 'Centre Settings & System Configurations'}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {language === 'ta'
            ? 'மையத்தின் பெயர், முகவரி, AI மாதிரி விசை (Gemini API) மற்றும் Firebase தரவுத்தள இணைப்பு'
            : 'Tuition institute branding, contact details, Gemini AI API key, and Firebase cloud services'}
        </p>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>All centre settings and configurations saved successfully!</span>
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

        {/* 2. AI Integration (Gemini API) */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Key className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              2. Google Gemini AI API Configuration
            </h3>
          </div>

          <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
            Powers the AI Question Paper Scanner (OCR), instant Question Generator, Student AI Study Assistant, and Descriptive Answer Evaluator. If left empty, Devitution operates seamlessly using its built-in client heuristic OCR and tutor engine.
          </p>

          <div>
            <label className="block font-semibold mb-1">Gemini API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full max-w-lg px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Stored securely on client-side storage. Free tier Gemini API keys are fully supported.
            </span>
          </div>
        </div>

        {/* 3. Firebase Cloud Database Status */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                3. Firebase Cloud & Local Storage Engine
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
              Active & Persistent
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Firebase Project ID</label>
              <input
                type="text"
                value={firebaseConfig.projectId || ''}
                onChange={(e) => setFirebaseConfig({ ...firebaseConfig, projectId: e.target.value })}
                placeholder="devitution-lms"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Auth Domain</label>
              <input
                type="text"
                value={firebaseConfig.authDomain || ''}
                onChange={(e) => setFirebaseConfig({ ...firebaseConfig, authDomain: e.target.value })}
                placeholder="devitution.firebaseapp.com"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Storage Bucket</label>
              <input
                type="text"
                value={firebaseConfig.storageBucket || ''}
                onChange={(e) => setFirebaseConfig({ ...firebaseConfig, storageBucket: e.target.value })}
                placeholder="devitution.appspot.com"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-4 py-2.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl font-semibold transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Database to Initial Sample Defaults</span>
          </button>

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
