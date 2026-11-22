import {
  StudentProfile,
  TeacherProfile,
  Subject,
  Chapter,
  StudyMaterial,
  Question,
  Test,
  TestSubmission,
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  NotificationItem,
  User,
} from '../types';

// Zero dummy users or fake teaser data
export const INITIAL_USERS: User[] = [];
export const INITIAL_STUDENTS: StudentProfile[] = [];
export const INITIAL_TEACHERS: TeacherProfile[] = [];
export const INITIAL_ATTENDANCE: AttendanceRecord[] = [];
export const INITIAL_STUDY_MATERIALS: StudyMaterial[] = [];
export const INITIAL_QUESTIONS: Question[] = [];
export const INITIAL_TESTS: Test[] = [];
export const INITIAL_SUBMISSIONS: TestSubmission[] = [];
export const INITIAL_ASSIGNMENTS: Assignment[] = [];
export const INITIAL_ASSIGNMENT_SUBMISSIONS: AssignmentSubmission[] = [];
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

// Standard academic curriculum structure (can be extended by Admin)
export const INITIAL_SUBJECTS: Subject[] = [
  {
    id: 'sub-sci-10',
    name: 'Science (Physics, Chem, Bio)',
    code: 'SCI-10',
    studyingClass: 'Class 10',
    description: 'Comprehensive CBSE & State Board Science with practical problem solving.',
    color: 'from-blue-500 to-indigo-600',
    chaptersCount: 16,
  },
  {
    id: 'sub-mat-10',
    name: 'Mathematics',
    code: 'MAT-10',
    studyingClass: 'Class 10',
    description: 'Algebra, Trigonometry, Geometry, Statistics and Coordinate Geometry.',
    color: 'from-emerald-500 to-teal-600',
    chaptersCount: 15,
  },
  {
    id: 'sub-phy-12',
    name: 'Physics',
    code: 'PHY-12',
    studyingClass: 'Class 12',
    description: 'Electrostatics, Magnetism, Optics, Modern Physics and Semiconductor Devices.',
    color: 'from-purple-500 to-pink-600',
    chaptersCount: 14,
  },
  {
    id: 'sub-che-12',
    name: 'Chemistry',
    code: 'CHE-12',
    studyingClass: 'Class 12',
    description: 'Physical, Inorganic and Organic Chemistry for Board & Competitive exams.',
    color: 'from-amber-500 to-orange-600',
    chaptersCount: 16,
  },
];

export const INITIAL_CHAPTERS: Chapter[] = [
  {
    id: 'chap-sci-1',
    subjectId: 'sub-sci-10',
    chapterNumber: 1,
    title: 'Chemical Reactions and Equations',
    description: 'Types of chemical reactions, balancing equations, corrosion and rancidity.',
  },
  {
    id: 'chap-sci-10',
    subjectId: 'sub-sci-10',
    chapterNumber: 10,
    title: 'Light – Reflection and Refraction',
    description: 'Spherical mirrors, lens formula, magnification and refractive index.',
  },
];
