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
  Lock,
  EyeOff,
  Smartphone,
  Laptop,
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
  const [hasStarted, setHasStarted] = useState(false); // Entry gate
  const [isWindowBlurred, setIsWindowBlurred] = useState(false); // Privacy curtain
  const [isDisqualified, setIsDisqualified] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExamCompleted, setIsExamCompleted] = useState(false);
  const [submissionError, setSubmissionError] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  );

  // Cross-browser Fullscreen request for Phone and Laptop
  const enterFullscreen = async () => {
    try {
      const el = document.documentElement as any;
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        /* Safari / iOS / Webkit */
        await el.webkitRequestFullscreen();
      } else if (el.mozRequestFullScreen) {
        /* Firefox */
        await el.mozRequestFullScreen();
      } else if (el.msRequestFullscreen) {
        /* IE/Edge */
        await el.msRequestFullscreen();
      }
      setIsFullscreen(true);
      setHasStarted(true);
      setIsWindowBlurred(false);
    } catch (e) {
      console.warn('Fullscreen entry not permitted or rejected:', e);
      // Still allow start for mobile devices where full screen API might be restricted by browser
      setHasStarted(true);
    }
  };

  // Exit fullscreen helper
  const exitFullscreen = () => {
    try {
      const doc = document as any;
      if (doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement) {
        if (doc.exitFullscreen) doc.exitFullscreen().catch(() => {});
        else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen().catch(() => {});
        else if (doc.mozCancelFullScreen) doc.mozCancelFullScreen().catch(() => {});
      }
    } catch (e) {}
  };

  // Sound alert on violation
  const playAlertTone = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, audioCtx.currentTime); // A4
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);

      // Mobile haptic vibration if supported
      if (navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }
    } catch (e) {}
  };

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

  // 1. Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = document as any;
      const isFull = !!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement);
      setIsFullscreen(isFull);
      if (!isFull && hasStarted && !isExamCompleted && !isDisqualified) {
        logSuspiciousActivity('fullscreen_exit', 'Exited full-screen exam mode');
        setIsWindowBlurred(true);
        setShowWarningModal(true);
        playAlertTone();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
    };
  }, [hasStarted, isExamCompleted, isDisqualified]);

  // 2. Tab switch and focus loss listener (Phone swipe / split-screen / Alt-Tab on laptop)
  useEffect(() => {
    if (!hasStarted || isExamCompleted || isDisqualified) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsWindowBlurred(true); // Blank screen immediately
        logSuspiciousActivity('tab_switch', 'Switched browser tab or minimized window');
        setTabSwitchCount((prev) => {
          const nextCount = prev + 1;
          if (nextCount >= 3) {
            handleDisqualification('Maximum 3 tab-switching violations exceeded.');
          } else {
            setShowWarningModal(true);
            playAlertTone();
          }
          return nextCount;
        });
      }
    };

    const handleWindowBlur = () => {
      setIsWindowBlurred(true); // Blank screen immediately
      logSuspiciousActivity('window_blur', 'Window lost focus (opened another app or split screen)');
      setTabSwitchCount((prev) => {
        const nextCount = prev + 1;
        if (nextCount >= 3) {
          handleDisqualification('Maximum 3 window focus violations exceeded.');
        } else {
          setShowWarningModal(true);
          playAlertTone();
        }
        return nextCount;
      });
    };

    const handleWindowFocus = () => {
      // Keep privacy curtain visible until warning modal acknowledged
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [hasStarted, isExamCompleted, isDisqualified]);

  // 3. Block keyboard shortcuts (Ctrl+C, Ctrl+V, F12, PrintScreen, etc.)
  useEffect(() => {
    if (!hasStarted || isExamCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Block F12, PrintScreen, Alt+Tab, etc.
      if (
        e.key === 'F12' ||
        e.key === 'PrintScreen' ||
        (e.ctrlKey && ['c', 'v', 'x', 'a', 's', 'p', 'u', 'i', 'j'].includes(e.key.toLowerCase())) ||
        (e.metaKey && ['c', 'v', 'x', 'a', 's', 'p', 'u'].includes(e.key.toLowerCase()))
      ) {
        e.preventDefault();
        e.stopPropagation();
        logSuspiciousActivity('shortcut_blocked', `Suppressed shortcut attempt: ${e.ctrlKey ? 'Ctrl+' : ''}${e.key}`);
        return false;
      }
    };

    // Mobile back button trap
    const handlePopState = (e: PopStateEvent) => {
      window.history.pushState(null, '', window.location.href);
      logSuspiciousActivity('back_button', 'Prevented browser back button navigation');
    };

    window.history.pushState(null, '', window.location.href);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [hasStarted, isExamCompleted]);

  // Auto-disqualification on 3 violations
  const handleDisqualification = async (reason: string) => {
    if (isSubmitting || isExamCompleted) return;
    setIsSubmitting(true);
    setIsWindowBlurred(false);
    setShowWarningModal(false);
    playAlertTone();
    if (!user?.studentId || !student) {
      setSubmissionError('Your Firebase account is not linked to an active student profile.');
      setIsSubmitting(false);
      return;
    }

    const submission: TestSubmission = {
      id: 'sub-dq-' + Date.now(),
      testId: test.id,
      testTitle: test.title,
      subjectName: test.subjectName,
      studentId: user.studentId,
      studentName: user.name,
      batch: student.tuitionBatch,
      studyingClass: student.studyingClass,
      answers,
      score: 0,
      totalMarks: test.totalMarks || 20,
      percentage: 0,
      submittedAt: new Date().toLocaleString(),
      durationTakenMinutes: Math.round((test.durationMinutes * 60 - secondsRemaining) / 60),
      suspiciousActivityLogs: [
        ...suspiciousLogs,
        {
          timestamp: new Date().toLocaleTimeString(),
          event: 'tab_switch',
          details: `AUTO-TERMINATED & DISQUALIFIED: ${reason}`,
        },
      ],
      status: 'evaluated',
      teacherFeedback: `DISQUALIFIED: Multiple exam proctoring security breaches detected (${reason}). Paper auto-submitted.`,
    };

    try {
      await DataService.saveSubmission(submission);
      setSubmissionError('');
      setIsDisqualified(true);
      setIsExamCompleted(true);
      exitFullscreen();
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : 'Disqualification report could not be saved to Firebase.');
      setIsSubmitting(false);
    }
  };

  // Timer countdown
  useEffect(() => {
    if (!hasStarted || isExamCompleted || isDisqualified) return;
    if (secondsRemaining <= 0) {
      handleFinalSubmit();
      return;
    }
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [hasStarted, secondsRemaining, isExamCompleted, isDisqualified]);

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

  // Normal submit and evaluate
  const handleFinalSubmit = async () => {
    if (isSubmitting || isExamCompleted) return;
    setIsSubmitting(true);
    setSubmissionError('');
    if (!user?.studentId || !student) {
      setSubmissionError('Your Firebase account is not linked to an active student profile.');
      setIsSubmitting(false);
      return;
    }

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
      studentId: user.studentId,
      studentName: user.name,
      batch: student.tuitionBatch,
      studyingClass: student.studyingClass,
      answers,
      score: totalScore,
      totalMarks,
      percentage,
      submittedAt: new Date().toLocaleString(),
      durationTakenMinutes: Math.round((test.durationMinutes * 60 - secondsRemaining) / 60),
      suspiciousActivityLogs: suspiciousLogs,
      status: test.questions.some((q) => q.type === 'descriptive') ? 'pending_evaluation' : 'evaluated',
      teacherFeedback: 'Submitted online successfully under secure examination protocol.',
    };

    try {
      await DataService.saveSubmission(submission);
      setIsExamCompleted(true);
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (e) {}
      exitFullscreen();
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : 'Exam answers could not be saved to Firebase.');
    } finally {
      setIsSubmitting(false);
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
      className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col font-sans select-none overflow-hidden touch-manipulation"
      style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
    >
      {/* 1. PRE-EXAM ENTRY GATE (Mandatory Fullscreen for Phone & Laptop) */}
      {!hasStarted && (
        <div className="fixed inset-0 z-60 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-slate-900 border border-indigo-500/40 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl text-center">
            <div className="w-16 h-16 rounded-3xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/30">
              <ShieldAlert className="w-9 h-9" />
            </div>

            <div>
              <span className="px-3 py-1 bg-indigo-500/20 text-indigo-400 rounded-full text-[11px] font-bold uppercase tracking-wider">
                Proctored Examination Hall
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-2">
                {test.title}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {test.subjectName} • {test.durationMinutes} Minutes • {test.totalMarks} Marks
              </p>
            </div>

            {/* Device-Specific Anti-Cheating Instructions */}
            <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800 text-left space-y-3 text-xs text-slate-300">
              <div className="font-bold text-slate-200 flex items-center gap-2">
                <Laptop className="w-4 h-4 text-indigo-400" />
                <span>Laptop / Desktop Security Rules:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-slate-400 text-[11px]">
                <li>Entering full-screen mode is mandatory.</li>
                <li>Alt+Tab, minimizing, or switching browser tabs is strictly logged.</li>
                <li>Copy, paste, inspect element (F12) and shortcuts are completely disabled.</li>
              </ul>

              <div className="font-bold text-slate-200 flex items-center gap-2 pt-2 border-t border-slate-800/80">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span>Mobile Phone / Tablet Security Rules:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-slate-400 text-[11px]">
                <li>Keep the phone upright and do not exit browser view.</li>
                <li>Split screen, app drawer swipe, or notification tray pulldown will immediately activate the Privacy Shield.</li>
                <li>3 proctoring alerts will auto-disqualify and submit your exam immediately.</li>
              </ul>
            </div>

            <button
              onClick={enterFullscreen}
              className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 font-extrabold text-sm rounded-2xl shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-transform active:scale-95"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Enter Full Screen & Start Examination</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. PRIVACY CURTAIN (BLANK SCREEN WHEN FOCUS IS LOST) */}
      {isWindowBlurred && hasStarted && !isExamCompleted && !isDisqualified && (
        <div className="fixed inset-0 z-55 bg-black/95 backdrop-blur-3xl flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-3xl bg-rose-500/20 text-rose-500 flex items-center justify-center mb-4 border border-rose-500/30 animate-pulse">
            <EyeOff className="w-9 h-9" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-rose-400 uppercase tracking-widest">
            Privacy Shield Activated
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mt-2">
            The exam questions have been blanked out because your window or browser tab lost focus. Focus loss is permanently recorded.
          </p>
          <div className="mt-4 px-4 py-2 bg-rose-950/80 border border-rose-800 rounded-xl font-mono text-xs font-bold text-rose-300">
            Recorded Violations: {tabSwitchCount} / 3
          </div>
          <button
            onClick={() => {
              setIsWindowBlurred(false);
              enterFullscreen();
            }}
            className="mt-6 px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-lg transition-transform active:scale-95"
          >
            Acknowledge & Return to Exam
          </button>
        </div>
      )}

      {/* Top Examination Security Header */}
      <header className="px-4 sm:px-6 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="p-1 sm:p-1.5 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30 flex items-center gap-1 text-[11px] font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="hidden xs:inline">Secure Exam Mode</span>
          </div>
          <div>
            <h2 className="font-bold text-xs sm:text-sm tracking-wide text-white truncate max-w-[150px] sm:max-w-md">
              {test.title}
            </h2>
            <span className="text-[10px] sm:text-[11px] text-slate-400">
              {test.subjectName} • {test.totalMarks} Marks
            </span>
          </div>
        </div>

        {/* Center / Right: Timer & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-xl border font-mono font-bold text-xs sm:text-sm shadow-sm ${
              secondsRemaining < 300
                ? 'bg-rose-950/80 border-rose-600 text-rose-400 animate-pulse'
                : 'bg-slate-800 border-slate-700 text-amber-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{formatTimer(secondsRemaining)}</span>
          </div>

          {/* Fullscreen indicator / Toggle */}
          {!isFullscreen && (
            <button
              onClick={enterFullscreen}
              className="hidden sm:flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold rounded-xl"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Full Screen</span>
            </button>
          )}

          {/* Submit Exam Button */}
          <button
            disabled={isSubmitting || isExamCompleted}
            onClick={() => {
              if (window.confirm('Are you sure you want to finalize and submit this examination?')) {
                handleFinalSubmit();
              }
            }}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit</span>
          </button>
        </div>
      </header>

      {/* Main Examination View or Completion Screen */}
      {submissionError && (
        <div role="alert" className="mx-4 mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {submissionError}
        </div>
      )}
      {!isExamCompleted ? (
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Question Paper Workspace */}
          <div className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto space-y-6 flex flex-col justify-between">
            <div className="space-y-6 max-w-3xl mx-auto w-full">
              {/* Question Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-xs">
                    Question {currentQIndex + 1} of {test.questions.length}
                  </span>
                  <span className="text-xs text-slate-400 uppercase font-semibold truncate max-w-[120px] sm:max-w-none">
                    {currentQ?.section || 'Section A'}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-slate-300">
                  {currentQ?.marks} Marks
                </span>
              </div>

              {/* Question Text */}
              {currentQ && (
                <div className="text-sm sm:text-base font-semibold text-slate-100 leading-relaxed">
                  {currentQ.questionText}
                </div>
              )}

              {/* Answer Choices */}
              {currentQ && (currentQ.type === 'mcq' || currentQ.type === 'true_false') && (
                <div className="space-y-2.5 sm:space-y-3 pt-2">
                  {currentQ.options?.map((option, idx) => {
                    const isSelected = answers[currentQ.id] === option;
                    return (
                      <div
                        key={idx}
                        onClick={() => handleAnswerSelect(currentQ.id, option)}
                        className={`p-3.5 sm:p-4 rounded-2xl border cursor-pointer transition-all flex items-center gap-3 active:scale-[0.99] ${
                          isSelected
                            ? 'bg-indigo-600/30 border-indigo-500 text-white font-semibold ring-2 ring-indigo-500/50'
                            : 'bg-slate-900 border-slate-800 hover:bg-slate-850 text-slate-300'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs shrink-0 ${
                            isSelected
                              ? 'border-indigo-400 bg-indigo-600 text-white'
                              : 'border-slate-600'
                          }`}
                        >
                          {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                        <span className="text-xs sm:text-sm leading-relaxed">{option}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Descriptive / Short Answer Text Area */}
              {currentQ && (currentQ.type === 'descriptive' || currentQ.type === 'short') && (
                <div className="space-y-2 pt-2">
                  <label className="block text-xs font-medium text-slate-400">
                    Write your complete step-by-step solution / answer:
                  </label>
                  <textarea
                    rows={6}
                    value={(answers[currentQ.id] as string) || ''}
                    onChange={(e) => handleAnswerSelect(currentQ.id, e.target.value)}
                    placeholder="Type your explanation, formulae, and answer here..."
                    className="w-full p-4 bg-slate-900 border border-slate-800 rounded-2xl text-xs sm:text-sm leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}
            </div>

            {/* Bottom Question Navigation Controls */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800 max-w-3xl mx-auto w-full gap-2">
              <button
                disabled={currentQIndex === 0}
                onClick={() => setCurrentQIndex((prev) => Math.max(0, prev - 1))}
                className="flex items-center gap-1 px-3 sm:px-4 py-2 bg-slate-850 hover:bg-slate-800 disabled:opacity-40 rounded-xl text-xs font-semibold"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden xs:inline">Previous</span>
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
                <span className="hidden xs:inline">
                  {markedForReview.has(currentQIndex) ? 'Marked' : 'Review'}
                </span>
              </button>

              <button
                disabled={currentQIndex === test.questions.length - 1}
                onClick={() => setCurrentQIndex((prev) => Math.min(test.questions.length - 1, prev + 1))}
                className="flex items-center gap-1 px-3 sm:px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 rounded-xl text-xs font-semibold"
              >
                <span className="hidden xs:inline">Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Question Palette & Proctoring Status */}
          <div className="w-full md:w-72 bg-slate-900 border-t md:border-t-0 md:border-l border-slate-800 p-4 sm:p-5 flex flex-col justify-between max-h-48 md:max-h-none overflow-y-auto">
            <div className="space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">
                Question Palette
              </h3>

              <div className="grid grid-cols-6 md:grid-cols-4 gap-1.5 sm:gap-2">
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
                      className={`h-9 sm:h-10 rounded-xl flex items-center justify-center text-xs transition-transform active:scale-95 ${bgClass}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Legend (desktop) */}
              <div className="hidden md:block space-y-1.5 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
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
            <div className="p-3 bg-slate-850 rounded-2xl border border-slate-800 text-xs space-y-1 mt-3">
              <div className="flex items-center justify-between text-slate-400">
                <span>Tab/Focus Alerts:</span>
                <span className={`font-bold ${tabSwitchCount > 0 ? 'text-rose-400 font-mono' : 'text-emerald-400'}`}>
                  {tabSwitchCount} / 3 Max
                </span>
              </div>
              <p className="text-[10px] text-slate-500">
                3 alert limit: automatic test disqualification and lock.
              </p>
            </div>
          </div>
        </div>
      ) : isDisqualified ? (
        /* Disqualification Screen */
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full p-8 bg-slate-900 border-2 border-rose-600 rounded-3xl space-y-4 shadow-2xl">
            <div className="w-16 h-16 rounded-3xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto border border-rose-500/40">
              <AlertTriangle className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-extrabold text-rose-400 uppercase tracking-wide">
              Examination Disqualified
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              This examination session was auto-terminated because the system recorded 3 or more unauthorized window blur, tab switch, or proctoring violations.
            </p>
            <div className="p-3 bg-rose-950/60 rounded-xl border border-rose-900 text-left text-[11px] text-rose-300 space-y-1">
              <div>• Status: Disqualified & Auto-Submitted</div>
              <div>• Violations: {tabSwitchCount} Events Recorded</div>
              <div>• Report: Forwarded to Tuition Main Administrator</div>
            </div>
            <button
              onClick={() => {
                onClose();
                onSubmitted();
              }}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 font-bold text-xs rounded-xl transition-colors"
            >
              Exit to Student Portal
            </button>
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
              Your examination answers have been securely recorded. The administrator will evaluate your paper and release final marks on your dashboard.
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
      {showWarningModal && !isDisqualified && !isExamCompleted && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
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
              <div className="mt-3 p-2.5 bg-rose-950/60 border border-rose-800 rounded-xl text-xs font-mono font-bold text-rose-300">
                Warning Violation {tabSwitchCount} of 3 Allowed
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                If you switch tabs or lose window focus 3 times, your exam will be automatically cancelled and disqualified.
              </p>
            </div>
            <button
              onClick={() => {
                setShowWarningModal(false);
                setIsWindowBlurred(false);
                enterFullscreen();
              }}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-lg"
            >
              I Understand & Resume Examination
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
