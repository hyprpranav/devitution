import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { DataService } from '../../services/dataService';
import { RegistrationRequest } from '../../types';
import { PhotoUploadInput } from '../common/PhotoUploadInput';
import {
  GraduationCap,
  ShieldCheck,
  BookOpen,
  Award,
  Users,
  CheckCircle2,
  Clock,
  QrCode,
  FileText,
  Sparkles,
  ArrowRight,
  Globe,
  Sun,
  Moon,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  X,
  Send,
  Building2,
  Phone,
  Mail,
  School,
  Check,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { login } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  // Modals state
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [registerType, setRegisterType] = useState<'student' | 'teacher'>('student');

  // Sign-in state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Registration state
  const [regForm, setRegForm] = useState<Partial<RegistrationRequest>>({
    type: 'student',
    name: '',
    email: '',
    phone: '',
    password: '',
    studyingClass: 'Class 10',
    schoolName: '',
    parentName: '',
    parentContact: '',
    tuitionBatch: 'Morning Batch A (6:00 AM - 7:30 AM)',
    qualifications: '',
    photo: '',
  });
  const [regSuccess, setRegSuccess] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    try {
      const res = await login(loginIdentifier, loginPassword);
      if (!res.success) {
        setLoginError(res.message || 'Authentication failed. Please verify credentials.');
      } else {
        setShowSignInModal(false);
      }
    } catch (err: any) {
      setLoginError(err?.message || 'Login error occurred.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regForm.name || !regForm.email || !regForm.phone) return;

    const request: RegistrationRequest = {
      id: 'req-' + Date.now(),
      type: registerType,
      name: regForm.name,
      email: regForm.email.toLowerCase().trim(),
      phone: regForm.phone,
      password: regForm.password || 'Student@123',
      studyingClass: regForm.studyingClass,
      schoolName: regForm.schoolName,
      parentName: regForm.parentName,
      parentContact: regForm.parentContact,
      tuitionBatch: regForm.tuitionBatch,
      qualifications: regForm.qualifications,
      photo: regForm.photo,
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };

    DataService.saveRegistrationRequest(request);
    setRegSuccess(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200 selection:bg-indigo-500 selection:text-white">
      {/* 1. Header Navigation */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-900 dark:from-indigo-400 dark:to-indigo-200 bg-clip-text text-transparent block leading-tight">
                Devitution
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                Academy of Excellence
              </span>
            </div>
          </div>

          {/* Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Platform Features
            </a>
            <a href="#examination" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Secure Online Exams
            </a>
            <a href="#roles" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              User Roles
            </a>
            <a href="#about" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              About Academy
            </a>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            {/* Language Toggle */}
            <button
              onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-2xs"
            >
              <Globe className="w-3.5 h-3.5 text-indigo-500" />
              <span>{language === 'en' ? 'தமிழ்' : 'English'}</span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors shadow-2xs"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Register / Apply Button */}
            <button
              onClick={() => {
                setRegSuccess(false);
                setShowRegisterModal(true);
              }}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs font-bold rounded-xl transition-colors"
            >
              <span>Apply for Admission</span>
            </button>

            {/* Sign In CTA */}
            <button
              onClick={() => setShowSignInModal(true)}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 transition-all hover:scale-102"
            >
              <User className="w-3.5 h-3.5" />
              <span>Portal Sign In</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 md:py-24">
        {/* Background glow decoration */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-indigo-500/10 dark:bg-indigo-500/5 blur-3xl rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/80 text-indigo-700 dark:text-indigo-300 text-xs font-bold tracking-wide animate-fade-in">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>CBSE & State Board Academic Excellence • Admissions Open 2026-2027</span>
          </div>

          {/* Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 dark:text-white max-w-4xl mx-auto leading-[1.15]">
            Smart Tuition Centre Management &amp; Modern Learning Platform
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Centralized academic platform managing students, faculty mentors, attendance with QR kiosk, Cloudinary cloud study materials, AI-powered question paper OCR scanning, and secure proctored online examinations.
          </p>

          {/* Hero CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <button
              onClick={() => setShowSignInModal(true)}
              className="w-full sm:w-auto px-7 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs sm:text-sm rounded-2xl shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all hover:scale-102"
            >
              <span>Access Your Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setRegSuccess(false);
                setShowRegisterModal(true);
              }}
              className="w-full sm:w-auto px-7 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-800 dark:text-slate-200 font-bold text-xs sm:text-sm rounded-2xl shadow-xs transition-colors"
            >
              <span>New Student & Staff Application</span>
            </button>
          </div>

          {/* Stat Pillars */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-10 text-left">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-2">
                <Users className="w-4 h-4" />
              </div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white">3-Role LMS</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Admin, Teacher & Student</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white">Anti-Cheating</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Fullscreen & Privacy Shield</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-2">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white">AI OCR Scanner</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Question Paper Extraction</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2">
                <QrCode className="w-4 h-4" />
              </div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white">QR Attendance</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Kiosk & ID Cards</div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Platform Pillars Section */}
      <section id="features" className="py-16 bg-white dark:bg-slate-900/60 border-y border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Complete Educational Ecosystem
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Engineered for Modern Tuition Centres &amp; Coaching Academies
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                Curriculum & Cloud Materials
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Structured Subject → Chapter → Topic hierarchy. Faculty can upload PDF notes, practice guides, and question papers directly stored in Cloudinary cloud.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-600/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                AI Question Paper Extraction
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Upload or snap photos of printed/handwritten unit tests. AI automatically isolates questions, options, marks, and sections with instant editing into tests or practice worksheets.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                Secure Exam Hall & Anti-Cheating
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Full-screen enforcement on phones & laptops. Instant privacy screen blackouts on focus loss, shortcut blocking, and auto-disqualification on 3 violations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Footer */}
      <footer className="mt-auto py-8 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-bold text-slate-700 dark:text-slate-300">
            <GraduationCap className="w-4 h-4 text-indigo-600" />
            <span>Devitution Academy of Excellence</span>
          </div>
          <div>© {new Date().getFullYear()} Devitution LMS. All rights reserved.</div>
          <div className="flex items-center gap-4 text-[11px]">
            <button onClick={() => setShowSignInModal(true)} className="hover:text-indigo-600 font-semibold">
              Admin & Student Login
            </button>
            <button onClick={() => setShowRegisterModal(true)} className="hover:text-indigo-600 font-semibold">
              Admission Registration
            </button>
          </div>
        </div>
      </footer>

      {/* ============================================================== */}
      {/* 5. MODAL: SIGN IN MODAL */}
      {/* ============================================================== */}
      {showSignInModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setShowSignInModal(false)}
              className="absolute right-5 top-5 p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-md shadow-indigo-600/20">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Sign In to Devitution
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter your Username or Email Address to access your portal
              </p>
            </div>

            {loginError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Username or Email Address
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="e.g. devitution7 or student@gmail.com"
                    className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
              >
                <span>{isLoggingIn ? 'Verifying...' : 'Sign In to Portal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
              <span className="text-[11px] text-slate-400">
                Don't have an approved account yet?{' '}
                <button
                  onClick={() => {
                    setShowSignInModal(false);
                    setRegSuccess(false);
                    setShowRegisterModal(true);
                  }}
                  className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Apply Here
                </button>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 6. MODAL: ADMISSION & REGISTRATION REQUEST MODAL */}
      {/* ============================================================== */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="max-w-xl w-full my-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setShowRegisterModal(false)}
              className="absolute right-5 top-5 p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {!regSuccess ? (
              <>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    Apply for Tuition Admission or Faculty Staff
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Your application will be sent directly to the Admin Dashboard for instant verification and approval.
                  </p>
                </div>

                {/* Role Tabs */}
                <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setRegisterType('student')}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                      registerType === 'student'
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Student Admission Request
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegisterType('teacher')}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                      registerType === 'teacher'
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Teacher / Staff Application
                  </button>
                </div>

                <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
                  {/* Photo Component (Optional) */}
                  <PhotoUploadInput
                    value={regForm.photo}
                    onChange={(url) => setRegForm({ ...regForm, photo: url })}
                    label={registerType === 'student' ? 'Student Profile Photo' : 'Teacher Profile Photo'}
                    subLabel="(Optional — snap from camera or upload later)"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={regForm.name}
                        onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                        placeholder="e.g. S. Harish"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        placeholder="yourname@gmail.com"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        Contact Phone *
                      </label>
                      <input
                        type="tel"
                        required
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                        placeholder="+91 98401 23456"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                        Set Login Password *
                      </label>
                      <input
                        type="password"
                        required
                        value={regForm.password}
                        onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                        placeholder="Create your password"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                      />
                    </div>

                    {registerType === 'student' ? (
                      <>
                        <div>
                          <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                            Studying Class / Standard *
                          </label>
                          <select
                            value={regForm.studyingClass}
                            onChange={(e) => setRegForm({ ...regForm, studyingClass: e.target.value })}
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                          >
                            <option value="Class 10">Class 10 (SSLC / CBSE)</option>
                            <option value="Class 11">Class 11 (Higher Secondary)</option>
                            <option value="Class 12">Class 12 (Board Exam Batch)</option>
                            <option value="Class 9">Class 9 (Foundation)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                            Current School Name
                          </label>
                          <input
                            type="text"
                            value={regForm.schoolName}
                            onChange={(e) => setRegForm({ ...regForm, schoolName: e.target.value })}
                            placeholder="e.g. St. Joseph Higher Secondary"
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                            Parent / Guardian Name
                          </label>
                          <input
                            type="text"
                            value={regForm.parentName}
                            onChange={(e) => setRegForm({ ...regForm, parentName: e.target.value })}
                            placeholder="e.g. S. Sundaram (Father)"
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                            Parent Phone Number
                          </label>
                          <input
                            type="tel"
                            value={regForm.parentContact}
                            onChange={(e) => setRegForm({ ...regForm, parentContact: e.target.value })}
                            placeholder="+91 94440 98765"
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="sm:col-span-2">
                          <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                            Educational Qualifications & Subject Specialization *
                          </label>
                          <input
                            type="text"
                            required
                            value={regForm.qualifications}
                            onChange={(e) => setRegForm({ ...regForm, qualifications: e.target.value })}
                            placeholder="e.g. M.Sc. Physics, B.Ed. (5 Years Board Exam Experience)"
                            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Application for Admin Approval</span>
                  </button>
                </form>
              </>
            ) : (
              /* Success confirmation */
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Application Submitted Successfully!
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Your admission request has been sent to the **Devitution Administration**. The Main Administrator will review and approve your account. Once approved, you can immediately sign in using your email and password.
                </p>
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-6 py-2.5 bg-slate-900 dark:bg-slate-800 text-white font-bold text-xs rounded-xl"
                >
                  Return to Home
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
