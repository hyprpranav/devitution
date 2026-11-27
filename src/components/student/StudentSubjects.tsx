import React, { useState } from 'react';
import { Subject, Chapter, StudyMaterial } from '../../types';
import { DataService } from '../../services/dataService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { getEnrolledSubjectRecords } from '../../data/studentSubjectCatalog';
import {
  BookOpen,
  FileText,
  FileSpreadsheet,
  Download,
  Search,
  Layers,
  ExternalLink,
} from 'lucide-react';

export const StudentSubjects: React.FC = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  );

  // Enforce rule: Students see only subjects enrolled by them!
  const allSubjects = DataService.getSubjects();
  const studentSubjects = getEnrolledSubjectRecords(student, allSubjects);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    studentSubjects[0]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState('');

  const chapters = DataService.getChapters();
  const materials = DataService.getMaterials();

  const activeSubject =
    studentSubjects.find((s) => s.id === selectedSubjectId) || studentSubjects[0];

  const subjectChapters = chapters.filter((c) => c.subjectId === activeSubject?.id);
  const subjectMaterials = materials.filter(
    (m) =>
      m.subjectId === activeSubject?.id &&
      (m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          {language === 'ta' ? 'என் பாடங்கள் & பாடக் குறிப்புகள்' : 'My Enrolled Subjects & Learning Resources'}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {language === 'ta'
            ? 'நீங்கள் பதிவு செய்த பாடங்களின் அத்தியாயங்கள், PDF குறிப்புகள் மற்றும் மாதிரி வினாத்தாள்கள்'
            : 'Access chapter-wise notes, PDF summaries, and question papers for your enrolled curriculum.'}
        </p>
      </div>

      {/* Subject Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {studentSubjects.map((sub) => {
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
              <div className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : 'bg-indigo-500'}`} />
              <span>{sub.name}</span>
              <span
                className={`px-1.5 py-0.5 text-[10px] rounded-md ${
                  isSelected ? 'bg-indigo-500/50 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {sub.code}
              </span>
            </button>
          );
        })}
      </div>

      {activeSubject ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Chapters Hierarchy */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Chapters in {activeSubject.name}
              </h3>
            </div>

            <div className="space-y-2">
              {subjectChapters.map((chap) => (
                <div
                  key={chap.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs"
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
              ))}
            </div>
          </div>

          {/* Right: Study Materials and Question Papers */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search */}
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex items-center justify-between">
              <div className="relative w-full max-w-sm">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search materials or formula notes..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>
              <span className="text-xs text-slate-400 font-medium">
                {subjectMaterials.length} Documents
              </span>
            </div>

            {/* List */}
            <div className="space-y-3">
              {subjectMaterials.length === 0 && (
                <p className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400">
                  No learning resources have been uploaded for this subject yet.
                </p>
              )}
              {subjectMaterials.map((mat) => (
                <div
                  key={mat.id}
                  className="p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs flex items-start justify-between gap-4 hover:shadow-md transition-shadow"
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
                          <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                            Model Paper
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
                        <span>By {mat.uploadedBy}</span>
                      </div>
                    </div>
                  </div>

                  <a
                    href={mat.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-semibold shrink-0 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-center text-slate-400 text-xs">
          No enrolled subjects found. Contact your tuition centre administrator to enroll in subjects.
        </div>
      )}
    </div>
  );
};
