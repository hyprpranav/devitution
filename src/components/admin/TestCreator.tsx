import React, { useState } from 'react';
import { Test, Question, Subject, QuestionType } from '../../types';
import { DataService } from '../../services/dataService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  FileSpreadsheet,
  Plus,
  Trash2,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  AlertCircle,
  Save,
  BookOpen,
  HelpCircle,
  Eye,
  X,
} from 'lucide-react';

interface TestCreatorProps {
  initialQuestions?: Question[];
  onFinish?: () => void;
}

export const TestCreator: React.FC<TestCreatorProps> = ({
  initialQuestions = [],
  onFinish,
}) => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const subjects = DataService.getSubjects();
  const students = DataService.getStudents();
  const bankQuestions = DataService.getQuestions();

  const [testList, setTestList] = useState<Test[]>(() => DataService.getTests());
  const [isCreating, setIsCreating] = useState(initialQuestions.length > 0);

  // New Test State
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [chapterTopic, setChapterTopic] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [endTime, setEndTime] = useState('');
  const [instructions, setInstructions] = useState(
    '1. Full-screen mode is required. 2. Tab switching will trigger cheating warnings and notify the instructor. 3. Answers are auto-submitted on timer expiration.'
  );
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [negativeMarkValue, setNegativeMarkValue] = useState(0.25);
  const [attemptsAllowed, setAttemptsAllowed] = useState(1);
  const [assignedType, setAssignedType] = useState<'all' | 'class' | 'batch' | 'students'>('class');
  const [assignedTarget, setAssignedTarget] = useState('');
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);

  // Manual Question Add
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [newQText, setNewQText] = useState('');
  const [newQType, setNewQType] = useState<QuestionType>('mcq');
  const [newQOptions, setNewQOptions] = useState<string[]>(['', '', '', '']);
  const [newQCorrect, setNewQCorrect] = useState('');
  const [newQMarks, setNewQMarks] = useState(1);
  const [newQSection, setNewQSection] = useState('Section A');

  // Bank Questions Import modal
  const [showBankModal, setShowBankModal] = useState(false);

  const selectedSubject = subjects.find((s) => s.id === subjectId) || subjects[0];
  const assignmentTargets = assignedType === 'class'
    ? [...new Set(subjects.map((subject) => subject.studyingClass).filter(Boolean))]
    : [...new Set(students.map((student) => student.tuitionBatch).filter((batch): batch is string => !!batch))];
  const totalCalculatedMarks = questions.reduce((acc, curr) => acc + (curr.marks || 1), 0);

  const handleAddQuestionFromModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubject || !newQText.trim() || !newQCorrect.trim() ||
      (newQType === 'mcq' && newQOptions.some((option) => !option.trim()))) {
      alert('Select a subject and enter the question, answer key, and all MCQ options.');
      return;
    }
    const created: Question = {
      id: 'q-manual-' + Date.now(),
      subjectId: selectedSubject.id,
      questionNumber: questions.length + 1,
      questionText: newQText,
      type: newQType,
      options: newQType === 'mcq' || newQType === 'true_false' ? newQOptions : undefined,
      correctAnswer: newQCorrect,
      marks: Number(newQMarks) || 1,
      section: newQSection,
    };
    setQuestions([...questions, created]);
    setShowQuestionModal(false);
    setNewQText('');
  };

  const handleImportBankQuestions = (selectedIds: string[]) => {
    const toImport = bankQuestions.filter((q) => selectedIds.includes(q.id));
    setQuestions([...questions, ...toImport]);
    setShowBankModal(false);
  };

  const handleSaveTest = async (isPublish: boolean) => {
    if (!title.trim() || !selectedSubject || !user) {
      alert('Enter a test title, choose a Firebase subject, and sign in as an administrator.');
      return;
    }
    if (questions.length === 0) {
      alert('Please add at least one question to the examination');
      return;
    }
    if (assignedType !== 'all' && !assignedTarget) {
      alert('Choose a class or batch for this test.');
      return;
    }

    const testToSave: Test = {
      id: 'test-' + Date.now(),
      title,
      subjectId,
      subjectName: selectedSubject.name,
      chapterTopic,
      totalMarks: totalCalculatedMarks,
      durationMinutes: Number(durationMinutes) || 30,
      startDate,
      startTime,
      endDate,
      endTime,
      instructions,
      negativeMarking,
      negativeMarkValue: negativeMarking ? Number(negativeMarkValue) : undefined,
      attemptsAllowed: Number(attemptsAllowed) || 1,
      assignedType,
      assignedTargets: assignedType === 'all' ? [] : [assignedTarget],
      questions,
      isPublished: isPublish,
      resultsReleased: false,
      createdBy: user.name,
      createdAt: new Date().toISOString().split('T')[0],
    };

    try {
      await DataService.saveTest(testToSave);
      setTestList(DataService.getTests());
      setIsCreating(false);
      if (onFinish) onFinish();
      alert(`Test "${title}" saved and ${isPublish ? 'published' : 'drafted'} successfully!`);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Test could not be saved to Firebase.');
    }
  };

  const handleTogglePublish = async (t: Test) => {
    const updated = { ...t, isPublished: !t.isPublished };
    try {
      await DataService.saveTest(updated);
      setTestList(DataService.getTests());
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Test could not be updated in Firebase.');
    }
  };

  const handleToggleResults = async (t: Test) => {
    const updated = { ...t, resultsReleased: !t.resultsReleased };
    try {
      await DataService.saveTest(updated);
      setTestList(DataService.getTests());
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Test results could not be updated in Firebase.');
    }
  };

  const handleDeleteTest = async (id: string) => {
    if (window.confirm('Delete this test?')) {
      try {
        await DataService.deleteTest(id);
        setTestList(DataService.getTests());
      } catch (error) {
        alert(error instanceof Error ? error.message : 'Test could not be deleted from Firebase.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'தேர்வுகள் & வினாத்தாள் மேலாண்மை' : 'Test & Online Examination System'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'தேர்வுகளை உருவாக்குதல், மாணவர் தேர்வு செய்தல், கால அளவு, தானியங்கி சமர்ப்பிப்பு மற்றும் முடிவுகள் வெளியீடு'
              : 'Create timed online tests, assign to class/batch, configure security window, and publish evaluated marks.'}
          </p>
        </div>

        {!isCreating ? (
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{t('createTest')}</span>
          </button>
        ) : (
          <button
            onClick={() => setIsCreating(false)}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Back to Tests List
          </button>
        )}
      </div>

      {/* Main View: List or Creation Form */}
      {!isCreating ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {testList.map((test) => (
            <div
              key={test.id}
              className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-4 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    {test.subjectName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 text-[9px] font-bold rounded-full uppercase ${
                        test.isPublished
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {test.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug">
                    {test.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{test.chapterTopic}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Duration</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {test.durationMinutes} Mins
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Marks</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {test.totalMarks} Marks
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Questions</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {test.questions.length} Items
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Attempts</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {test.attemptsAllowed} (Locked)
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Window: {test.startDate} to {test.endDate}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Assigned: {test.assignedTargets.join(', ')}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <button
                  onClick={() => handleToggleResults(test)}
                  className={`text-[11px] font-semibold px-2 py-1 rounded-lg transition-colors ${
                    test.resultsReleased
                      ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {test.resultsReleased ? 'Results Released ✓' : 'Release Results'}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleTogglePublish(test)}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                    title={test.isPublished ? 'Unpublish' : 'Publish'}
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteTest(test.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50"
                    title="Delete Test"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Test Creation & Configuration Form */
        <div className="space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-6 text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
              1. General Examination Configuration
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Test Name / Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Class 10 Science – Chapter 10 Light & Optics Unit Test"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Subject *</label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({sub.studyingClass})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Chapter / Topics Covered</label>
                <input
                  type="text"
                  value={chapterTopic}
                  onChange={(e) => setChapterTopic(e.target.value)}
                  placeholder="Reflection, Refraction, Lens formula"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Duration (Minutes) *</label>
                <input
                  type="number"
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Number of Attempts</label>
                <input
                  type="number"
                  value={attemptsAllowed}
                  onChange={(e) => setAttemptsAllowed(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Window Start (Date & Time)</label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-2/3 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                  />
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-1/3 px-2 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl font-mono text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Window End (Date & Time)</label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-2/3 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                  />
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-1/3 px-2 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl font-mono text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Target Student Assignment *</label>
                <select
                  value={assignedType}
                  onChange={(e) => {
                    setAssignedType(e.target.value as typeof assignedType);
                    setAssignedTarget('');
                  }}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl font-semibold"
                >
                  <option value="class">Entire Class (e.g. Class 10)</option>
                  <option value="batch">Specific Batch</option>
                  <option value="all">All Enrolled Students</option>
                </select>
              </div>

              {assignedType !== 'all' && (
                <div>
                  <label className="block font-semibold mb-1">
                    {assignedType === 'class' ? 'Class' : 'Batch'} *
                  </label>
                  <select
                    value={assignedTarget}
                    onChange={(e) => setAssignedTarget(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                  >
                    <option value="">Select {assignedType}</option>
                    {assignmentTargets.map((target) => (
                      <option key={target} value={target}>{target}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="sm:col-span-3">
                <label className="block font-semibold mb-1">Examination Instructions</label>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
            </div>

            {/* Questions Section */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    2. Question Paper Items ({questions.length} Questions • {totalCalculatedMarks} Total Marks)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Add questions manually, from Question Bank, or extracted from AI Scanner
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBankModal(true)}
                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-semibold rounded-xl text-slate-700 dark:text-slate-300"
                  >
                    + From Question Bank
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQuestionModal(true)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 font-semibold text-white rounded-xl shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>
              </div>

              {/* Questions List */}
              <div className="space-y-3">
                {questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-2xl flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white text-xs">
                            {q.questionText}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                            {q.type}
                          </span>
                        </div>
                        {q.options && (
                          <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 pt-1">
                            {q.options.map((opt, i) => (
                              <span key={i} className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                {opt}
                              </span>
                            ))}
                          </div>
                        )}
                        <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold block pt-0.5">
                          Answer: {String(q.correctAnswer || 'Evaluated manually')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-xs text-slate-700 dark:text-slate-300">
                        {q.marks} Marks
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuestions(questions.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Form Actions */}
            <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => handleSaveTest(false)}
                className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-colors"
              >
                Save as Draft
              </button>
              <button
                type="button"
                onClick={() => handleSaveTest(true)}
                className="flex items-center gap-1.5 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-colors shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save & Publish Test Live</span>
              </button>
            </div>
          </div>

          {/* Modal: Add Manual Question */}
          {showQuestionModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
              <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">Add Question to Test</h4>
                  <button onClick={() => setShowQuestionModal(false)}>
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>
                <form onSubmit={handleAddQuestionFromModal} className="space-y-3">
                  <div>
                    <label className="block font-semibold mb-1">Question Text *</label>
                    <textarea
                      required
                      rows={2}
                      value={newQText}
                      onChange={(e) => setNewQText(e.target.value)}
                      placeholder="Enter question statement..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Question Type</label>
                      <select
                        value={newQType}
                        onChange={(e) => setNewQType(e.target.value as any)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                      >
                        <option value="mcq">MCQ</option>
                        <option value="true_false">True / False</option>
                        <option value="short">Short Answer</option>
                        <option value="descriptive">Descriptive</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Marks</label>
                      <input
                        type="number"
                        value={newQMarks}
                        onChange={(e) => setNewQMarks(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                      />
                    </div>
                  </div>
                  {newQType === 'mcq' && (
                    <div className="space-y-1.5">
                      <label className="block font-semibold">Options (A, B, C, D)</label>
                      {newQOptions.map((opt, i) => (
                        <input
                          key={i}
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const updated = [...newQOptions];
                            updated[i] = e.target.value;
                            setNewQOptions(updated);
                          }}
                          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl text-xs"
                        />
                      ))}
                    </div>
                  )}
                  <div>
                    <label className="block font-semibold mb-1">Correct Answer / Key</label>
                    <input
                      type="text"
                      value={newQCorrect}
                      onChange={(e) => setNewQCorrect(e.target.value)}
                      placeholder="A. ..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowQuestionModal(false)}
                      className="px-4 py-2 text-slate-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
                    >
                      Insert Question
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
