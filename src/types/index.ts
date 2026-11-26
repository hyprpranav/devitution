export type UserRole = 'admin' | 'teacher' | 'student';

export interface User {
  id: string;
  name: string;
  email: string;
  username?: string;
  role: UserRole;
  photoUrl?: string;
  phone?: string;
  isActive: boolean;
  isPermanent?: boolean; // Protected root account that cannot be deleted or deactivated
  mustChangePassword?: boolean;
  profileId?: string; // Firestore profile document linked to this account
  studentId?: string; // Linked student record if role === 'student'
  teacherId?: string; // Linked teacher record if role === 'teacher'
  createdAt: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  photo: string;
  studentId: string; // e.g. "DEV-2026-001"
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  parentName: string;
  parentContact: string;
  studentContact: string;
  email: string;
  residentialAddress: string;
  schoolName: string;
  studyingClass: string; // e.g. "Class 1" through "Class 12"
  boardSyllabus?: 'CBSE' | 'Matriculation' | 'Tamil Nadu State Board' | 'ICSE';
  groupSpecialization?: string; // For Class 11 & 12: "Maths - Biology", "Computer Science", "Commerce", etc.
  academicYear: string;  // e.g. "2026-2027"
  tuitionBatch: string;  // e.g. "Morning Batch A", "Evening Batch B"
  enrolledSubjects: string[]; // Subject IDs or names
  admissionDate: string;
  upcomingExamDates: { examName: string; date: string }[];
  additionalInfo?: string;
  isActive: boolean;
  qrCode?: string;
}

export interface TeacherProfile {
  id: string;
  teacherId: string; // e.g. "TCH-001"
  name: string;
  email: string;
  phone: string;
  photo: string;
  subjectsTaught: string[];
  assignedBatches: string[];
  qualifications: string;
  joinedDate: string;
  isActive: boolean;
}

export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  studentId: string;
  studentName: string;
  studyingClass: string;
  batch: string;
  status: AttendanceStatus;
  arrivalTime: string;
  departureTime?: string;
  remarks?: string;
  markedBy: string; // Teacher or Admin name
  markedAt: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  studyingClass: string;
  description: string;
  color: string;
  icon?: string;
  chaptersCount: number;
}

export interface Chapter {
  id: string;
  subjectId: string;
  chapterNumber: number;
  title: string;
  description: string;
}

export interface Topic {
  id: string;
  chapterId: string;
  topicNumber: number;
  title: string;
}

export type MaterialType = 'pdf' | 'notes' | 'image' | 'link' | 'question_paper';

export interface StudyMaterial {
  id: string;
  subjectId: string;
  chapterId?: string;
  topicId?: string;
  title: string;
  type: MaterialType;
  fileUrl: string;
  fileName: string;
  fileSize?: string;
  description: string;
  uploadedBy: string;
  uploadedAt: string;
  isQuestionPaper?: boolean;
}

export interface UploadedDocument {
  id: string;
  fileName: string;
  fileUrl: string;
  publicId: string;
  format: string;
  bytes: number;
  purpose: 'question_paper';
  subjectId: string;
  uploadedBy: string;
  uploadedAt: string;
}

export type QuestionType = 'mcq' | 'multiple' | 'true_false' | 'short' | 'descriptive';

export interface Question {
  id: string;
  subjectId: string;
  chapterId?: string;
  questionNumber?: number;
  questionText: string;
  type: QuestionType;
  options?: string[];
  correctAnswer?: string | string[]; // Can be single option, array for multiple, or text/keywords
  marks: number;
  section?: string; // e.g. "Section A", "Part 1"
  explanation?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface Test {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  chapterTopic: string;
  totalMarks: number;
  durationMinutes: number;
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endDate: string;   // YYYY-MM-DD
  endTime: string;   // HH:mm
  instructions: string;
  negativeMarking: boolean;
  negativeMarkValue?: number;
  attemptsAllowed: number;
  assignedType: 'all' | 'class' | 'batch' | 'students';
  assignedTargets: string[]; // List of class names, batch names, or student IDs
  questions: Question[];
  isPublished: boolean;
  resultsReleased: boolean;
  createdBy: string;
  createdAt: string;
}

export interface SuspiciousActivityLog {
  timestamp: string;
  event:
    | 'tab_switch'
    | 'window_blur'
    | 'fullscreen_exit'
    | 'copy_attempt'
    | 'paste_attempt'
    | 'context_menu'
    | 'shortcut_blocked'
    | 'back_button';
  details: string;
}

export interface TestSubmission {
  id: string;
  testId: string;
  testTitle: string;
  subjectName: string;
  studentId: string;
  studentName: string;
  batch: string;
  studyingClass: string;
  answers: Record<string, string | string[]>; // questionId -> answer
  score: number;
  totalMarks: number;
  percentage: number;
  submittedAt: string;
  durationTakenMinutes: number;
  suspiciousActivityLogs: SuspiciousActivityLog[];
  status: 'evaluated' | 'pending_evaluation';
  teacherFeedback?: string;
  evaluatedBy?: string;
}

export interface Assignment {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  studyingClass: string;
  batch: string;
  deadline: string; // YYYY-MM-DD HH:mm
  description: string;
  instructions: string;
  totalMarks: number;
  referenceFileUrl?: string;
  referenceFileName?: string;
  assignedType: 'class' | 'batch' | 'students';
  assignedTargets: string[];
  isDailyAssessment?: boolean;
  createdBy: string;
  createdAt: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  subjectName: string;
  studentId: string;
  studentName: string;
  submissionText: string;
  fileUrl?: string;
  fileName?: string;
  submittedAt: string;
  status: 'submitted' | 'graded';
  score?: number;
  totalMarks: number;
  feedback?: string;
  gradedBy?: string;
  gradedAt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  titleTa?: string;
  message: string;
  messageTa?: string;
  type: 'test' | 'assignment' | 'material' | 'result' | 'announcement';
  targetRole: 'all' | 'student' | 'teacher';
  timestamp: string;
  link?: string;
  isRead?: boolean;
  isReadBy?: Record<string, boolean>;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  details?: string;
}

export interface RegistrationRequest {
  id: string;
  type: 'student' | 'teacher';
  name: string;
  email: string;
  phone: string;
  studyingClass?: string;
  boardSyllabus?: 'CBSE' | 'Matriculation' | 'Tamil Nadu State Board' | 'ICSE';
  groupSpecialization?: string;
  schoolName?: string;
  parentName?: string;
  parentContact?: string;
  tuitionBatch?: string;
  enrolledSubjects?: string[];
  qualifications?: string;
  subjectsTaught?: string[];
  photo?: string;
  residentialAddress?: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  adminNotes?: string;
}
