import React, { useState } from 'react';
import { Question, QuestionType, Subject } from '../../types';
import { AIService, ExtractedQuestionResult } from '../../services/aiService';
import { DataService } from '../../services/dataService';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  Sparkles,
  UploadCloud,
  FileText,
  CheckCircle2,
  Edit3,
  Trash2,
  Plus,
  Save,
  FileSpreadsheet,
  Layers,
  ArrowRight,
  BookOpen,
  Check,
  AlertCircle,
} from 'lucide-react';

interface AIQuestionExtractorProps {
  onGoToTestCreate?: (prefilledQuestions: Question[]) => void;
}

const SAMPLE_PAPERS = [
  {
    title: 'Class 10 Science – Light & Chemical Reactions Unit Test',
    subject: 'sub-sci-10',
    content: `DEVITUTION ACADEMY OF EXCELLENCE
SUBJECT: CLASS 10 SCIENCE (UNIT TEST)
TIME: 45 MINS | MAX MARKS: 20

SECTION A - OBJECTIVE QUESTIONS (1 Mark Each)
1. Which of the following is an example of an exothermic combination reaction?
A. Burning of natural gas
B. Photosynthesis in plants
C. Electrolysis of water
D. Decomposition of silver bromide

2. A ray of light travelling from air enters obliquely into water. Does the light ray bend towards the normal or away from the normal?
A. Towards the normal
B. Away from the normal
C. Travels undeviated
D. Reverses direction

3. Concave mirrors are used as shaving mirrors because they produce an erect and magnified image when the object is placed between pole and focus.
[1 Mark]
A. True
B. False

SECTION B - SHORT ANSWER QUESTIONS (2 Marks Each)
4. Define refractive index of a medium. Write the mathematical relation between speed of light in vacuum and speed of light in medium.
[2 Marks]

5. Why do copper vessels develop a greenish coating when exposed to moist air for a long time? Write the name of the chemical compound formed.
[2 Marks]

SECTION C - LONG ANSWER (5 Marks)
6. State Snell's law of refraction. Draw a neat ray diagram showing refraction of light through a rectangular glass slab and label the lateral displacement.
[5 Marks]`,
  },
  {
    title: 'Class 12 Physics – Electrostatics & Current Electricity',
    subject: 'sub-phy-12',
    content: `DEVITUTION ACADEMY - HIGHER SECONDARY EXAM
SUBJECT: PHYSICS (CLASS 12)
TIME: 1 HOUR | TOTAL MARKS: 25

SECTION A (1 Mark)
1. The SI unit of electric flux is:
A. N m^2 C^-1
B. N m C^-1
C. N C^-1 m^-1
D. N m^2 C

2. Two point charges placed at distance r in air repel each other with force F. What will be the force if they are submerged in water with dielectric constant K = 80?
A. F / 80
B. 80 F
C. F
D. F / 40

SECTION B (2 Marks)
3. State Kirchhoff's Junction Rule and Loop Rule. On which conservation laws are they based?
[2 Marks]

SECTION C (5 Marks)
4. State Gauss's Theorem in electrostatics. Apply this theorem to obtain an expression for the electric field intensity due to an infinitely long straight uniformly charged wire.
[5 Marks]`,
  },
];

export const AIQuestionExtractor: React.FC<AIQuestionExtractorProps> = ({
  onGoToTestCreate,
}) => {
  const { t, language } = useLanguage();
  const subjects = DataService.getSubjects();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(() => subjects[0]?.id || '');
  const [paperText, setPaperText] = useState(SAMPLE_PAPERS[0].content);
  const [uploadedFileName, setUploadedFileName] = useState('Class10_Science_Unit_Test.pdf');
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedQuestions, setExtractedQuestions] = useState<ExtractedQuestionResult[]>([]);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId) || subjects[0];

  const handleSelectSample = (sample: typeof SAMPLE_PAPERS[0]) => {
    setPaperText(sample.content);
    setSelectedSubjectId(sample.subject);
    setUploadedFileName(`${sample.title.replace(/\s+/g, '_')}.pdf`);
    setExtractedQuestions([]);
  };

  const handleExtract = async () => {
    setIsProcessing(true);
    setSaveSuccessMessage(null);
    try {
      const results = await AIService.extractQuestionsFromText(paperText, selectedSubject?.name || 'Science');
      setExtractedQuestions(results);
    } catch (e) {
      console.error(e);
      alert('Error during extraction. Fallback heuristic used.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleQuestionChange = (index: number, field: keyof ExtractedQuestionResult, val: any) => {
    const updated = [...extractedQuestions];
    updated[index] = { ...updated[index], [field]: val };
    setExtractedQuestions(updated);
  };

  const handleOptionChange = (qIndex: number, optIndex: number, text: string) => {
    const updated = [...extractedQuestions];
    const opts = [...(updated[qIndex].options || [])];
    opts[optIndex] = text;
    updated[qIndex] = { ...updated[qIndex], options: opts };
    setExtractedQuestions(updated);
  };

  const handleAddOption = (qIndex: number) => {
    const updated = [...extractedQuestions];
    const opts = [...(updated[qIndex].options || [])];
    const nextChar = String.fromCharCode(65 + opts.length);
    opts.push(`${nextChar}. New Option`);
    updated[qIndex] = { ...updated[qIndex], options: opts };
    setExtractedQuestions(updated);
  };

  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    const updated = [...extractedQuestions];
    const opts = [...(updated[qIndex].options || [])].filter((_, i) => i !== optIndex);
    updated[qIndex] = { ...updated[qIndex], options: opts };
    setExtractedQuestions(updated);
  };

  const handleDeleteQuestion = (index: number) => {
    setExtractedQuestions(extractedQuestions.filter((_, i) => i !== index));
  };

  const handleSaveToQuestionBank = () => {
    if (extractedQuestions.length === 0) return;

    const formatted: Question[] = extractedQuestions.map((eq, i) => ({
      id: 'q-ai-' + Date.now() + '-' + i,
      subjectId: selectedSubjectId,
      questionNumber: eq.questionNumber,
      questionText: eq.questionText,
      type: eq.type,
      options: eq.options,
      correctAnswer: eq.suggestedAnswer || (eq.options ? eq.options[0] : undefined),
      marks: eq.marks,
      section: eq.section,
      explanation: eq.explanation,
      difficulty: 'medium',
    }));

    DataService.bulkSaveQuestions(formatted);
    setSaveSuccessMessage(`${formatted.length} questions successfully saved to Question Bank!`);
    setTimeout(() => setSaveSuccessMessage(null), 4000);
  };

  const handleCreateTest = () => {
    if (extractedQuestions.length === 0) return;
    const formatted: Question[] = extractedQuestions.map((eq, i) => ({
      id: 'q-ai-' + Date.now() + '-' + i,
      subjectId: selectedSubjectId,
      questionNumber: eq.questionNumber,
      questionText: eq.questionText,
      type: eq.type,
      options: eq.options,
      correctAnswer: eq.suggestedAnswer || (eq.options ? eq.options[0] : undefined),
      marks: eq.marks,
      section: eq.section,
      explanation: eq.explanation,
      difficulty: 'medium',
    }));

    if (onGoToTestCreate) {
      onGoToTestCreate(formatted);
    } else {
      handleSaveToQuestionBank();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-600 text-white rounded-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {language === 'ta' ? 'AI வினாத்தாள் ஸ்கேனர் & பிரித்தெடுத்தல்' : 'AI Question Paper Scanner & OCR'}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {language === 'ta'
              ? 'பதிவேற்றப்பட்ட PDF அல்லது படத்திலிருந்து வினாக்கள், தெரிவுகள் (MCQ) மற்றும் மதிப்பெண்களை தானாக பிரித்தெடுக்கிறது'
              : 'Upload or paste PDF/Image question papers. AI automatically detects questions, MCQs (A, B, C, D), marks, and sections with full editability.'}
          </p>
        </div>

        {/* Sample Paper Selectors for quick testing */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Load Demo Paper:</span>
          {SAMPLE_PAPERS.map((sp, idx) => (
            <button
              key={idx}
              onClick={() => handleSelectSample(sp)}
              className="px-2.5 py-1 text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 rounded-lg text-slate-700 dark:text-slate-300 transition-colors shadow-2xs"
            >
              Paper {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Main Scanner Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Upload / OCR Text Area */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Document Upload & Scanned Text
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-medium"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Upload Dropzone Preview */}
          <div className="p-4 border-2 border-dashed border-indigo-200 dark:border-indigo-900 rounded-2xl bg-indigo-50/30 dark:bg-indigo-950/20 text-center space-y-2">
            <UploadCloud className="w-8 h-8 text-indigo-600 dark:text-indigo-400 mx-auto" />
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {uploadedFileName || 'Drop Question Paper PDF / Scanned Image'}
              </p>
              <p className="text-[10px] text-slate-400">PDF, PNG, JPG supported up to 25 MB</p>
            </div>
          </div>

          {/* Scanned Raw Text Box */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Extracted Document OCR Transcript:
              </label>
              <button
                type="button"
                onClick={() => setPaperText('')}
                className="text-[10px] text-slate-400 hover:text-slate-600"
              >
                Clear Text
              </button>
            </div>
            <textarea
              rows={12}
              value={paperText}
              onChange={(e) => setPaperText(e.target.value)}
              placeholder="Paste raw question paper text or OCR text here..."
              className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono leading-relaxed focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            onClick={handleExtract}
            disabled={isProcessing || !paperText.trim()}
            className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold text-xs rounded-2xl transition-all shadow-md disabled:opacity-50"
          >
            <Sparkles className={`w-4 h-4 ${isProcessing ? 'animate-spin' : ''}`} />
            <span>{isProcessing ? 'AI Scanning & Structuring Questions...' : 'Run AI Question Extraction'}</span>
          </button>
        </div>

        {/* Right Column: AI Extraction Results & Editable Cards */}
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Extracted Questions ({extractedQuestions.length})
              </h3>
              <p className="text-[10px] text-slate-400">
                Review, modify options, marks, or edit before saving
              </p>
            </div>

            {extractedQuestions.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSaveToQuestionBank}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save to Bank</span>
                </button>
                <button
                  onClick={handleCreateTest}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Create Test</span>
                </button>
              </div>
            )}
          </div>

          {saveSuccessMessage && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2 animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{saveSuccessMessage}</span>
            </div>
          )}

          {/* Questions Scrollable List */}
          <div className="space-y-4 max-h-[640px] overflow-y-auto pr-1">
            {extractedQuestions.length > 0 ? (
              extractedQuestions.map((q, qIndex) => (
                <div
                  key={qIndex}
                  className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-3 relative group"
                >
                  {/* Top Bar: Number, Type, Marks, Delete */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center text-xs">
                        Q{q.questionNumber || qIndex + 1}
                      </span>
                      <select
                        value={q.type}
                        onChange={(e) => handleQuestionChange(qIndex, 'type', e.target.value as QuestionType)}
                        className="px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold"
                      >
                        <option value="mcq">MCQ (Single Choice)</option>
                        <option value="multiple">Multiple Answer</option>
                        <option value="true_false">True / False</option>
                        <option value="short">Short Answer</option>
                        <option value="descriptive">Descriptive</option>
                      </select>
                      <input
                        type="text"
                        value={q.section}
                        onChange={(e) => handleQuestionChange(qIndex, 'section', e.target.value)}
                        placeholder="Section A"
                        className="w-24 px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 font-medium"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-400">Marks:</span>
                        <input
                          type="number"
                          value={q.marks}
                          onChange={(e) => handleQuestionChange(qIndex, 'marks', Number(e.target.value))}
                          className="w-12 px-1.5 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-center font-bold"
                        />
                      </div>
                      <button
                        onClick={() => handleDeleteQuestion(qIndex)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg"
                        title="Delete question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Question Text */}
                  <div>
                    <textarea
                      rows={2}
                      value={q.questionText}
                      onChange={(e) => handleQuestionChange(qIndex, 'questionText', e.target.value)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {/* MCQ Options (if MCQ or True/False) */}
                  {(q.type === 'mcq' || q.type === 'multiple' || q.type === 'true_false') && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                        Answer Options:
                      </span>
                      {(q.options || []).map((opt, optIndex) => (
                        <div key={optIndex} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => handleOptionChange(qIndex, optIndex, e.target.value)}
                            className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveOption(qIndex, optIndex)}
                            className="p-1 text-slate-300 hover:text-rose-500"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleAddOption(qIndex)}
                        className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1 mt-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Option</span>
                      </button>
                    </div>
                  )}

                  {/* Suggested Answer & Explanation */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-[11px] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                        Suggested Answer Key:
                      </span>
                    </div>
                    <input
                      type="text"
                      value={q.suggestedAnswer || ''}
                      onChange={(e) => handleQuestionChange(qIndex, 'suggestedAnswer', e.target.value)}
                      placeholder="e.g. Option A or key formula"
                      className="w-full px-2 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    No questions extracted yet
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Click "Run AI Question Extraction" or select a demo sample paper to automatically detect questions and answer keys.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
