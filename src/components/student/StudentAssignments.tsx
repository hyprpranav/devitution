import React, { useState } from 'react';
import { Assignment, AssignmentSubmission } from '../../types';
import { DataService } from '../../services/dataService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  CheckSquare,
  Clock,
  Send,
  Upload,
  CheckCircle2,
  FileText,
  X,
  Award,
} from 'lucide-react';

export const StudentAssignments: React.FC = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  ) || DataService.getStudents()[0];

  const [assignments, setAssignments] = useState<Assignment[]>(() =>
    DataService.getAssignments().filter((a) => a.studyingClass === student?.studyingClass)
  );

  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>(() =>
    DataService.getAssignmentSubmissions().filter((s) => s.studentId === student?.studentId)
  );

  const [submittingTask, setSubmittingTask] = useState<Assignment | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [fileName, setFileName] = useState('');

  const refreshAll = () => {
    setAssignments(
      DataService.getAssignments().filter((a) => a.studyingClass === student?.studyingClass)
    );
    setSubmissions(
      DataService.getAssignmentSubmissions().filter((s) => s.studentId === student?.studentId)
    );
  };

  const getSubmission = (asgId: string) => {
    return submissions.find((s) => s.assignmentId === asgId);
  };

  const handleOpenSubmit = (asg: Assignment) => {
    setSubmittingTask(asg);
    const existing = getSubmission(asg.id);
    setAnswerText(existing?.submissionText || '');
    setFileName(existing?.fileName || `${student?.name?.replace(/\s+/g, '_')}_HW.pdf`);
  };

  const handleSubmitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingTask || !answerText.trim()) return;

    const submission: AssignmentSubmission = {
      id: 'asg-sub-' + Date.now(),
      assignmentId: submittingTask.id,
      assignmentTitle: submittingTask.title,
      subjectName: submittingTask.subjectName,
      studentId: student?.studentId || 'DEV-2026-001',
      studentName: student?.name || 'Student',
      submissionText: answerText,
      fileName,
      fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      submittedAt: new Date().toLocaleString(),
      status: 'submitted',
      totalMarks: submittingTask.totalMarks,
    };

    DataService.saveAssignmentSubmission(submission);
    setSubmittingTask(null);
    refreshAll();
    alert('Assignment submitted successfully for teacher grading!');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          {language === 'ta' ? 'வீட்டுப்பாடங்கள் & தினசரி ஒப்படைப்புகள்' : 'Assignments & Daily Assessments'}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {language === 'ta'
            ? 'ஒதுக்கப்பட்ட பணிகளை முடித்து விடைகளை சமர்ப்பித்து ஆசிரியர் மதிப்பெண் பெறுங்கள்'
            : 'View assigned homework and daily quizzes, submit handwritten notes / typed solutions, and review teacher feedback.'}
        </p>
      </div>

      {/* Grid of Tasks */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {assignments.map((asg) => {
          const submission = getSubmission(asg.id);
          const isSubmitted = !!submission;
          const isGraded = submission?.status === 'graded';

          return (
            <div
              key={asg.id}
              className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    {asg.subjectName}
                  </span>

                  {isGraded ? (
                    <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Graded: {submission.score}/{asg.totalMarks}</span>
                    </span>
                  ) : isSubmitted ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                      Under Evaluation
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                      Pending
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug">
                  {asg.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {asg.description}
                </p>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-[11px] space-y-1 text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Deadline: {asg.deadline}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Total Marks: {asg.totalMarks}</span>
                  </div>
                </div>

                {isGraded && submission.feedback && (
                  <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 space-y-0.5">
                    <span className="font-bold block text-[10px] uppercase">Teacher Feedback:</span>
                    <p className="italic">{submission.feedback}</p>
                  </div>
                )}
              </div>

              {/* Submit Action */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => handleOpenSubmit(asg)}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl transition-colors ${
                    isSubmitted
                      ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitted ? 'Edit / Resubmit Answer' : 'Submit Assignment'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Submit Assignment Modal */}
      {submittingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 my-6 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Submit: {submittingTask.title}
              </h3>
              <button onClick={() => setSubmittingTask(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSubmitAnswer} className="space-y-4">
              <div>
                <label className="block font-semibold mb-1">Your Solution / Explanation *</label>
                <textarea
                  rows={6}
                  required
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Type your derivation steps, calculations, or answer notes here..."
                  className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl leading-relaxed focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Simulated Attachment File Name (PDF / Image)</label>
                <input
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  placeholder="Homework_Scan.pdf"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSubmittingTask(null)}
                  className="px-4 py-2 text-slate-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit to Teacher</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
