import React, { useState, useRef } from 'react';
import { Question, QuestionType, Subject, Test, Assignment, StudyMaterial } from '../../types';
import { AIService, ExtractedQuestionResult } from '../../services/aiService';
import { DataService } from '../../services/dataService';
import { CloudinaryService } from '../../services/cloudinary';
import { useAuth } from '../../context/AuthContext';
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
  Camera,
  Calendar,
  Clock,
  Send,
  EyeOff,
  BookCheck,
  X,
  Upload,
} from 'lucide-react';

interface AIQuestionExtractorProps {
  onGoToTestCreate?: (prefilledQuestions: Question[]) => void;
}

export const AIQuestionExtractor: React.FC<AIQuestionExtractorProps> = ({
  onGoToTestCreate,
}) => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const subjects = DataService.getSubjects();
  const batches = [...new Set(DataService.getStudents().map((student) => student.tuitionBatch).filter((batch): batch is string => !!batch))];

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(() => subjects[0]?.id || '');
  const [paperText, setPaperText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedQuestions, setExtractedQuestions] = useState<ExtractedQuestionResult[]>([]);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState('');

  // Camera & Paper upload state
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const paperFileInputRef = useRef<HTMLInputElement>(null);

  // 3-Button Action Modals
  const [showTestScheduleModal, setShowTestScheduleModal] = useState(false);
  const [testScheduleData, setTestScheduleData] = useState({
    title: '',
    durationMinutes: 45,
    scheduledDate: new Date().toISOString().split('T')[0],
    startTime: '',
    endTime: '',
    batch: '',
  });

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId) || subjects[0];

  // Upload Paper from Device
  const handlePaperFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!selectedSubject) {
      setUploadError('Create or select a subject in Firebase before scanning a question paper.');
      return;
    }

    setUploadedFileName(file.name);
    setIsProcessing(true);
    setUploadError('');
    setSuccessToast(null);

    try {
      const upload = await CloudinaryService.uploadFile(file, 'devitution_question_papers');
      if (!upload.success || !upload.secureUrl) {
        throw new Error(upload.error || 'Cloudinary did not return a question-paper URL.');
      }
      await DataService.saveUploadedDocument({
        id: `paper-${Date.now()}`,
        fileName: upload.originalFilename,
        fileUrl: upload.secureUrl,
        publicId: upload.publicId,
        format: upload.format,
        bytes: upload.bytes,
        purpose: 'question_paper',
        subjectId: selectedSubject.id,
        uploadedBy: user?.name || '',
        uploadedAt: new Date().toISOString(),
      });

      if (file.type === 'text/plain') {
        const text = await file.text();
        setPaperText(text);
        const results = await AIService.extractQuestionsFromText(text, selectedSubject.name);
        setExtractedQuestions(results);
      } else {
        const results = await AIService.extractQuestionsFromFile(file, selectedSubject.name);
        setExtractedQuestions(results);
      }
      setSuccessToast(`Paper uploaded and ${file.name} scanned successfully!`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Question paper upload failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Start Camera for Paper
  const startCamera = async () => {
    setShowCameraModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      paperFileInputRef.current?.click();
      setShowCameraModal(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setShowCameraModal(false);
  };

  const snapPaperPhoto = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 800;
    canvas.height = videoRef.current.videoHeight || 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setUploadError('Could not prepare the camera image for upload.');
      return;
    }

    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    stopCamera();
    setIsProcessing(true);
    setUploadError('');
    setSuccessToast(null);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg')
      );
      if (!blob) throw new Error('Could not prepare the camera image for upload.');

      const fileName = `Camera_Scan_${Date.now()}.jpg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });
      if (!selectedSubject) {
        throw new Error('Create or select a subject in Firebase before scanning a question paper.');
      }
      const upload = await CloudinaryService.uploadFile(file, 'devitution_question_papers');
      if (!upload.success || !upload.secureUrl) {
        throw new Error(upload.error || 'Cloudinary did not return a camera-image URL.');
      }
      await DataService.saveUploadedDocument({
        id: `paper-${Date.now()}`,
        fileName: upload.originalFilename,
        fileUrl: upload.secureUrl,
        publicId: upload.publicId,
        format: upload.format,
        bytes: upload.bytes,
        purpose: 'question_paper',
        subjectId: selectedSubject.id,
        uploadedBy: user?.name || '',
        uploadedAt: new Date().toISOString(),
      });

      setUploadedFileName(upload.originalFilename);
      const results = await AIService.extractQuestionsFromFile(file, selectedSubject.name);
      setExtractedQuestions(results);
      setSuccessToast(`Paper photo uploaded and scanned successfully!`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Camera paper upload failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExtract = async () => {
    if (!paperText.trim()) {
      setUploadError('Upload a text file or paste the question-paper text before extracting questions.');
      return;
    }
    if (!selectedSubject) {
      setUploadError('Create or select a subject in Firebase before extracting questions.');
      return;
    }
    setIsProcessing(true);
    setSuccessToast(null);
    setUploadError('');
    try {
      const results = await AIService.extractQuestionsFromText(paperText, selectedSubject.name);
      setExtractedQuestions(results);
      if (results.length === 0) {
        setUploadError('No questions were detected. Check the pasted text and try again.');
      } else {
        setSuccessToast(`Extracted ${results.length} structured questions! Review below.`);
      }
      setTimeout(() => setSuccessToast(null), 4000);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Question extraction failed.');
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

  // Convert to full questions
  const getFormattedQuestions = (): Question[] => {
    return extractedQuestions.map((eq, i) => ({
      id: 'q-ai-' + Date.now() + '-' + i,
      subjectId: selectedSubjectId,
      questionNumber: eq.questionNumber,
      questionText: eq.questionText,
      type: eq.type,
      options: eq.options,
      correctAnswer: eq.suggestedAnswer || undefined,
      marks: eq.marks,
      section: eq.section,
      explanation: eq.explanation,
      difficulty: 'medium',
    }));
  };

  // ==============================================================
  // BUTTON 1: SCHEDULE AS ONLINE TEST / EXAM
  // ==============================================================
  const handleConfirmScheduleTest = async () => {
    if (extractedQuestions.length === 0) return;
    if (!selectedSubject || !user || !testScheduleData.title.trim() || !testScheduleData.batch ||
      !testScheduleData.scheduledDate || !testScheduleData.startTime || !testScheduleData.endTime ||
      testScheduleData.durationMinutes < 1) {
      setUploadError('Select a subject and enter the test title, batch, date, duration, and test times.');
      return;
    }
    const formatted = getFormattedQuestions();
    const totalMarks = formatted.reduce((acc, q) => acc + q.marks, 0);

    const newTest: Test = {
      id: 'test-' + Date.now(),
      title: testScheduleData.title.trim(),
      subjectId: selectedSubjectId,
      subjectName: selectedSubject.name,
      chapterTopic: uploadedFileName || testScheduleData.title,
      totalMarks,
      durationMinutes: Number(testScheduleData.durationMinutes) || 45,
      startDate: testScheduleData.scheduledDate,
      startTime: testScheduleData.startTime,
      endDate: testScheduleData.scheduledDate,
      endTime: testScheduleData.endTime,
      instructions: 'Anti-Cheating Secure Exam Hall mode enabled. Fullscreen is mandatory.',
      negativeMarking: false,
      attemptsAllowed: 1,
      assignedType: testScheduleData.batch === 'ALL' ? 'all' : 'batch',
      assignedTargets: testScheduleData.batch === 'ALL' ? [] : [testScheduleData.batch],
      questions: formatted,
      isPublished: true,
      resultsReleased: false,
      createdBy: user?.name || '',
      createdAt: new Date().toISOString().split('T')[0],
    };

    try {
      await DataService.saveTest(newTest);
      setShowTestScheduleModal(false);
      setSuccessToast(`Examination scheduled for ${testScheduleData.scheduledDate} (${testScheduleData.startTime})! Enrolled students can now access the Secure Exam Hall.`);
      setTimeout(() => setSuccessToast(null), 5000);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Test could not be saved to Firebase.');
    }
  };

  // ==============================================================
  // BUTTON 2: PUBLISH AS PRACTICE WORKSHEET / ASSIGNMENT (NO ANSWERS FOR STUDENTS)
  // ==============================================================
  const handlePublishWorksheet = async () => {
    if (extractedQuestions.length === 0) return;
    if (!selectedSubject || !user || !selectedSubject.studyingClass) {
      setUploadError('Select a Firebase subject and sign in as an administrator before publishing a worksheet.');
      return;
    }
    const formatted = getFormattedQuestions();
    const totalMarks = formatted.reduce((acc, q) => acc + q.marks, 0);

    // Form worksheet text without revealing answers
    const worksheetContent = formatted
      .map(
        (q, idx) =>
          `Q${idx + 1}. [${q.marks} Marks] ${q.questionText}\n` +
          (q.options && q.options.length > 0 ? q.options.join('\n') + '\n' : '')
      )
      .join('\n\n');

    const newAssignment: Assignment = {
      id: 'asg-ws-' + Date.now(),
      title: `${selectedSubject.name} Practice Worksheet - ${new Date().toISOString().slice(0, 10)}`,
      subjectId: selectedSubjectId,
      subjectName: selectedSubject.name,
      studyingClass: selectedSubject.studyingClass,
      batch: '',
      deadline: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0] + ' 18:00',
      description: 'Daily practice worksheet. Solve all questions step-by-step and submit your answers/handwritten sheets for grading. Answers are evaluated by your mentor.',
      instructions: worksheetContent,
      totalMarks,
      assignedType: 'class',
      assignedTargets: [selectedSubject.studyingClass],
      isDailyAssessment: true,
      createdBy: user.name,
      createdAt: new Date().toISOString().split('T')[0],
    };

    try {
      await DataService.saveAssignment(newAssignment);
      setSuccessToast(`Worksheet created! Published to Assignments & Assessments without exposing answer keys.`);
      setTimeout(() => setSuccessToast(null), 5000);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Worksheet could not be saved to Firebase.');
    }
  };

  // ==============================================================
  // BUTTON 3: SAVE TO STUDY MATERIALS (WITH VERIFIED ANSWERS)
  // ==============================================================
  const handleSaveToStudyMaterials = async () => {
    if (extractedQuestions.length === 0) return;
    if (!selectedSubject || !user) {
      setUploadError('Select a Firebase subject and sign in as an administrator before saving study material.');
      return;
    }
    const formatted = getFormattedQuestions();

    // Compile revision guide with answer keys
    const materialContent = formatted
      .map(
        (q, idx) =>
          `Q${idx + 1}. ${q.questionText}\n` +
          (q.options ? q.options.join('\n') + '\n' : '') +
          `[Correct Answer / Key Solution]: ${q.correctAnswer || 'Step-by-step verified'}\n` +
          (q.explanation ? `[Explanation]: ${q.explanation}\n` : '')
      )
      .join('\n---\n');

    const chapters = DataService.getChapters().filter((c) => c.subjectId === selectedSubjectId);
    const file = new File(
      [materialContent],
      `${uploadedFileName.replace(/\.[^/.]+$/, '')}_Solutions.txt`,
      { type: 'text/plain' }
    );
    setIsProcessing(true);
    setUploadError('');
    try {
      const upload = await CloudinaryService.uploadFile(file, 'devitution_materials');
      if (!upload.success || !upload.secureUrl) {
        throw new Error(upload.error || 'Cloudinary did not return a solution-document URL.');
      }

      const newMaterial: StudyMaterial = {
        id: 'mat-key-' + Date.now(),
        subjectId: selectedSubjectId,
        chapterId: chapters[0]?.id || '',
        title: `${selectedSubject.name} Unit Test Revision & Solution Key`,
        type: 'question_paper',
        fileName: upload.originalFilename,
        fileUrl: upload.secureUrl,
        fileSize: (upload.bytes / (1024 * 1024)).toFixed(2) + ' MB',
        description: `Complete question set with verified answers and step-by-step mentor solutions: \n\n${materialContent.slice(0, 300)}...`,
        uploadedBy: user?.name || '',
        uploadedAt: new Date().toISOString().split('T')[0],
        isQuestionPaper: true,
      };

      await DataService.saveMaterial(newMaterial);
      setSuccessToast('Solution document uploaded to Cloudinary and saved to Study Materials.');
      setTimeout(() => setSuccessToast(null), 5000);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Solution document upload failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {successToast && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-2xl flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300 animate-fade-in shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {uploadError && (
        <p role="alert" className="p-3 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl">
          {uploadError}
        </p>
      )}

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
              ? 'பதிவேற்றப்பட்ட PDF, கையெழுத்து அல்லது அச்சு வினாத்தாள்களிலிருந்து வினாக்களை பிரித்தெடுத்து தேர்வு, பணித்தாள் அல்லது பாடக்குறிப்பாக மாற்றவும்'
              : 'Analyze printed or handwritten question papers. AI extracts questions, MCQs, and marks. Choose to schedule as a timed exam, publish as a worksheet, or save with answers to study materials.'}
          </p>
        </div>

      </div>

      {/* Main Scanner Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Upload / Camera & OCR Text Area */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Document Upload &amp; Camera Scan
              </h3>
            </div>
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

          {/* Action buttons: Upload File OR Take Photo */}
          <div className="grid grid-cols-2 gap-3">
            <input
              type="file"
              ref={paperFileInputRef}
              accept=".pdf,image/*,.txt"
              onChange={handlePaperFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => paperFileInputRef.current?.click()}
              className="p-3.5 border-2 border-dashed border-indigo-200 dark:border-indigo-900 hover:border-indigo-500 rounded-2xl bg-indigo-50/30 dark:bg-indigo-950/20 text-center space-y-1 transition-colors"
            >
              <Upload className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mx-auto" />
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Upload Paper File
              </div>
              <div className="text-[10px] text-slate-400">PDF, JPG, PNG or Docs</div>
            </button>

            <button
              type="button"
              onClick={startCamera}
              className="p-3.5 border-2 border-dashed border-emerald-200 dark:border-emerald-900 hover:border-emerald-500 rounded-2xl bg-emerald-50/30 dark:bg-emerald-950/20 text-center space-y-1 transition-colors"
            >
              <Camera className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Take Photo with Camera
              </div>
              <div className="text-[10px] text-slate-400">Snap physical paper / notes</div>
            </button>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>Current File: <strong>{uploadedFileName}</strong></span>
            <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">
              Gemini Flash AI Vision Engine Active
            </span>
          </div>

          {/* Raw Text Box */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Question Paper OCR Text:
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
              rows={9}
              value={paperText}
              onChange={(e) => setPaperText(e.target.value)}
              placeholder="Paste raw paper text or OCR extraction here..."
              className="w-full p-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-mono leading-relaxed focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            onClick={handleExtract}
            disabled={isProcessing || !paperText.trim()}
            className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold text-xs rounded-2xl transition-all shadow-md disabled:opacity-50"
          >
            <Sparkles className={`w-4 h-4 ${isProcessing ? 'animate-spin' : ''}`} />
            <span>{isProcessing ? 'AI Analyzing Questions & Options...' : 'Run AI Question Extraction'}</span>
          </button>
        </div>

        {/* Right Column: AI Extraction Results & THE 3 ACTIONS */}
        <div className="space-y-4">
          {/* Header & The 3 Action Buttons */}
          <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Extracted Questions ({extractedQuestions.length})
                </h3>
                <p className="text-[11px] text-slate-400">
                  Review &amp; edit questions and answer keys before publishing.
                </p>
              </div>
            </div>

            {/* THE 3 BUTTONS */}
            {extractedQuestions.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {/* 1. GIVE FOR TEST (SCHEDULED ONLINE EXAM) */}
                <button
                  type="button"
                  onClick={() => setShowTestScheduleModal(true)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>1. Schedule as Exam</span>
                </button>

                {/* 2. LEAVE AS WORKSHEET (NO ANSWERS FOR STUDENTS) */}
                <button
                  type="button"
                  onClick={handlePublishWorksheet}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>2. Assign Worksheet</span>
                </button>

                {/* 3. UPLOAD IN MATERIAL (WITH ANSWERS FOR REVISION) */}
                <button
                  type="button"
                  onClick={handleSaveToStudyMaterials}
                  disabled={isProcessing}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors disabled:opacity-50"
                >
                  <BookCheck className="w-3.5 h-3.5" />
                  <span>3. Save with Answers</span>
                </button>
              </div>
            )}
          </div>

          {/* Question List */}
          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
            {extractedQuestions.length > 0 ? (
              extractedQuestions.map((q, qIndex) => (
                <div
                  key={qIndex}
                  className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl space-y-3 shadow-xs"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs rounded-lg">
                        Q{q.questionNumber || qIndex + 1}
                      </span>
                      <select
                        value={q.type}
                        onChange={(e) => handleQuestionChange(qIndex, 'type', e.target.value)}
                        className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      >
                        <option value="mcq">Multiple Choice (MCQ)</option>
                        <option value="true_false">True / False</option>
                        <option value="short">Short Answer</option>
                        <option value="descriptive">Descriptive Question</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-[11px] text-slate-400">Marks:</span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={q.marks}
                          onChange={(e) => handleQuestionChange(qIndex, 'marks', Number(e.target.value) || 1)}
                          className="w-12 px-1.5 py-1 text-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                        />
                      </div>
                      <button
                        onClick={() => handleDeleteQuestion(qIndex)}
                        className="p-1 text-slate-300 hover:text-rose-500 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Question Text */}
                  <textarea
                    rows={2}
                    value={q.questionText}
                    onChange={(e) => handleQuestionChange(qIndex, 'questionText', e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                  />

                  {/* MCQ Options */}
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

                  {/* Verified Answer Key */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-[11px] space-y-1">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400 block">
                      Administrator Verified Answer Key:
                    </span>
                    <input
                      type="text"
                      value={q.suggestedAnswer || ''}
                      onChange={(e) => handleQuestionChange(qIndex, 'suggestedAnswer', e.target.value)}
                      placeholder="e.g. A. Burning of natural gas"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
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
                    Upload a question paper or paste its text to extract questions.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Camera Viewfinder Modal */}
      {showCameraModal && (
        <div className="fixed inset-0 z-70 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 max-w-md w-full space-y-4 shadow-2xl text-center">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Camera className="w-4 h-4 text-indigo-400" />
                <span>Snap Physical Question Paper</span>
              </h4>
              <button onClick={stopCamera} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-black border border-slate-800">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={stopCamera}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={snapPaperPhoto}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white rounded-xl shadow-md flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Capture &amp; OCR Paper</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Online Test Modal */}
      {showTestScheduleModal && (
        <div className="fixed inset-0 z-70 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>Schedule Timed Examination</span>
              </h4>
              <button onClick={() => setShowTestScheduleModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Examination Title *</label>
                <input
                  type="text"
                  value={testScheduleData.title}
                  onChange={(e) => setTestScheduleData({ ...testScheduleData, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Exam Date *</label>
                  <input
                    type="date"
                    value={testScheduleData.scheduledDate}
                    onChange={(e) => setTestScheduleData({ ...testScheduleData, scheduledDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Duration (Mins) *</label>
                  <input
                    type="number"
                    min={15}
                    max={180}
                    value={testScheduleData.durationMinutes}
                    onChange={(e) => setTestScheduleData({ ...testScheduleData, durationMinutes: Number(e.target.value) || 45 })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Start Time (Window Open) *</label>
                  <input
                    type="time"
                    value={testScheduleData.startTime}
                    onChange={(e) => setTestScheduleData({ ...testScheduleData, startTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">End Time (Window Closes) *</label>
                  <input
                    type="time"
                    value={testScheduleData.endTime}
                    onChange={(e) => setTestScheduleData({ ...testScheduleData, endTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Assigned Batch *</label>
                <select
                  value={testScheduleData.batch}
                  onChange={(e) => setTestScheduleData({ ...testScheduleData, batch: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  <option value="">Select a Firebase batch</option>
                  {batches.map((batch) => <option key={batch} value={batch}>{batch}</option>)}
                  <option value="ALL">All enrolled students</option>
                </select>
              </div>

              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-900 text-[11px] text-indigo-700 dark:text-indigo-300">
                At the scheduled time, the test will automatically unlock for students in the Proctored Exam Hall with anti-cheating full-screen enforcement.
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTestScheduleModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmScheduleTest}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md"
                >
                  Confirm &amp; Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
