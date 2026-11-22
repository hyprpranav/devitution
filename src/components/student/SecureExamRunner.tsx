import React, { useState, useEffect, useRef } from 'react';
import { Test, Question, TestSubmission, SuspiciousActivityLog } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { DataService } from '../../services/dataService';
import confetti from 'canvas-confetti';
import {
  ShieldAlert,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Send,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Flag,
} from 'lucide-react';

interface SecureExamRunnerProps {
  test: Test;
  onClose: () => void;
  onSubmitted: () => void;
}

export const SecureExamRunner: React.FC<SecureExamRunnerProps> = ({
  test,
  onClose,
  onSubmitted,
}) => {
  const { user } = useAuth();
  const { t, language } = useLanguage();

  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [markedForReview, setMarkedForReview] = useState<Set<number>>(new Set());

  // Timer
  const [secondsRemaining, setSecondsRemaining] = useState(() => test.durationMinutes * 60);

  // Proctoring & Security
  const [suspiciousLogs, setSuspiciousLogs] = useState<SuspiciousActivityLog[]>([]);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExamCompleted, setIsExamCompleted] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  );

  // Request Fullscreen
  const enterFullscreen = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      }
    } catch (e) {
      console.warn('Fullscreen request failed', e);
    }
  };

  // 1. Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFull = !!document.fullscreenElement;
      setIsFullscreen(isFull);
      if (!isFull && !isExamCompleted) {
        logSuspiciousActivity('fullscreen_exit', 'Exited full-screen examination mode');
        setShowWarningModal(true);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [isExamCompleted]);

  // 2. Tab switch and focus loss listener
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && !isExamCompleted) {
        logSuspiciousActivity('tab_switch', 'Switched browser tab or minimized window');
        setTabSwitchCount((prev) => prev + 1);
        setShowWarningModal(true);
      }
    };

    const handleWindowBlur = () => {
      if (!isExamCompleted) {
        logSuspiciousActivity('window_blur', 'Window lost focus (opened another app)');
        setTabSwitchCount((prev) => prev + 1);
        setShowWarningModal(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [isExamCompleted]);

  // Log helper
  const logSuspiciousActivity = (
    event: SuspiciousActivityLog['event'],
    details: string
  ) => {
    const entry: SuspiciousActivityLog = {
      timestamp: new Date().toLocaleTimeString(),
      event,
      details,
    };
    setSuspiciousLogs((prev) => [...prev, entry]);
  };

  // Timer countdown
  useEffect(() => {
    if (secondsRemaining <= 0) {
      handleFinalSubmit();
      return;
    }
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsRemaining]);

  const formatTimer = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Answer selections
  const handleAnswerSelect = (qId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  const toggleMarkForReview = (index: number) => {
    const next = new Set(markedForReview);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setMarkedForReview(next);
  };

  // Submit and evaluate
  const handleFinalSubmit = () => {
    if (isSubmitting || isExamCompleted) return;
    setIsSubmitting(true);

    // Auto-grade objective questions
    let totalScore = 0;
    test.questions.forEach((q) => {
      const studentAns = answers[q.id];
      if (q.type === 'mcq' || q.type === 'true_false') {
        if (studentAns && String(studentAns).trim() === String(q.correctAnswer).trim()) {
          totalScore += q.marks;
        } else if (test.negativeMarking && studentAns) {
          totalScore -= test.negativeMarkValue || 0;
        }
      }
    });

    const totalMarks = test.totalMarks || 20;
    const percentage = Math.max(0, Math.round((totalScore / totalMarks) * 100));

    const submission: TestSubmission = {
      id: 'sub-' + Date.now(),
      testId: test.id,
      testTitle: test.title,
      subjectName: test.subjectName,
      studentId: user?.studentId || student?.studentId || 'DEV-2026-001',
      studentName: user?.name || student?.name || 'Student',
      batch: student?.tuitionBatch || 'Morning Batch A',
      studyingClass: student?.studyingClass || 'Class 10',
      answers,
      score: totalScore,
      totalMarks,
      percentage,
      submittedAt: new Date().toLocaleString(),
      durationTakenMinutes: Math.round((test.durationMinutes * 60 - secondsRemaining) / 60),
      suspiciousActivityLogs: suspiciousLogs,
      status: test.questions.some((q) => q.type === 'descriptive') ? 'pending_evaluation' : 'evaluated',
      teacherFeedback: 'Submitted online.',
    };

    DataService.saveSubmission(submission);
    setIsExamCompleted(true);
    setIsSubmitting(false);

    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch (e) {}

    // Exit fullscreen if active
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const currentQ = test.questions[currentQIndex];

  // Disable right click, copy, paste, cut
  const preventCheating = (e: React.SyntheticEvent) => {
    e.preventDefault();
  };

  return (
    <div
      ref={containerRef}
      onContextMenu={preventCheating}
      onCopy={preventCheating}
      onPaste={preventCheating}
      onCut={preventCheating}
      className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col font-sans select-none overflow-hidden"
    >
      {/* Top Examination Security Header */}
      <header className="px-6 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30 flex items-center gap-1.5 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>Secure Exam Mode Active</span>
          </div>
          <div>
            <h2 className="font-bold text-sm tracking-wide text-white truncate max-w-md">
              {test.title}
            </h2>
            <span className="text-[11px] text-slate-400">
              {test.subjectName} • {test.totalMarks} Marks
            </span>
          </div>
        </div>

        {/* Center: Timer */}
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 px-4 py-1.5 rounded-xl border font-mono font-bold text-sm shadow-sm ${
              secondsRemaining < 300
                ? 'bg-rose-950/80 border-rose-600 text-rose-400 animate-pulse'
                : 'bg-slate-800 border-slate-700 text-amber-300'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTimer(secondsRemaining)}</span>
          </div>

          {/* Fullscreen Button */}
          {!isFullscreen && (
            <button
              onClick={enterFullscreen}
              className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold rounded-xl"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Full Screen</span>
            </button>
          )}

          {/* Submit Exam Button */}
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to finalize and submit this examination?')) {
                handleFinalSubmit();
              }
            }}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold rounded-xl shadow-md transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Exam</span>
          </button>
        </div>
      </header>

      {/* Main Examination View or Completion Screen */}
      {!isExamCompleted ? (
        <div className="flex-1 flex overflow-hidden">
          {/* Left Column: Question Paper Workspace */}
          <div className="flex-1 p-6 md:p-8 overflow-y-auto space-y-6 flex flex-col justify-between">
            <div className="space-y-6 max-w-3xl mx-auto w-full">
              {/* Question Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold text-xs">
                    Question {currentQIndex + 1} of {test.questions.length}
                  </span>
                  <span className="text-xs text-slate-400 uppercase font-semibold">
                    {currentQ.section || 'General'}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-slate-300">
                  {currentQ.marks} Marks
                </span>
              </div>

              {/* Question Text */}
              <div className="text-base font-semibold text-slate-100 leading-relaxed">
                {currentQ.questionText}
              </div>

              {/* Answer Choices */}
              {(currentQ.type === 'mcq' || currentQ.type === 'true_false') && (
                <div className="space-y-3 pt-2">
                  {currentQ.options?.map((option, idx) => {
                    const isSelected = answers[currentQ.id] === option;
                    return (
                      <div
                        key={idx}
                        onClick={() => handleAnswerSelect(currentQ.id, option)}
                        className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center gap-3 ${
                          isSelected
                            ? 'bg-indigo-600/30 border-indigo-500 text-white font-semibold ring-2 ring-indigo-500/50'
                            : 'bg-slate-900 border-slate-800 hover:bg-slate-850 text-slate-300'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs ${
                            isSelected
                              ? 'border-indigo-400 bg-indigo-600 text-white'
                              : 'border-slate-600'
                          }`}
                        >
                          {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                        <span className="text-sm">{option}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Descriptive / Short Answer Text Area */}
              {(currentQ.type === 'descriptive' || currentQ.type === 'short') && (
                <div className="space-y-2 pt-2">
                  <label className="block text-xs font-medium text-slate-400">
                    Write your complete step-by-step solution / answer:
                  </label>
                  <textarea
                    rows={8}
                    value={(answers[currentQ.id] as string) || ''}
                    onChange={(e) => handleAnswerSelect(currentQ.id, e.target.value)}
                    placeholder="Type your explanation, formulae, and answer here..."
                    className="w-full p-4 bg-slate-900 border border-slate-800 rounded-2xl text-sm leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}
            </div>

            {/* Bottom Question Navigation Controls */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800 max-w-3xl mx-auto w-full">
              <button
                disabled={currentQIndex === 0}
                onClick={() => setCurrentQIndex((prev) => Math.max(0, prev - 1))}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-850 hover:bg-slate-800 disabled:opacity-40 rounded-xl text-xs font-semibold"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <button
                onClick={() => toggleMarkForReview(currentQIndex)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  markedForReview.has(currentQIndex)
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                    : 'bg-slate-850 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{markedForReview.has(currentQIndex) ? 'Marked for Review' : 'Mark for Review'}</span>
              </button>

              <button
                disabled={currentQIndex === test.questions.length - 1}
                onClick={() => setCurrentQIndex((prev) => Math.min(test.questions.length - 1, prev + 1))}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 rounded-xl text-xs font-semibold"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Question Palette & Proctoring Status */}
          <div className="w-72 bg-slate-900 border-l border-slate-800 p-5 flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">
                Question Palette
              </h3>

              <div className="grid grid-cols-4 gap-2">
                {test.questions.map((q, idx) => {
                  const isCurrent = idx === currentQIndex;
                  const isAnswered = !!answers[q.id];
                  const isMarked = markedForReview.has(idx);

                  let bgClass = 'bg-slate-800 text-slate-400';
                  if (isCurrent) bgClass = 'ring-2 ring-indigo-400 bg-indigo-600 text-white font-bold';
                  else if (isMarked) bgClass = 'bg-amber-600 text-white font-bold';
                  else if (isAnswered) bgClass = 'bg-emerald-600 text-white font-bold';

                  return (
                    <button
                      key={idx}
                      onClick={() => setCurrentQIndex(idx)}
                      className={`h-10 rounded-xl flex items-center justify-center text-xs transition-transform ${bgClass}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="space-y-1.5 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-600" />
                  <span>Answered</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-600" />
                  <span>Marked for Review</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-slate-800" />
                  <span>Not Answered</span>
                </div>
              </div>
            </div>

            {/* Proctoring Warning Counter */}
            <div className="p-3 bg-slate-850 rounded-2xl border border-slate-800 text-xs space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span>Tab Switch Alerts:</span>
                <span className={`font-bold ${tabSwitchCount > 0 ? 'text-rose-400 font-mono' : 'text-emerald-400'}`}>
                  {tabSwitchCount} / 3
                </span>
              </div>
              <p className="text-[10px] text-slate-500">
                All window focus changes are permanently timestamped for teacher review.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Completion Screen */
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full p-8 bg-slate-900 border border-slate-800 rounded-3xl space-y-4 shadow-2xl">
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-extrabold text-white">
              {t('examSubmittedSuccess')}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your examination answers have been securely recorded. Your teacher will evaluate your paper and release final marks on your dashboard.
            </p>
            <button
              onClick={() => {
                onClose();
                onSubmitted();
              }}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 font-bold text-xs rounded-xl transition-colors"
            >
              Return to Portal
            </button>
          </div>
        </div>
      )}

      {/* Security Warning Modal on Tab Switch */}
      {showWarningModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="max-w-md w-full bg-slate-900 border-2 border-rose-600/80 rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 bg-rose-500/20 text-rose-400 rounded-2xl flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-base font-bold text-rose-400 uppercase tracking-wide">
                {t('tabSwitchWarning')}
              </h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Tab switching, window minimization, or loss of focus is strictly logged under examination anti-cheating regulations.
              </p>
              <p className="text-xs font-mono font-bold text-rose-300 mt-2">
                Event Logged • Count: {tabSwitchCount}
              </p>
            </div>
            <button
              onClick={() => {
                setShowWarningModal(false);
                enterFullscreen();
              }}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl"
            >
              I Understand & Resume Examination
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
