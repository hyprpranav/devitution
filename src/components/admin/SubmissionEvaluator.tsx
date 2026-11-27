import React, { useState } from 'react';
import { TestSubmission, Test } from '../../types';
import { DataService } from '../../services/dataService';
import { AIService } from '../../services/aiService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  ClipboardCheck,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  Award,
  User,
  Clock,
  Save,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';

export const SubmissionEvaluator: React.FC = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const [submissions, setSubmissions] = useState<TestSubmission[]>(() => DataService.getSubmissions());
  const tests = DataService.getTests();

  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string>(() => submissions[0]?.id || '');
  const [activeTabFilter, setActiveTabFilter] = useState<'all' | 'pending' | 'evaluated'>('all');

  const selectedSub = submissions.find((s) => s.id === selectedSubmissionId) || submissions[0];
  const linkedTest = tests.find((t) => t.id === selectedSub?.testId);

  // Evaluation Form state for the active submission
  const [scoreInput, setScoreInput] = useState<number>(selectedSub?.score || 0);
  const [feedbackInput, setFeedbackInput] = useState<string>(selectedSub?.teacherFeedback || '');
  const [isAiEvaluating, setIsAiEvaluating] = useState(false);

  const refreshList = () => {
    setSubmissions(DataService.getSubmissions());
  };

  const handleSelectSubmission = (sub: TestSubmission) => {
    setSelectedSubmissionId(sub.id);
    setScoreInput(sub.score);
    setFeedbackInput(sub.teacherFeedback || '');
  };

  const handleSaveEvaluation = async () => {
    if (!selectedSub) return;
    const totalMarks = selectedSub.totalMarks || 20;
    const percentage = Math.round((Number(scoreInput) / totalMarks) * 100);

    const updated: TestSubmission = {
      ...selectedSub,
      score: Number(scoreInput),
      percentage,
      teacherFeedback: feedbackInput,
      status: 'evaluated',
      evaluatedBy: user?.name || 'Evaluator',
    };

    try {
      await DataService.saveSubmission(updated);
      refreshList();
      alert(language === 'ta' ? 'மதிப்பீடு சேமிக்கப்பட்டு வெளியிடப்பட்டது!' : 'Evaluation saved and published to student!');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Evaluation could not be saved to Firebase.');
    }
  };

  const handleAIAssist = async () => {
    if (!selectedSub || !linkedTest) return;
    setIsAiEvaluating(true);
    try {
      // Find a descriptive answer
      const descQ = linkedTest.questions.find((q) => q.type === 'descriptive' || q.type === 'short');
      const studentAns = descQ ? (selectedSub.answers[descQ.id] as string) || '' : 'Detailed conceptual answer';

      const result = await AIService.evaluateDescriptiveAnswer(
        descQ?.questionText || 'Scientific principle and derivation',
        studentAns,
        descQ?.marks || 5
      );

      setScoreInput((prev) => Math.min(prev + result.suggestedScore, selectedSub.totalMarks));
      setFeedbackInput(
        (prev) => (prev ? `${prev} • ${result.feedback}` : `AI Feedback Suggestion: ${result.feedback}`)
      );
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiEvaluating(false);
    }
  };

  const filteredSubs = submissions.filter((s) => {
    if (activeTabFilter === 'pending') return s.status === 'pending_evaluation';
    if (activeTabFilter === 'evaluated') return s.status === 'evaluated';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'விடைத்தாள் மதிப்பீடு & மதிப்பெண் வெளியீடு' : 'Student Answer Evaluation & Grading'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'மாணவர் சமர்ப்பித்த விடைகளை மதிப்பாய்வு செய்து AI உதவியுடன் மதிப்பெண் மற்றும் கருத்துரை வழங்குங்கள்'
              : 'Evaluate test answers, inspect suspicious proctoring events, award scores with AI feedback suggestions.'}
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
          <button
            onClick={() => setActiveTabFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              activeTabFilter === 'all'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            All ({submissions.length})
          </button>
          <button
            onClick={() => setActiveTabFilter('pending')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              activeTabFilter === 'pending'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Pending ({submissions.filter((s) => s.status === 'pending_evaluation').length})
          </button>
          <button
            onClick={() => setActiveTabFilter('evaluated')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              activeTabFilter === 'evaluated'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Evaluated ({submissions.filter((s) => s.status === 'evaluated').length})
          </button>
        </div>
      </div>

      {/* Main 2 Column Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Submissions List */}
        <div className="space-y-3">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Select Student Submission:
          </span>
          <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
            {filteredSubs.map((sub) => {
              const isSelected = sub.id === selectedSub?.id;
              return (
                <div
                  key={sub.id}
                  onClick={() => handleSelectSubmission(sub)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/60 border-indigo-500 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-xs">{sub.studentName}</h4>
                      <p className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">
                        {sub.studentId} • {sub.studyingClass}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                        sub.status === 'evaluated'
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {sub.status === 'evaluated' ? 'Graded' : 'Pending'}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 truncate">
                    {sub.testTitle}
                  </p>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 font-mono">
                    <span>Score: {sub.score} / {sub.totalMarks}</span>
                    <span>{sub.percentage}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 2 Columns: Selected Submission Detailed Evaluation */}
        {selectedSub && (
          <div className="lg:col-span-2 space-y-5">
            {/* Submission Info Banner */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {selectedSub.subjectName}
                  </span>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    {selectedSub.testTitle}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Student: <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedSub.studentName}</span> ({selectedSub.studentId})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block uppercase">Current Score</span>
                    <span className="font-extrabold text-lg text-indigo-600 dark:text-indigo-400">
                      {selectedSub.score} / {selectedSub.totalMarks}
                    </span>
                  </div>
                </div>
              </div>

              {/* Suspicious Proctoring Logs Alert if any */}
              {selectedSub.suspiciousActivityLogs && selectedSub.suspiciousActivityLogs.length > 0 && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Proctoring Alerts Logged During Exam:</span>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[11px]">
                      {selectedSub.suspiciousActivityLogs.map((log, i) => (
                        <li key={i}>
                          [{log.timestamp}] {log.event}: {log.details}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Answers Breakdown */}
              <div className="space-y-4 pt-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                  Submitted Answers & Model Key
                </h4>

                {linkedTest?.questions.map((q, idx) => {
                  const studentAnswer = selectedSub.answers[q.id];
                  const isCorrect = String(studentAnswer).trim() === String(q.correctAnswer).trim();

                  return (
                    <div
                      key={q.id || idx}
                      className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between">
                        <span className="font-bold text-slate-900 dark:text-white">
                          Q{idx + 1}. {q.questionText}
                        </span>
                        <span className="text-slate-400 text-[11px] font-mono shrink-0">
                          {q.marks} Marks
                        </span>
                      </div>

                      {/* Student's Answer */}
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block mb-0.5">
                          Student's Answer:
                        </span>
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {studentAnswer ? String(studentAnswer) : '(No response provided)'}
                        </p>
                      </div>

                      {/* Model Answer / Key */}
                      {q.correctAnswer && (
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            Model Key:
                          </span>
                          <span>{String(q.correctAnswer)}</span>
                          {q.type === 'mcq' && (
                            <span
                              className={`px-1.5 py-0.2 rounded font-bold text-[9px] uppercase ${
                                isCorrect
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {isCorrect ? 'Match (+1)' : 'Mismatch'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Administrator Grading & AI Feedback Form */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                    Award Marks & Feedback
                  </h4>
                  <button
                    type="button"
                    onClick={handleAIAssist}
                    disabled={isAiEvaluating}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold rounded-xl text-xs hover:bg-indigo-100 transition-colors"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isAiEvaluating ? 'animate-spin' : ''}`} />
                    <span>{isAiEvaluating ? 'AI Analyzing Answer...' : 'AI Evaluation Suggestion'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Final Score Awarded *
                    </label>
                    <input
                      type="number"
                      max={selectedSub.totalMarks}
                      value={scoreInput}
                      onChange={(e) => setScoreInput(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-extrabold text-sm text-indigo-600"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Constructive Feedback for Student *
                    </label>
                    <input
                      type="text"
                      value={feedbackInput}
                      onChange={(e) => setFeedbackInput(e.target.value)}
                      placeholder="e.g. Well written! Keep practicing numerical calculations."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={handleSaveEvaluation}
                    className="flex items-center gap-1.5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    <span>Publish Marks & Feedback</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
