import React, { useState } from 'react';
import { Assignment, AssignmentSubmission, Subject } from '../../types';
import { DataService } from '../../services/dataService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  CheckSquare,
  Plus,
  Calendar,
  Clock,
  FileText,
  Upload,
  CheckCircle,
  X,
  Trash2,
  Users,
  Award,
} from 'lucide-react';

export const AssignmentManager: React.FC = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const subjects = DataService.getSubjects();
  const classes = [...new Set(subjects.map((subject) => subject.studyingClass))];

  const [assignments, setAssignments] = useState<Assignment[]>(() => DataService.getAssignments());
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>(() => DataService.getAssignmentSubmissions());

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'assignments' | 'daily' | 'submissions'>('assignments');

  // Form State
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [studyingClass, setStudyingClass] = useState('');
  const [deadline, setDeadline] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return `${date.toISOString().slice(0, 10)} 18:00`;
  });
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [totalMarks, setTotalMarks] = useState(10);
  const [isDaily, setIsDaily] = useState(false);

  // Grade Modal State
  const [gradingSub, setGradingSub] = useState<AssignmentSubmission | null>(null);
  const [gradeScore, setGradeScore] = useState<number>(0);
  const [gradeFeedback, setGradeFeedback] = useState<string>('');
  const [error, setError] = useState('');

  const refreshAll = () => {
    setAssignments(DataService.getAssignments());
    setSubmissions(DataService.getAssignmentSubmissions());
  };

  const selectedSubject = subjects.find((s) => s.id === subjectId) || subjects[0];

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !selectedSubject || !user || !studyingClass.trim() ||
      !Number.isFinite(totalMarks) || totalMarks < 1) {
      setError('Enter a title, choose a Firebase subject and class, enter positive total marks, and sign in as an administrator.');
      return;
    }

    const newAsg: Assignment = {
      id: 'asg-' + Date.now(),
      title,
      subjectId,
      subjectName: selectedSubject.name,
      studyingClass,
      batch: '',
      deadline,
      description,
      instructions,
      totalMarks: Number(totalMarks),
      assignedType: 'class',
      assignedTargets: [studyingClass],
      isDailyAssessment: isDaily,
      createdBy: user.name,
      createdAt: new Date().toISOString().split('T')[0],
    };

    try {
      await DataService.saveAssignment(newAsg);
      setIsAddOpen(false);
      refreshAll();
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Assignment could not be saved to Firebase.');
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    if (window.confirm('Delete this task?')) {
      try {
        await DataService.deleteAssignment(id);
        refreshAll();
        setError('');
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Assignment could not be deleted from Firebase.');
      }
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingSub || gradeScore < 0 || gradeScore > gradingSub.totalMarks) {
      setError('Enter a grade between 0 and the assignment total marks.');
      return;
    }

    const updated: AssignmentSubmission = {
      ...gradingSub,
      score: Number(gradeScore),
      feedback: gradeFeedback,
      status: 'graded',
      gradedBy: user?.name || '',
      gradedAt: new Date().toLocaleString(),
    };

    try {
      await DataService.saveAssignmentSubmission(updated);
      setGradingSub(null);
      refreshAll();
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Grade could not be saved to Firebase.');
    }
  };

  const regularAssignments = assignments.filter((a) => !a.isDailyAssessment);
  const dailyAssessments = assignments.filter((a) => a.isDailyAssessment);

  return (
    <div className="space-y-6">
      {error && <div role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'வீட்டுப்பாடங்கள் & தினசரி மதிப்பீடுகள்' : 'Assignments & Daily Assessments'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'பணிகளை ஒதுக்குதல், காலக்கெடு நிர்ணயித்தல், விடைத்தாள்களை மதிப்பீடு செய்தல்'
              : 'Create homework tasks and short daily quizzes, review submitted student work, and grade with feedback.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Tab Navigation */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
            <button
              onClick={() => setActiveTab('assignments')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeTab === 'assignments'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Assignments ({regularAssignments.length})
            </button>
            <button
              onClick={() => setActiveTab('daily')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeTab === 'daily'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Daily Assessments ({dailyAssessments.length})
            </button>
            <button
              onClick={() => setActiveTab('submissions')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeTab === 'submissions'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Submissions ({submissions.length})
            </button>
          </div>

          <button
            onClick={() => {
              setIsDaily(activeTab === 'daily');
              setIsAddOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      {/* Tab: Assignments / Daily List */}
      {(activeTab === 'assignments' || activeTab === 'daily') && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(activeTab === 'assignments' ? regularAssignments : dailyAssessments).map((asg) => (
            <div
              key={asg.id}
              className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-4 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    {asg.subjectName}
                  </span>
                  <span className="font-bold text-xs text-indigo-600 dark:text-indigo-400">
                    {asg.totalMarks} Marks
                  </span>
                </div>

                <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug">
                  {asg.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {asg.description}
                </p>

                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 text-[11px] space-y-1 text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Deadline: {asg.deadline}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Class: {asg.studyingClass} • {asg.batch}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
                <span className="text-[11px] text-slate-400">By {asg.createdBy}</span>
                <button
                  onClick={() => handleDeleteAssignment(asg.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Submissions Evaluation Table */}
      {activeTab === 'submissions' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Task Title</th>
                  <th className="py-3 px-4">Submission Text & File</th>
                  <th className="py-3 px-4">Submitted At</th>
                  <th className="py-3 px-4">Marks Awarded</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {submissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900 dark:text-white">{sub.studentName}</p>
                      <span className="text-[10px] text-slate-400 font-mono">{sub.studentId}</span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                      {sub.assignmentTitle}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="truncate text-slate-600 dark:text-slate-300">{sub.submissionText}</p>
                      {sub.fileName && (
                        <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono block mt-0.5">
                          Attachment: {sub.fileName}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">{sub.submittedAt}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">
                        {sub.score !== undefined ? `${sub.score} / ${sub.totalMarks}` : 'Ungraded'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setGradingSub(sub);
                          setGradeScore(sub.score || sub.totalMarks);
                          setGradeFeedback(sub.feedback || 'Good work!');
                        }}
                        className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold rounded-lg hover:bg-emerald-100"
                      >
                        Grade & Feedback
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Create Assignment */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 my-6 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Create {isDaily ? 'Daily Assessment' : 'Assignment'}
              </h3>
              <button onClick={() => setIsAddOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSaveAssignment} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Solve Exercise 4.2 Quadratic Equations"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Subject</label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>{sub.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Total Marks</label>
                  <input
                    type="number"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Standard / Class</label>
                  <select
                    value={studyingClass}
                    onChange={(e) => setStudyingClass(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                  >
                    <option value="">Select a class</option>
                    {classes.map((className) => <option key={className} value={className}>{className}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Deadline Date & Time</label>
                  <input
                    type="text"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Description & Questions</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specific questions to complete..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Student Instructions</label>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Add any instructions for this task."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 text-slate-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
                >
                  Save & Publish Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Grade Submission */}
      {gradingSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                Grade: {gradingSub.studentName}
              </h4>
              <button onClick={() => setGradingSub(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSaveGrade} className="space-y-3">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Submitted Answer:</span>
                <p className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                  {gradingSub.submissionText}
                </p>
              </div>
              <div>
                <label className="block font-semibold mb-1">Marks Awarded (out of {gradingSub.totalMarks})</label>
                <input
                  type="number"
                  max={gradingSub.totalMarks}
                  value={gradeScore}
                  onChange={(e) => setGradeScore(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl font-bold text-indigo-600"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Administrator Remarks & Feedback</label>
                <input
                  type="text"
                  value={gradeFeedback}
                  onChange={(e) => setGradeFeedback(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setGradingSub(null)} className="px-4 py-2 text-slate-500">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl">
                  Save Evaluation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
