import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './i18n/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar, ActiveTab } from './components/layout/Sidebar';
import { LandingPage } from './components/landing/LandingPage';
import { ChangePasswordModal } from './components/common/ChangePasswordModal';
import { NotificationDrawer } from './components/common/NotificationDrawer';
import { StudentIDCard } from './components/common/StudentIDCard';
import { StudentQRVerificationModal } from './components/common/StudentQRVerificationModal';
import { AccountProfileView } from './components/common/AccountProfileView';
import { DataService } from './services/dataService';
import { StudentProfile, Question } from './types';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { StudentManager } from './components/admin/StudentManager';
import { TeacherManager } from './components/admin/TeacherManager';
import { AttendanceManager } from './components/admin/AttendanceManager';
import { SubjectManager } from './components/admin/SubjectManager';

// Teacher Components
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { AIQuestionExtractor } from './components/teacher/AIQuestionExtractor';
import { QuestionBankView } from './components/teacher/QuestionBankView';
import { TestCreator } from './components/teacher/TestCreator';
import { SubmissionEvaluator } from './components/teacher/SubmissionEvaluator';
import { AssignmentManager } from './components/teacher/AssignmentManager';

// Student Components
import { StudentDashboard } from './components/student/StudentDashboard';
import { StudentSubjects } from './components/student/StudentSubjects';
import { StudentExams } from './components/student/StudentExams';
import { StudentAssignments } from './components/student/StudentAssignments';
import { StudentPerformance } from './components/student/StudentPerformance';
import { StudentAttendanceView } from './components/student/StudentAttendanceView';
import { StudentAITutor } from './components/student/StudentAITutor';
import { StudentProfileView } from './components/student/StudentProfileView';

const MainApp: React.FC = () => {
  const { user, role, mustChangePassword, isReady } = useAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isIdCardOpen, setIsIdCardOpen] = useState(false);
  const [prefilledTestQuestions, setPrefilledTestQuestions] = useState<Question[]>([]);
  const [qrVerifyStudent, setQrVerifyStudent] = useState<StudentProfile | null>(null);

  useEffect(() => {
    if (!isReady || typeof window === 'undefined') return;
    const verifyId = new URLSearchParams(window.location.search).get('verify');
    setQrVerifyStudent(verifyId ? DataService.getStudentById(verifyId) || null : null);
  }, [isReady, user?.id]);

  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300">
        Connecting to Firebase...
      </div>
    );
  }

  const clearVerifyParam = () => {
    setQrVerifyStudent(null);
    if (typeof window !== 'undefined' && window.history && window.history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.delete('verify');
      window.history.replaceState({}, document.title, url.pathname + (url.search ? url.search : ''));
    }
  };

  // When not logged in, show attractive Academy Landing Page with Sign In / Sign Up, plus QR verification modal if scanned
  if (!user) {
    return (
      <>
        <LandingPage />
        {qrVerifyStudent && (
          <StudentQRVerificationModal
            student={qrVerifyStudent}
            onClose={clearVerifyParam}
          />
        )}
      </>
    );
  }

  // Linked student if role is student
  const student = DataService.getStudents().find(
    (s) => s.studentId === user.studentId || s.email === user.email
  );

  const handleNavigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoToTestCreate = (questions: Question[]) => {
    setPrefilledTestQuestions(questions);
    setActiveTab('tests');
  };

  const renderActiveView = () => {
    // 1. ADMIN ROLE
    if (role === 'admin') {
      switch (activeTab) {
        case 'dashboard':
          return (
            <AdminDashboard
              onNavigate={handleNavigate}
              onOpenAddStudent={() => handleNavigate('students')}
              onOpenAddTeacher={() => handleNavigate('teachers')}
            />
          );
        case 'students':
          return <StudentManager />;
        case 'teachers':
          return <TeacherManager />;
        case 'attendance':
          return <AttendanceManager />;
        case 'subjects':
          return <SubjectManager />;
        case 'tests':
          return (
            <TestCreator
              initialQuestions={prefilledTestQuestions}
              onFinish={() => setPrefilledTestQuestions([])}
            />
          );
        case 'questionBank':
          return <QuestionBankView />;
        case 'aiExtractor':
          return <AIQuestionExtractor onGoToTestCreate={handleGoToTestCreate} />;
        case 'assignments':
          return <AssignmentManager />;
        case 'results':
          return <SubmissionEvaluator />;
        case 'profile':
          return <AccountProfileView onOpenChangePassword={() => setIsChangePasswordOpen(true)} />;
        default:
          return <AdminDashboard onNavigate={handleNavigate} onOpenAddStudent={() => {}} onOpenAddTeacher={() => {}} />;
      }
    }

    // 2. TEACHER ROLE
    if (role === 'teacher') {
      switch (activeTab) {
        case 'dashboard':
          return <TeacherDashboard onNavigate={handleNavigate} />;
        case 'attendance':
          return <AttendanceManager />;
        case 'students':
          return <StudentManager />;
        case 'subjects':
          return <SubjectManager />;
        case 'aiExtractor':
          return <AIQuestionExtractor onGoToTestCreate={handleGoToTestCreate} />;
        case 'questionBank':
          return <QuestionBankView />;
        case 'tests':
          return (
            <TestCreator
              initialQuestions={prefilledTestQuestions}
              onFinish={() => setPrefilledTestQuestions([])}
            />
          );
        case 'evaluate':
        case 'results':
          return <SubmissionEvaluator />;
        case 'assignments':
          return <AssignmentManager />;
        case 'profile':
          return <AccountProfileView onOpenChangePassword={() => setIsChangePasswordOpen(true)} />;
        default:
          return <TeacherDashboard onNavigate={handleNavigate} />;
      }
    }

    // 3. STUDENT ROLE
    switch (activeTab) {
      case 'dashboard':
        return (
          <StudentDashboard
            onNavigate={handleNavigate}
            onOpenIdCard={() => setIsIdCardOpen(true)}
          />
        );
      case 'profile':
        return (
          <StudentProfileView
            onOpenChangePassword={() => setIsChangePasswordOpen(true)}
          />
        );
      case 'attendance':
        return <StudentAttendanceView />;
      case 'subjects':
        return <StudentSubjects />;
      case 'tests':
        return <StudentExams />;
      case 'assignments':
        return <StudentAssignments />;
      case 'results':
        return <StudentPerformance />;
      case 'aiAssistant':
        return <StudentAITutor />;
      default:
        return (
          <StudentDashboard
            onNavigate={handleNavigate}
            onOpenIdCard={() => setIsIdCardOpen(true)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Top Navbar */}
      <Navbar
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onOpenNotifications={() => setIsNotificationOpen(true)}
        onOpenChangePassword={() => setIsChangePasswordOpen(true)}
        onOpenProfile={() => handleNavigate('profile')}
        onOpenIdCard={role === 'student' ? () => setIsIdCardOpen(true) : undefined}
      />

      <div className="flex-1 flex">
        {/* Left Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={handleNavigate}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        {/* Main Content Area */}
        <main className="flex-1 lg:pl-64 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in pb-16">
          {renderActiveView()}
        </main>
      </div>

      {/* Mandatory / Voluntary Change Password Modal */}
      <ChangePasswordModal
        isOpen={isChangePasswordOpen || mustChangePassword}
        onClose={() => setIsChangePasswordOpen(false)}
        isMandatory={mustChangePassword}
      />

      {/* Notifications Drawer */}
      <NotificationDrawer
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
      />

      {/* Student ID Card Modal */}
      {isIdCardOpen && student && (
        <StudentIDCard
          student={student}
          onClose={() => setIsIdCardOpen(false)}
        />
      )}

      {/* QR Code Scanned Student Action Modal */}
      {qrVerifyStudent && (
        <StudentQRVerificationModal
          student={qrVerifyStudent}
          onClose={clearVerifyParam}
        />
      )}
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <MainApp />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
