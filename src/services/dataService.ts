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
  AuditLog,
} from '../types';

import {
  INITIAL_USERS,
  INITIAL_SUBJECTS,
  INITIAL_CHAPTERS,
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
  INITIAL_ATTENDANCE,
  INITIAL_STUDY_MATERIALS,
  INITIAL_QUESTIONS,
  INITIAL_TESTS,
  INITIAL_SUBMISSIONS,
  INITIAL_ASSIGNMENTS,
  INITIAL_ASSIGNMENT_SUBMISSIONS,
  INITIAL_NOTIFICATIONS,
} from '../data/mockData';

export interface CentreSettings {
  centreName: string;
  centreTagline: string;
  phone: string;
  email: string;
  address: string;
  academicYear: string;
  logoUrl?: string;
  primaryColor?: string;
}

const DEFAULT_SETTINGS: CentreSettings = {
  centreName: 'Devitution Academy of Excellence',
  centreTagline: 'Smart Tuition Centre Management & LMS',
  phone: '+91 98401 23456',
  email: 'contact@devitution.com',
  address: 'No. 42, Academy Boulevard, Anna Nagar, Chennai - 600040',
  academicYear: '2026-2027',
};

const STORAGE_KEYS = {
  USERS: 'devitution_users',
  STUDENTS: 'devitution_students',
  TEACHERS: 'devitution_teachers',
  SUBJECTS: 'devitution_subjects',
  CHAPTERS: 'devitution_chapters',
  ATTENDANCE: 'devitution_attendance',
  MATERIALS: 'devitution_materials',
  QUESTIONS: 'devitution_questions',
  TESTS: 'devitution_tests',
  SUBMISSIONS: 'devitution_submissions',
  ASSIGNMENTS: 'devitution_assignments',
  ASSIGNMENT_SUBMISSIONS: 'devitution_asg_submissions',
  NOTIFICATIONS: 'devitution_notifications',
  AUDIT_LOGS: 'devitution_audit_logs',
  SETTINGS: 'devitution_settings',
};

function getStorageItem<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(key);
    if (!item) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(item) as T;
  } catch (e) {
    console.error('Error loading key from localStorage:', key, e);
    return fallback;
  }
}

function setStorageItem<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving key to localStorage:', key, e);
  }
}

export const DataService = {
  // Reset all to sample defaults
  resetToDefaults: () => {
    setStorageItem(STORAGE_KEYS.USERS, INITIAL_USERS);
    setStorageItem(STORAGE_KEYS.STUDENTS, INITIAL_STUDENTS);
    setStorageItem(STORAGE_KEYS.TEACHERS, INITIAL_TEACHERS);
    setStorageItem(STORAGE_KEYS.SUBJECTS, INITIAL_SUBJECTS);
    setStorageItem(STORAGE_KEYS.CHAPTERS, INITIAL_CHAPTERS);
    setStorageItem(STORAGE_KEYS.ATTENDANCE, INITIAL_ATTENDANCE);
    setStorageItem(STORAGE_KEYS.MATERIALS, INITIAL_STUDY_MATERIALS);
    setStorageItem(STORAGE_KEYS.QUESTIONS, INITIAL_QUESTIONS);
    setStorageItem(STORAGE_KEYS.TESTS, INITIAL_TESTS);
    setStorageItem(STORAGE_KEYS.SUBMISSIONS, INITIAL_SUBMISSIONS);
    setStorageItem(STORAGE_KEYS.ASSIGNMENTS, INITIAL_ASSIGNMENTS);
    setStorageItem(STORAGE_KEYS.ASSIGNMENT_SUBMISSIONS, INITIAL_ASSIGNMENT_SUBMISSIONS);
    setStorageItem(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    setStorageItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  },

  // Users
  getUsers: (): User[] => getStorageItem(STORAGE_KEYS.USERS, INITIAL_USERS),
  saveUser: (user: User) => {
    const list = DataService.getUsers();
    const idx = list.findIndex((u) => u.id === user.id);
    if (idx >= 0) {
      list[idx] = user;
    } else {
      list.push(user);
    }
    setStorageItem(STORAGE_KEYS.USERS, list);
  },

  // Students
  getStudents: (): StudentProfile[] => getStorageItem(STORAGE_KEYS.STUDENTS, INITIAL_STUDENTS),
  getStudentById: (id: string): StudentProfile | undefined => {
    return DataService.getStudents().find((s) => s.id === id || s.studentId === id);
  },
  saveStudent: (student: StudentProfile) => {
    const list = DataService.getStudents();
    const idx = list.findIndex((s) => s.id === student.id);
    if (idx >= 0) {
      list[idx] = student;
    } else {
      list.unshift(student);
    }
    setStorageItem(STORAGE_KEYS.STUDENTS, list);
    DataService.logActivity('Admin/Teacher', 'Save Student Profile', student.name);
  },
  deleteStudent: (id: string) => {
    const list = DataService.getStudents().filter((s) => s.id !== id && s.studentId !== id);
    setStorageItem(STORAGE_KEYS.STUDENTS, list);
    DataService.logActivity('Admin', 'Delete Student', id);
  },

  // Teachers
  getTeachers: (): TeacherProfile[] => getStorageItem(STORAGE_KEYS.TEACHERS, INITIAL_TEACHERS),
  saveTeacher: (teacher: TeacherProfile) => {
    const list = DataService.getTeachers();
    const idx = list.findIndex((t) => t.id === teacher.id);
    if (idx >= 0) {
      list[idx] = teacher;
    } else {
      list.push(teacher);
    }
    setStorageItem(STORAGE_KEYS.TEACHERS, list);
    DataService.logActivity('Admin', 'Save Teacher', teacher.name);
  },
  deleteTeacher: (id: string) => {
    const list = DataService.getTeachers().filter((t) => t.id !== id);
    setStorageItem(STORAGE_KEYS.TEACHERS, list);
    DataService.logActivity('Admin', 'Delete Teacher', id);
  },

  // Attendance
  getAttendance: (): AttendanceRecord[] => getStorageItem(STORAGE_KEYS.ATTENDANCE, INITIAL_ATTENDANCE),
  markAttendance: (record: AttendanceRecord) => {
    const list = DataService.getAttendance();
    const idx = list.findIndex(
      (a) => a.date === record.date && (a.studentId === record.studentId || a.id === record.id)
    );
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...record };
    } else {
      list.unshift(record);
    }
    setStorageItem(STORAGE_KEYS.ATTENDANCE, list);
  },
  bulkMarkAttendance: (records: AttendanceRecord[]) => {
    const list = DataService.getAttendance();
    records.forEach((rec) => {
      const idx = list.findIndex((a) => a.date === rec.date && a.studentId === rec.studentId);
      if (idx >= 0) {
        list[idx] = rec;
      } else {
        list.unshift(rec);
      }
    });
    setStorageItem(STORAGE_KEYS.ATTENDANCE, list);
    DataService.logActivity('Teacher/Admin', 'Bulk Attendance Saved', `${records.length} students marked`);
  },

  // Subjects & Materials
  getSubjects: (): Subject[] => getStorageItem(STORAGE_KEYS.SUBJECTS, INITIAL_SUBJECTS),
  saveSubject: (subject: Subject) => {
    const list = DataService.getSubjects();
    const idx = list.findIndex((s) => s.id === subject.id);
    if (idx >= 0) {
      list[idx] = subject;
    } else {
      list.push(subject);
    }
    setStorageItem(STORAGE_KEYS.SUBJECTS, list);
    DataService.logActivity('Admin/Teacher', 'Save Subject', subject.name);
  },
  deleteSubject: (id: string) => {
    const list = DataService.getSubjects().filter((s) => s.id !== id);
    setStorageItem(STORAGE_KEYS.SUBJECTS, list);
  },

  getChapters: (): Chapter[] => getStorageItem(STORAGE_KEYS.CHAPTERS, INITIAL_CHAPTERS),
  saveChapter: (chapter: Chapter) => {
    const list = DataService.getChapters();
    const idx = list.findIndex((c) => c.id === chapter.id);
    if (idx >= 0) list[idx] = chapter;
    else list.push(chapter);
    setStorageItem(STORAGE_KEYS.CHAPTERS, list);
  },

  getMaterials: (): StudyMaterial[] => getStorageItem(STORAGE_KEYS.MATERIALS, INITIAL_STUDY_MATERIALS),
  saveMaterial: (mat: StudyMaterial) => {
    const list = DataService.getMaterials();
    const idx = list.findIndex((m) => m.id === mat.id);
    if (idx >= 0) list[idx] = mat;
    else list.unshift(mat);
    setStorageItem(STORAGE_KEYS.MATERIALS, list);
    DataService.logActivity('Teacher', 'Upload Material', mat.title);
  },
  deleteMaterial: (id: string) => {
    const list = DataService.getMaterials().filter((m) => m.id !== id);
    setStorageItem(STORAGE_KEYS.MATERIALS, list);
  },

  // Questions / Question Bank
  getQuestions: (): Question[] => getStorageItem(STORAGE_KEYS.QUESTIONS, INITIAL_QUESTIONS),
  saveQuestion: (q: Question) => {
    const list = DataService.getQuestions();
    const idx = list.findIndex((item) => item.id === q.id);
    if (idx >= 0) list[idx] = q;
    else list.unshift(q);
    setStorageItem(STORAGE_KEYS.QUESTIONS, list);
  },
  bulkSaveQuestions: (newQuestions: Question[]) => {
    const list = DataService.getQuestions();
    newQuestions.forEach((q) => {
      const idx = list.findIndex((item) => item.id === q.id);
      if (idx >= 0) list[idx] = q;
      else list.unshift(q);
    });
    setStorageItem(STORAGE_KEYS.QUESTIONS, list);
  },
  deleteQuestion: (id: string) => {
    const list = DataService.getQuestions().filter((q) => q.id !== id);
    setStorageItem(STORAGE_KEYS.QUESTIONS, list);
  },

  // Tests & Submissions
  getTests: (): Test[] => getStorageItem(STORAGE_KEYS.TESTS, INITIAL_TESTS),
  saveTest: (test: Test) => {
    const list = DataService.getTests();
    const idx = list.findIndex((t) => t.id === test.id);
    if (idx >= 0) list[idx] = test;
    else list.unshift(test);
    setStorageItem(STORAGE_KEYS.TESTS, list);
    DataService.logActivity('Teacher', 'Save Test', test.title);
  },
  deleteTest: (id: string) => {
    const list = DataService.getTests().filter((t) => t.id !== id);
    setStorageItem(STORAGE_KEYS.TESTS, list);
  },

  getSubmissions: (): TestSubmission[] => getStorageItem(STORAGE_KEYS.SUBMISSIONS, INITIAL_SUBMISSIONS),
  saveSubmission: (sub: TestSubmission) => {
    const list = DataService.getSubmissions();
    const idx = list.findIndex((s) => s.id === sub.id || (s.testId === sub.testId && s.studentId === sub.studentId));
    if (idx >= 0) list[idx] = sub;
    else list.unshift(sub);
    setStorageItem(STORAGE_KEYS.SUBMISSIONS, list);
    DataService.logActivity('Student', 'Exam Submitted', `${sub.studentName} - ${sub.testTitle}`);
  },

  // Assignments
  getAssignments: (): Assignment[] => getStorageItem(STORAGE_KEYS.ASSIGNMENTS, INITIAL_ASSIGNMENTS),
  saveAssignment: (asg: Assignment) => {
    const list = DataService.getAssignments();
    const idx = list.findIndex((a) => a.id === asg.id);
    if (idx >= 0) list[idx] = asg;
    else list.unshift(asg);
    setStorageItem(STORAGE_KEYS.ASSIGNMENTS, list);
    DataService.logActivity('Teacher', 'Create Assignment', asg.title);
  },
  deleteAssignment: (id: string) => {
    const list = DataService.getAssignments().filter((a) => a.id !== id);
    setStorageItem(STORAGE_KEYS.ASSIGNMENTS, list);
  },

  getAssignmentSubmissions: (): AssignmentSubmission[] =>
    getStorageItem(STORAGE_KEYS.ASSIGNMENT_SUBMISSIONS, INITIAL_ASSIGNMENT_SUBMISSIONS),
  saveAssignmentSubmission: (sub: AssignmentSubmission) => {
    const list = DataService.getAssignmentSubmissions();
    const idx = list.findIndex(
      (s) => s.id === sub.id || (s.assignmentId === sub.assignmentId && s.studentId === sub.studentId)
    );
    if (idx >= 0) list[idx] = sub;
    else list.unshift(sub);
    setStorageItem(STORAGE_KEYS.ASSIGNMENT_SUBMISSIONS, list);
    DataService.logActivity('Student/Teacher', 'Assignment Updated', `${sub.studentName} - ${sub.assignmentTitle}`);
  },

  // Notifications
  getNotifications: (): NotificationItem[] => getStorageItem(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS),
  addNotification: (notif: NotificationItem) => {
    const list = DataService.getNotifications();
    list.unshift(notif);
    setStorageItem(STORAGE_KEYS.NOTIFICATIONS, list);
  },
  markNotificationRead: (id: string) => {
    const list = DataService.getNotifications().map((n) => (n.id === id ? { ...n, isRead: true } : n));
    setStorageItem(STORAGE_KEYS.NOTIFICATIONS, list);
  },

  // Audit Logs
  getAuditLogs: (): AuditLog[] => getStorageItem(STORAGE_KEYS.AUDIT_LOGS, []),
  logActivity: (actor: string, action: string, target: string, details?: string) => {
    const logs = DataService.getAuditLogs();
    const entry: AuditLog = {
      id: 'log-' + Date.now(),
      actor,
      action,
      target,
      details,
      timestamp: new Date().toLocaleString(),
    };
    logs.unshift(entry);
    if (logs.length > 100) logs.pop();
    setStorageItem(STORAGE_KEYS.AUDIT_LOGS, logs);
  },

  // Settings
  getSettings: (): CentreSettings => getStorageItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS),
  saveSettings: (settings: CentreSettings) => {
    setStorageItem(STORAGE_KEYS.SETTINGS, settings);
  },
};
