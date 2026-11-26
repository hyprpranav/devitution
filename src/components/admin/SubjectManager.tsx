import React, { useState } from 'react';
import { Subject, Chapter, StudyMaterial, MaterialType } from '../../types';
import { DataService } from '../../services/dataService';
import { CloudinaryService } from '../../services/cloudinary';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import {
  BookOpen,
  Plus,
  FolderPlus,
  FileText,
  FileSpreadsheet,
  Upload,
  Download,
  Trash2,
  Edit2,
  X,
  Search,
  Filter,
  Layers,
  ChevronRight,
  ExternalLink,
  Cloud,
  CheckCircle2,
} from 'lucide-react';

export const SubjectManager: React.FC = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const [subjects, setSubjects] = useState<Subject[]>(() => DataService.getSubjects());
  const [chapters, setChapters] = useState<Chapter[]>(() => DataService.getChapters());
  const [materials, setMaterials] = useState<StudyMaterial[]>(() => DataService.getMaterials());

  // Active Subject selection
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(() => subjects[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | MaterialType>('ALL');

  // Modals
  const [isAddSubjectOpen, setIsAddSubjectOpen] = useState(false);
  const [isAddChapterOpen, setIsAddChapterOpen] = useState(false);
  const [isUploadMaterialOpen, setIsUploadMaterialOpen] = useState(false);

  // New Subject Form
  const [newSubject, setNewSubject] = useState<Partial<Subject>>({
    name: '',
    code: '',
    studyingClass: '',
    description: '',
    color: 'from-blue-600 to-indigo-600',
    chaptersCount: 0,
  });

  // New Chapter Form
  const [newChapter, setNewChapter] = useState<Partial<Chapter>>({
    title: '',
    chapterNumber: 1,
    description: '',
  });

  // Upload Material Form
  const [newMaterial, setNewMaterial] = useState<Partial<StudyMaterial>>({
    title: '',
    type: 'pdf',
    fileName: '',
    fileUrl: '',
    fileSize: '1.5 MB',
    description: '',
    isQuestionPaper: false,
  });
  const [selectedUploadFile, setSelectedUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState('');

  const refreshAll = () => {
    setSubjects(DataService.getSubjects());
    setChapters(DataService.getChapters());
    setMaterials(DataService.getMaterials());
  };

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId) || subjects[0];
  const subjectChapters = chapters.filter((c) => c.subjectId === activeSubject?.id);
  const subjectMaterials = materials.filter((m) => {
    const matchesSub = m.subjectId === activeSubject?.id;
    const matchesSearch =
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.fileName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'ALL' || m.type === typeFilter;
    return matchesSub && matchesSearch && matchesType;
  });

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.name?.trim() || !newSubject.code?.trim() || !newSubject.studyingClass?.trim()) {
      setUploadError('Enter the subject name, subject code, and class.');
      return;
    }
    const subToSave: Subject = {
      id: 'sub-' + Date.now(),
      name: newSubject.name,
      code: newSubject.code,
      studyingClass: newSubject.studyingClass,
      description: newSubject.description || '',
      color: newSubject.color || 'from-indigo-600 to-blue-600',
      chaptersCount: Number(newSubject.chaptersCount) || 0,
    };
    try {
      await DataService.saveSubject(subToSave);
      setIsAddSubjectOpen(false);
      refreshAll();
      setSelectedSubjectId(subToSave.id);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Subject could not be saved to Firebase.');
    }
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapter.title || !activeSubject) return;
    const chapToSave: Chapter = {
      id: 'chap-' + Date.now(),
      subjectId: activeSubject.id,
      chapterNumber: Number(newChapter.chapterNumber) || subjectChapters.length + 1,
      title: newChapter.title,
      description: newChapter.description || '',
    };
    try {
      await DataService.saveChapter(chapToSave);
      setIsAddChapterOpen(false);
      refreshAll();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Chapter could not be saved to Firebase.');
    }
  };

  const handleUploadMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMaterial.title || !activeSubject) return;
    if (!selectedUploadFile) {
      setUploadError('Choose a file to upload to Cloudinary before publishing.');
      return;
    }

    setUploadError('');
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const res = await CloudinaryService.uploadFile(
        selectedUploadFile,
        'devitution_materials',
        (pct) => setUploadProgress(pct)
      );
      if (!res.success || !res.secureUrl) {
        throw new Error(res.error || 'Cloudinary did not return a document URL.');
      }

      const matToSave: StudyMaterial = {
        id: 'mat-' + Date.now(),
        subjectId: activeSubject.id,
        chapterId: subjectChapters[0]?.id || '',
        title: newMaterial.title,
        type: newMaterial.type as MaterialType,
        fileName: res.originalFilename,
        fileUrl: res.secureUrl,
        fileSize: (res.bytes / (1024 * 1024)).toFixed(2) + ' MB',
        description: newMaterial.description || '',
        uploadedBy: user?.name || '',
        uploadedAt: new Date().toISOString().split('T')[0],
        isQuestionPaper: newMaterial.type === 'question_paper',
      };
      await DataService.saveMaterial(matToSave);
      setIsUploadMaterialOpen(false);
      setSelectedUploadFile(null);
      setUploadProgress(0);
      setUploadError('');
      refreshAll();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Cloudinary document upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    if (window.confirm('Delete this study material?')) {
      try {
        await DataService.deleteMaterial(id);
        refreshAll();
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : 'Material could not be deleted from Firebase.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'பாடங்கள் & பாடக் குறிப்புகள் மேலாண்மை' : 'Subjects, Curriculum & Study Materials'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'ta'
              ? 'பாடங்கள் → அத்தியாயங்கள் → பாடக்குறிப்புகள், PDF மற்றும் மாதிரி வினாத்தாள்கள்'
              : 'Subject → Chapter → Topic hierarchy with downloadable notes, PDFs, and question papers'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsAddSubjectOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Subject</span>
          </button>
          <button
            onClick={() => setIsAddChapterOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 shadow-xs"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Add Chapter</span>
          </button>
          <button
            onClick={() => setIsUploadMaterialOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm"
          >
            <Upload className="w-4 h-4" />
            <span>{t('uploadMaterial')}</span>
          </button>
        </div>
      </div>

      {/* Horizontal Subject Selection Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {subjects.map((sub) => {
          const isSelected = sub.id === activeSubject?.id;
          return (
            <button
              key={sub.id}
              onClick={() => setSelectedSubjectId(sub.id)}
              className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all border ${
                isSelected
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50'
              }`}
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  isSelected ? 'bg-white' : 'bg-indigo-500'
                }`}
              />
              <span>{sub.name}</span>
              <span
                className={`px-1.5 py-0.5 text-[10px] rounded-md ${
                  isSelected ? 'bg-indigo-500/50 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {sub.studyingClass}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Subject Content Layout */}
      {activeSubject && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Chapters & Hierarchy */}
          <div className="space-y-4">
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                    {language === 'ta' ? 'அத்தியாயங்கள் & தலைப்புகள்' : 'Chapters & Units'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsAddChapterOpen(true)}
                  className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                >
                  + Add
                </button>
              </div>

              <div className="space-y-2">
                {subjectChapters.length > 0 ? (
                  subjectChapters.map((chap) => (
                    <div
                      key={chap.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs hover:border-indigo-200 dark:hover:border-indigo-900 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center text-[10px]">
                          {chap.chapterNumber}
                        </span>
                        <h4 className="font-bold text-slate-900 dark:text-white truncate">
                          {chap.title}
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-7 leading-relaxed">
                        {chap.description}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400 text-xs py-4 text-center">
                    No chapters added yet for this subject.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right 2 Columns: Study Materials & Question Papers */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search and Type Filter */}
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative w-full sm:max-w-xs">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search materials or question papers..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs">
                {(['ALL', 'pdf', 'notes', 'question_paper'] as (MaterialType | 'ALL')[]).map((tType) => (
                  <button
                    key={tType}
                    onClick={() => setTypeFilter(tType)}
                    className={`px-3 py-1.5 rounded-xl font-medium transition-colors uppercase text-[10px] tracking-wider ${
                      typeFilter === tType
                        ? 'bg-indigo-600 text-white shadow-xs font-semibold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {tType === 'question_paper' ? 'Papers' : tType}
                  </button>
                ))}
              </div>
            </div>

            {/* Materials List */}
            <div className="space-y-3">
              {subjectMaterials.length > 0 ? (
                subjectMaterials.map((mat) => (
                  <div
                    key={mat.id}
                    className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex items-start justify-between gap-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          mat.isQuestionPaper
                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                            : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                        }`}
                      >
                        {mat.isQuestionPaper ? (
                          <FileSpreadsheet className="w-5 h-5" />
                        ) : (
                          <FileText className="w-5 h-5" />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 dark:text-white text-xs leading-snug">
                            {mat.title}
                          </h4>
                          {mat.isQuestionPaper && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                              Question Paper
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          {mat.description}
                        </p>
                        <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400 font-mono">
                          <span>{mat.fileName}</span>
                          <span>•</span>
                          <span>{mat.fileSize}</span>
                          <span>•</span>
                          <span>Uploaded: {mat.uploadedAt} by {mat.uploadedBy}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={mat.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-semibold transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>View / Download</span>
                      </a>
                      <button
                        onClick={() => handleDeleteMaterial(mat.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-lg transition-colors"
                        title="Delete Material"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-center text-slate-400 text-xs">
                  No materials found. Click "Upload Study Material" to add documents or question papers.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Subject */}
      {isAddSubjectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Create New Subject</h3>
              <button onClick={() => setIsAddSubjectOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSubject} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Subject Name *</label>
                <input
                  type="text"
                  required
                  value={newSubject.name}
                  onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                  placeholder="e.g. Higher Secondary Mathematics"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Subject Code</label>
                  <input
                    type="text"
                    value={newSubject.code}
                    onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })}
                    placeholder="MAT-12"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Class / Standard</label>
                  <select
                    value={newSubject.studyingClass}
                    onChange={(e) => setNewSubject({ ...newSubject, studyingClass: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    <option value="Class 10">Class 10</option>
                    <option value="Class 11">Class 11</option>
                    <option value="Class 12">Class 12</option>
                    <option value="Class 9">Class 9</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Subject Overview / Syllabus Note</label>
                <textarea
                  rows={2}
                  value={newSubject.description}
                  onChange={(e) => setNewSubject({ ...newSubject, description: e.target.value })}
                  placeholder="Brief curriculum description..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddSubjectOpen(false)}
                  className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
                >
                  Save Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Chapter */}
      {isAddChapterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Add Chapter to {activeSubject?.name}</h3>
              <button onClick={() => setIsAddChapterOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveChapter} className="space-y-3 text-xs">
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block font-medium mb-1">Chapter #</label>
                  <input
                    type="number"
                    value={newChapter.chapterNumber}
                    onChange={(e) => setNewChapter({ ...newChapter, chapterNumber: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-center"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block font-medium mb-1">Chapter Title *</label>
                  <input
                    type="text"
                    required
                    value={newChapter.title}
                    onChange={(e) => setNewChapter({ ...newChapter, title: e.target.value })}
                    placeholder="e.g. Electromagnetic Induction"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Topics Description</label>
                <textarea
                  rows={2}
                  value={newChapter.description}
                  onChange={(e) => setNewChapter({ ...newChapter, description: e.target.value })}
                  placeholder="Faraday law, Lenz law, eddy currents, self and mutual inductance..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddChapterOpen(false)}
                  className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
                >
                  Save Chapter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Upload Study Material / Question Paper */}
      {isUploadMaterialOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Upload Material / Question Paper
              </h3>
              <button onClick={() => setIsUploadMaterialOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUploadMaterial} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  value={newMaterial.title}
                  onChange={(e) => setNewMaterial({ ...newMaterial, title: e.target.value })}
                  placeholder="e.g. Unit Test 2 Model Question Paper with Answers"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Material Type</label>
                  <select
                    value={newMaterial.type}
                    onChange={(e) =>
                      setNewMaterial({
                        ...newMaterial,
                        type: e.target.value as MaterialType,
                        isQuestionPaper: e.target.value === 'question_paper',
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    <option value="pdf">PDF Notes</option>
                    <option value="notes">Lecture Notes / Summary</option>
                    <option value="question_paper">Official Question Paper</option>
                    <option value="image">Diagram / Infographic</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">File Name</label>
                  <input
                    type="text"
                    value={newMaterial.fileName}
                    onChange={(e) => setNewMaterial({ ...newMaterial, fileName: e.target.value })}
                    placeholder="Chapter_Revision_Notes.pdf"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">
                  Upload Document / PDF File (Cloudinary Storage)
                </label>
                <div className="p-3 border-2 border-dashed border-indigo-200 dark:border-indigo-800 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:bg-indigo-50/30 transition-colors">
                  <Cloud className="w-5 h-5 text-indigo-500" />
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setUploadError('');
                        setSelectedUploadFile(f);
                        if (!newMaterial.title) setNewMaterial({ ...newMaterial, title: f.name.replace(/\.[^/.]+$/, '') });
                        setNewMaterial((prev) => ({ ...prev, fileName: f.name }));
                      }
                    }}
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
                  />
                  {selectedUploadFile && (
                    <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                      Selected: {selectedUploadFile.name} ({(selectedUploadFile.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  )}
                </div>
              </div>

              {uploadError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                  {uploadError}
                </p>
              )}

              {isUploading && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-indigo-600 font-semibold">
                    <span>Uploading to Cloudinary...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-600 h-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-medium mb-1">Description & Instructions</label>
                <textarea
                  rows={2}
                  value={newMaterial.description}
                  onChange={(e) => setNewMaterial({ ...newMaterial, description: e.target.value })}
                  placeholder="Includes 25 solved problems and blueprint..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => setIsUploadMaterialOpen(false)}
                  className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Uploading to Cloudinary...' : 'Upload & Publish'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
