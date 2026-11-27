import React, { useState } from 'react';
import { Question, QuestionType } from '../../types';
import { DataService } from '../../services/dataService';
import { AIService } from '../../services/aiService';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  FileQuestion,
  Plus,
  Sparkles,
  Search,
  Filter,
  Trash2,
  CheckCircle2,
  X,
  BookOpen,
} from 'lucide-react';

export const QuestionBankView: React.FC = () => {
  const { t, language } = useLanguage();
  const subjects = DataService.getSubjects();

  const [questions, setQuestions] = useState<Question[]>(() => DataService.getQuestions());
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | QuestionType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // AI Generator Modal
  const [isAIGeneratorOpen, setIsAIGeneratorOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiSubjectId, setAiSubjectId] = useState(subjects[0]?.id || '');
  const [aiCount, setAiCount] = useState(3);
  const [aiDifficulty, setAiDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPreview, setGeneratedPreview] = useState<Question[]>([]);

  const refreshList = () => {
    setQuestions(DataService.getQuestions());
  };

  const filteredQuestions = questions.filter((q) => {
    const matchesSub = selectedSubjectId === 'ALL' || q.subjectId === selectedSubjectId;
    const matchesType = typeFilter === 'ALL' || q.type === typeFilter;
    const matchesSearch =
      q.questionText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q.section && q.section.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSub && matchesType && matchesSearch;
  });

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this question from question bank?')) {
      try {
        await DataService.deleteQuestion(id);
        refreshList();
      } catch (error) {
        alert(error instanceof Error ? error.message : 'Question could not be deleted from Firebase.');
      }
    }
  };

  const handleGenerateQuestions = async () => {
    const subjectObj = subjects.find((s) => s.id === aiSubjectId);
    if (!subjectObj || !aiTopic.trim()) {
      alert('Select a Firebase subject and enter the topic or study notes for question generation.');
      return;
    }
    setIsGenerating(true);
    try {
      const generated = await AIService.generateQuestionsFromTopic(
        aiTopic,
        subjectObj.name,
        aiCount,
        aiDifficulty
      );
      setGeneratedPreview(generated.map((question, index) => ({
        ...question,
        id: `question-${Date.now()}-${index}`,
        subjectId: subjectObj.id,
      })));
    } catch (e) {
      console.error(e);
      alert('Error generating questions.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveGeneratedToBank = async () => {
    if (generatedPreview.length === 0) return;
    try {
      await DataService.bulkSaveQuestions(generatedPreview);
      refreshList();
      setIsAIGeneratorOpen(false);
      setGeneratedPreview([]);
      alert(`${generatedPreview.length} questions added to Question Bank!`);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Questions could not be saved to Firebase.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'வினா வங்கி & AI வினா உருவாக்கம்' : 'Centralized Question Bank'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'பாடங்கள் வாரியாக வினாக்கள், MCQs, குறுகிய மற்றும் விரிவான வினாக்கள், AI வினா உருவாக்கி'
              : 'Chapter-wise repository of MCQs, Short & Long questions with instant AI Question Generator'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAIGeneratorOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl transition-all shadow-md"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate with AI</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-xs">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions by text or keywords..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto text-xs">
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium"
          >
            <option value="ALL">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium"
          >
            <option value="ALL">All Question Types</option>
            <option value="mcq">MCQ</option>
            <option value="true_false">True / False</option>
            <option value="short">Short Answer</option>
            <option value="descriptive">Descriptive</option>
          </select>
        </div>
      </div>

      {/* Question Cards Grid */}
      <div className="space-y-3">
        {filteredQuestions.length > 0 ? (
          filteredQuestions.map((q, idx) => {
            const subject = subjects.find((s) => s.id === q.subjectId);
            return (
              <div
                key={q.id || idx}
                className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-3 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      {subject?.name || 'Unassigned'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase">
                      {q.type}
                    </span>
                    {q.section && (
                      <span className="text-[11px] text-slate-400 font-medium">
                        {q.section}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                      {q.marks} Marks
                    </span>
                    <button
                      onClick={() => handleDelete(q.id)}
                      className="p-1 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950 transition-colors"
                      title="Delete Question"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="font-semibold text-slate-900 dark:text-white text-xs leading-relaxed">
                  {q.questionText}
                </p>

                {q.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
                    {q.options.map((opt, i) => (
                      <div
                        key={i}
                        className={`p-2 rounded-xl border ${
                          opt === q.correctAnswer
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 font-semibold text-emerald-800 dark:text-emerald-200'
                            : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                )}

                {q.explanation && (
                  <p className="text-[11px] text-slate-400 italic pt-1 border-t border-slate-100 dark:border-slate-800">
                    Explanation: {q.explanation}
                  </p>
                )}
              </div>
            );
          })
        ) : (
          <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-center text-slate-400 text-xs">
            No questions found. Use "Generate with AI" or the AI Question Scanner to populate your Question Bank.
          </div>
        )}
      </div>

      {/* AI Generator Modal */}
      {isAIGeneratorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 my-6 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  AI Question & Quiz Generator
                </h3>
              </div>
              <button onClick={() => setIsAIGeneratorOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Target Subject</label>
                <select
                  value={aiSubjectId}
                  onChange={(e) => setAiSubjectId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({sub.studyingClass})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Topic or Summary Notes *</label>
                <textarea
                  rows={3}
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Paste lecture notes or specific topic (e.g. Balancing redox equations, Ohm's law and resistance factors)..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Questions Count</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={aiCount}
                    onChange={(e) => setAiCount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Difficulty Tier</label>
                  <select
                    value={aiDifficulty}
                    onChange={(e) => setAiDifficulty(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    <option value="easy">Easy (Fundamentals)</option>
                    <option value="medium">Medium (Standard Board)</option>
                    <option value="hard">Hard (Analytical / Olympiad)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGenerateQuestions}
                disabled={isGenerating}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-xs disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                <span>{isGenerating ? 'AI Generating Questions...' : 'Generate Questions with AI'}</span>
              </button>

              {/* Generated Preview */}
              {generatedPreview.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                    Generated Preview ({generatedPreview.length} questions):
                  </h4>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {generatedPreview.map((g, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700">
                        <p className="font-semibold text-slate-900 dark:text-white">{g.questionText}</p>
                        <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
                          Answer: {String(g.correctAnswer)} • {g.marks} Mark
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setGeneratedPreview([])}
                      className="px-3 py-1.5 text-slate-500"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveGeneratedToBank}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs"
                    >
                      Accept & Save to Question Bank
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
