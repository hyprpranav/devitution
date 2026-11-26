import React, { useState } from 'react';
import { Test, TestSubmission } from '../../types';
import { DataService } from '../../services/dataService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { SecureExamRunner } from './SecureExamRunner';
import {
  FileSpreadsheet,
  Clock,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Lock,
  Play,
  Award,
} from 'lucide-react';

export const StudentExams: React.FC = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const [tests, setTests] = useState<Test[]>(() => DataService.getTests());
  const [submissions, setSubmissions] = useState<TestSubmission[]>(() => DataService.getSubmissions());
  const [activeExam, setActiveExam] = useState<Test | null>(null);

  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  );

  const studentClass = student?.studyingClass;
  const studentBatch = student?.tuitionBatch;

  const refreshAll = () => {
    setTests(DataService.getTests());
    setSubmissions(DataService.getSubmissions());
  };

  // Filter tests assigned to this student: by class, batch, or all
  const assignedTests = tests.filter((test) => {
    if (!student) return false;
    if (!test.isPublished) return false;
    if (test.assignedType === 'all') return true;
    if (test.assignedType === 'class') {
      return !!studentClass && test.assignedTargets.includes(studentClass);
    }
    if (test.assignedType === 'batch') {
      return !!studentBatch && test.assignedTargets.includes(studentBatch);
    }
    return false;
  });

  const getSubmissionForTest = (testId: string) => {
    return submissions.find(
      (s) => s.testId === testId && (s.studentId === user?.studentId || s.studentId === student?.studentId)
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          {language === 'ta' ? 'ஆன்லைன் தேர்வுகள் & மதிப்பீடுகள்' : 'Assigned Tests & Online Examination Hall'}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {language === 'ta'
            ? 'பாதுகாப்பான முழுத்திரை பயன்முறையில் குறிப்பிட்ட நேரத்தில் மட்டுமே தேர்வுகளை எழுத முடியும்'
            : 'Scheduled online examination window with full-screen anti-cheating proctoring and single-attempt security.'}
        </p>
      </div>

      {/* Tests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {assignedTests.map((test) => {
          const submission = getSubmissionForTest(test.id);
          const isSubmitted = !!submission;

          // Check schedule window: today's date within start & end
          const today = new Date().toISOString().split('T')[0];
          const isUpcoming = today < test.startDate;
          const isExpired = today > test.endDate;
          const isWithinWindow = !isUpcoming && !isExpired;

          return (
            <div
              key={test.id}
              className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    {test.subjectName}
                  </span>

                  {isSubmitted ? (
                    <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Submitted</span>
                    </span>
                  ) : isUpcoming ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                      Starts {test.startDate}
                    </span>
                  ) : isExpired ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500">
                      Window Closed
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                      <span>Live Now</span>
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug">
                    {test.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                    {test.chapterTopic}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Duration</span>
                    <span className="font-bold">{test.durationMinutes} Minutes</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Total Marks</span>
                    <span className="font-bold">{test.totalMarks} Marks</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Questions</span>
                    <span className="font-bold">{test.questions.length} Items</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Security</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">Proctored</span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>Permitted Window: {test.startDate} to {test.endDate}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Time: {test.startTime} - {test.endTime}</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                {isSubmitted ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">
                      {test.resultsReleased ? (
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          Score: {submission.score} / {submission.totalMarks} ({submission.percentage}%)
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Score pending release</span>
                      )}
                    </span>
                    <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg text-[10px] font-semibold">
                      Completed ✓
                    </span>
                  </div>
                ) : isWithinWindow ? (
                  <button
                    onClick={() => setActiveExam(test)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Start Online Examination</span>
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-400 font-semibold text-xs rounded-xl cursor-not-allowed"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{isUpcoming ? 'Scheduled – Locked' : 'Window Expired'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Secure Exam Runner */}
      {activeExam && (
        <SecureExamRunner
          test={activeExam}
          onClose={() => setActiveExam(null)}
          onSubmitted={() => {
            setActiveExam(null);
            refreshAll();
          }}
        />
      )}
    </div>
  );
};
