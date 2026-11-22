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
  RegistrationRequest,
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
  PASSWORDS: 'devitution_passwords',
  REGISTRATION_REQUESTS: 'devitution_registration_requests',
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

export const PERMANENT_ROOT_ADMIN: User = {
  id: 'usr-admin-root',
  name: 'Nirmala Devi G',
  username: 'devitution7',
  email: 'devitution7@gmail.com',
  role: 'admin',
  phone: '+91 98401 23456',
  isActive: true,
  isPermanent: true,
  mustChangePassword: false,
  createdAt: '2026-11-22',
};

const PERMANENT_ROOT_PASSWORD = 'devigopi@7';

// Auto-purge dummy users if user asked to purge all dummy data
(() => {
  try {
    const usersJson = localStorage.getItem(STORAGE_KEYS.USERS);
    if (usersJson && (usersJson.includes('@devitution.com') || usersJson.includes('usr-admin-1'))) {
      localStorage.removeItem(STORAGE_KEYS.USERS);
      localStorage.removeItem(STORAGE_KEYS.STUDENTS);
      localStorage.removeItem(STORAGE_KEYS.TEACHERS);
      localStorage.removeItem(STORAGE_KEYS.ATTENDANCE);
      localStorage.removeItem(STORAGE_KEYS.MATERIALS);
      localStorage.removeItem(STORAGE_KEYS.QUESTIONS);
      localStorage.removeItem(STORAGE_KEYS.TESTS);
      localStorage.removeItem(STORAGE_KEYS.SUBMISSIONS);
      localStorage.removeItem(STORAGE_KEYS.ASSIGNMENTS);
      localStorage.removeItem(STORAGE_KEYS.ASSIGNMENT_SUBMISSIONS);
      localStorage.removeItem('devitution_current_user');
    }
  } catch (e) {}
})();

export const DataService = {
  // Wipe all test/dummy records, preserving permanent root admin
  purgeAllDummyData: () => {
    setStorageItem(STORAGE_KEYS.USERS, [PERMANENT_ROOT_ADMIN]);
    setStorageItem(STORAGE_KEYS.STUDENTS, []);
    setStorageItem(STORAGE_KEYS.TEACHERS, []);
    setStorageItem(STORAGE_KEYS.ATTENDANCE, []);
    setStorageItem(STORAGE_KEYS.MATERIALS, []);
    setStorageItem(STORAGE_KEYS.QUESTIONS, []);
    setStorageItem(STORAGE_KEYS.TESTS, []);
    setStorageItem(STORAGE_KEYS.SUBMISSIONS, []);
    setStorageItem(STORAGE_KEYS.ASSIGNMENTS, []);
    setStorageItem(STORAGE_KEYS.ASSIGNMENT_SUBMISSIONS, []);
    setStorageItem(STORAGE_KEYS.NOTIFICATIONS, []);
    const passwords: Record<string, string> = {};
    passwords[PERMANENT_ROOT_ADMIN.email.toLowerCase()] = PERMANENT_ROOT_PASSWORD;
    passwords[PERMANENT_ROOT_ADMIN.username!.toLowerCase()] = PERMANENT_ROOT_PASSWORD;
    setStorageItem(STORAGE_KEYS.PASSWORDS, passwords);
    localStorage.removeItem('devitution_current_user');
  },

  // Users (guarantees permanent root administrator exists)
  getUsers: (): User[] => {
    const list = getStorageItem<User[]>(STORAGE_KEYS.USERS, []);
    const hasRoot = list.some(
      (u) =>
        u.email.toLowerCase() === PERMANENT_ROOT_ADMIN.email.toLowerCase() ||
        (u.username && u.username.toLowerCase() === PERMANENT_ROOT_ADMIN.username?.toLowerCase())
    );
    if (!hasRoot) {
      list.unshift(PERMANENT_ROOT_ADMIN);
      setStorageItem(STORAGE_KEYS.USERS, list);
    }
    return list;
  },

  saveUser: (user: User) => {
    const list = DataService.getUsers();
    // Protect permanent root admin properties
    if (
      user.email.toLowerCase() === PERMANENT_ROOT_ADMIN.email.toLowerCase() ||
      (user.username && user.username.toLowerCase() === PERMANENT_ROOT_ADMIN.username?.toLowerCase())
    ) {
      user.isPermanent = true;
      user.role = 'admin';
      user.isActive = true;
      user.name = 'Nirmala Devi G';
      user.username = 'devitution7';
      user.email = 'devitution7@gmail.com';
    }
    const idx = list.findIndex(
      (u) =>
        u.id === user.id ||
        u.email.toLowerCase() === user.email.toLowerCase() ||
        (user.username && u.username && u.username.toLowerCase() === user.username.toLowerCase())
    );
    if (idx >= 0) {
      list[idx] = user;
    } else {
      list.push(user);
    }
    setStorageItem(STORAGE_KEYS.USERS, list);
  },

  deleteUser: (id: string) => {
    const list = DataService.getUsers();
    const target = list.find((u) => u.id === id);
    if (
      target?.isPermanent ||
      target?.email.toLowerCase() === PERMANENT_ROOT_ADMIN.email.toLowerCase() ||
      target?.username?.toLowerCase() === PERMANENT_ROOT_ADMIN.username?.toLowerCase()
    ) {
      console.warn('Action denied: The permanent root Administrator account cannot be deleted.');
      if (typeof window !== 'undefined') {
        alert('Action Denied: Permanent root Administrator account (Nirmala Devi G) cannot be deleted.');
      }
      return;
    }
    const filtered = list.filter((u) => u.id !== id);
    setStorageItem(STORAGE_KEYS.USERS, filtered);
  },

  // Password store (hashed or key-value mapped for testing without exposing in plain user objects)
  getPassword: (identifier: string): string | undefined => {
    const clean = identifier.toLowerCase().trim();
    if (
      clean === PERMANENT_ROOT_ADMIN.email.toLowerCase() ||
      clean === PERMANENT_ROOT_ADMIN.username!.toLowerCase()
    ) {
      return PERMANENT_ROOT_PASSWORD;
    }
    const passwords = getStorageItem<Record<string, string>>(STORAGE_KEYS.PASSWORDS, {});
    return passwords[clean];
  },

  setPassword: (emailOrUser: string, pass: string) => {
    const clean = emailOrUser.toLowerCase().trim();
    const passwords = getStorageItem<Record<string, string>>(STORAGE_KEYS.PASSWORDS, {});
    passwords[clean] = pass;
    setStorageItem(STORAGE_KEYS.PASSWORDS, passwords);
  },

  // Create Super Admin Account
  createSuperAdmin: (email: string, password?: string, name: string = 'Nirmala Devi G', phone: string = ''): User => {
    const newAdmin: User = {
      id: 'admin-' + Date.now(),
      name,
      email: email.trim().toLowerCase(),
      role: 'admin',
      phone,
      isActive: true,
      createdAt: new Date().toISOString().split('T')[0],
      mustChangePassword: false,
    };
    DataService.saveUser(newAdmin);
    if (password) {
      DataService.setPassword(newAdmin.email, password);
    }
    DataService.logActivity('System', 'Create Super Admin', newAdmin.email);
    return newAdmin;
  },

  // Students
  getStudents: (): StudentProfile[] => getStorageItem(STORAGE_KEYS.STUDENTS, []),
  getStudentById: (id: string): StudentProfile | undefined => {
    return DataService.getStudents().find((s) => s.id === id || s.studentId === id);
  },
  saveStudent: (student: StudentProfile) => {
    const list = DataService.getStudents();
    const idx = list.findIndex((s) => s.id === student.id || s.studentId === student.studentId);
    if (idx >= 0) {
      list[idx] = student;
    } else {
      list.unshift(student);
    }
    setStorageItem(STORAGE_KEYS.STUDENTS, list);

    // Also ensure linked User record exists for student login
    if (student.email) {
      DataService.saveUser({
        id: 'usr-' + student.studentId,
        name: student.name,
        email: student.email,
        role: 'student',
        studentId: student.studentId,
        phone: student.studentContact,
        isActive: student.isActive,
        createdAt: student.admissionDate || new Date().toISOString().split('T')[0],
      });
    }

    DataService.logActivity('Admin/Teacher', 'Save Student Profile', student.name);
  },
  deleteStudent: (id: string) => {
    const list = DataService.getStudents().filter((s) => s.id !== id && s.studentId !== id);
    setStorageItem(STORAGE_KEYS.STUDENTS, list);
    DataService.logActivity('Admin', 'Delete Student', id);
  },

  // Teachers
  getTeachers: (): TeacherProfile[] => getStorageItem(STORAGE_KEYS.TEACHERS, []),
  saveTeacher: (teacher: TeacherProfile) => {
    const list = DataService.getTeachers();
    const idx = list.findIndex((t) => t.id === teacher.id || t.teacherId === teacher.teacherId);
    if (idx >= 0) {
      list[idx] = teacher;
    } else {
      list.push(teacher);
    }
    setStorageItem(STORAGE_KEYS.TEACHERS, list);

    // Also ensure linked User record exists for teacher login
    if (teacher.email) {
      DataService.saveUser({
        id: 'usr-' + teacher.teacherId,
        name: teacher.name,
        email: teacher.email,
        role: 'teacher',
        teacherId: teacher.teacherId,
        phone: teacher.phone,
        isActive: teacher.isActive,
        createdAt: teacher.joinedDate || new Date().toISOString().split('T')[0],
      });
    }

    DataService.logActivity('Admin', 'Save Teacher', teacher.name);
  },
  deleteTeacher: (id: string) => {
    const list = DataService.getTeachers().filter((t) => t.id !== id);
    setStorageItem(STORAGE_KEYS.TEACHERS, list);
    DataService.logActivity('Admin', 'Delete Teacher', id);
  },

  // Attendance
  getAttendance: (): AttendanceRecord[] => getStorageItem(STORAGE_KEYS.ATTENDANCE, []),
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

  getMaterials: (): StudyMaterial[] => getStorageItem(STORAGE_KEYS.MATERIALS, []),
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
  getQuestions: (): Question[] => getStorageItem(STORAGE_KEYS.QUESTIONS, []),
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
  getTests: (): Test[] => getStorageItem(STORAGE_KEYS.TESTS, []),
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

  getSubmissions: (): TestSubmission[] => getStorageItem(STORAGE_KEYS.SUBMISSIONS, []),
  saveSubmission: (sub: TestSubmission) => {
    const list = DataService.getSubmissions();
    const idx = list.findIndex((s) => s.id === sub.id || (s.testId === sub.testId && s.studentId === sub.studentId));
    if (idx >= 0) list[idx] = sub;
    else list.unshift(sub);
    setStorageItem(STORAGE_KEYS.SUBMISSIONS, list);
    DataService.logActivity('Student', 'Exam Submitted', `${sub.studentName} - ${sub.testTitle}`);
  },

  // Assignments
  getAssignments: (): Assignment[] => getStorageItem(STORAGE_KEYS.ASSIGNMENTS, []),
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
    getStorageItem(STORAGE_KEYS.ASSIGNMENT_SUBMISSIONS, []),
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
  getNotifications: (): NotificationItem[] => getStorageItem(STORAGE_KEYS.NOTIFICATIONS, []),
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

  // Registration & Admission Requests (Self-Service with Admin Approval)
  getRegistrationRequests: (): RegistrationRequest[] =>
    getStorageItem(STORAGE_KEYS.REGISTRATION_REQUESTS, []),

  saveRegistrationRequest: (req: RegistrationRequest) => {
    const list = DataService.getRegistrationRequests();
    const idx = list.findIndex((r) => r.id === req.id);
    if (idx >= 0) list[idx] = req;
    else list.unshift(req);
    setStorageItem(STORAGE_KEYS.REGISTRATION_REQUESTS, list);
    DataService.logActivity('System', 'Registration Request Submitted', `${req.name} (${req.type})`);
  },

  deleteRegistrationRequest: (id: string) => {
    const list = DataService.getRegistrationRequests().filter((r) => r.id !== id);
    setStorageItem(STORAGE_KEYS.REGISTRATION_REQUESTS, list);
  },

  rejectRegistrationRequest: (id: string, notes?: string) => {
    const list = DataService.getRegistrationRequests().map((r) => {
      if (r.id === id) {
        return { ...r, status: 'rejected' as const, adminNotes: notes || 'Application rejected by administration.' };
      }
      return r;
    });
    setStorageItem(STORAGE_KEYS.REGISTRATION_REQUESTS, list);
    DataService.logActivity('Admin', 'Registration Rejected', `Request ${id}`);
  },

  approveRegistrationRequest: (id: string): { success: boolean; message: string; recordId?: string } => {
    const list = DataService.getRegistrationRequests();
    const req = list.find((r) => r.id === id);
    if (!req) return { success: false, message: 'Request not found' };

    if (req.type === 'student') {
      const studentCount = DataService.getStudents().length + 1;
      const studentId = `DEV-${new Date().getFullYear()}-${String(studentCount).padStart(3, '0')}`;

      const newStudent: StudentProfile = {
        id: 'std-' + Date.now(),
        studentId,
        name: req.name,
        photo: req.photo || '',
        dob: '2010-01-01',
        gender: 'Male',
        parentName: req.parentName || 'Parent / Guardian',
        parentContact: req.parentContact || req.phone,
        studentContact: req.phone,
        email: req.email.toLowerCase().trim(),
        residentialAddress: req.residentialAddress || 'Tuition Academy Catchment Area',
        schoolName: req.schoolName || 'Partner High School',
        studyingClass: req.studyingClass || 'Class 10',
        academicYear: '2026-2027',
        tuitionBatch: req.tuitionBatch || 'Morning Batch A',
        enrolledSubjects: req.enrolledSubjects || ['Science (Physics, Chem, Bio)', 'Mathematics'],
        admissionDate: new Date().toISOString().split('T')[0],
        upcomingExamDates: [{ examName: 'Mid-Term Assessment', date: '2026-12-15' }],
        isActive: true,
      };

      DataService.saveStudent(newStudent);
      if (req.password) {
        DataService.setPassword(newStudent.email, req.password);
        DataService.setPassword(newStudent.studentId, req.password);
      } else {
        DataService.setPassword(newStudent.email, 'Student@123');
        DataService.setPassword(newStudent.studentId, 'Student@123');
      }

      // Mark approved
      req.status = 'approved';
      setStorageItem(STORAGE_KEYS.REGISTRATION_REQUESTS, list);
      DataService.logActivity('Admin', 'Approved Student Admission', `${req.name} (${studentId})`);
      return { success: true, message: `Approved! Assigned Student ID: ${studentId}`, recordId: studentId };
    } else {
      // Teacher approval
      const teacherCount = DataService.getTeachers().length + 1;
      const teacherId = `TCH-${String(teacherCount).padStart(3, '0')}`;

      const newTeacher: TeacherProfile = {
        id: 'tch-' + Date.now(),
        teacherId,
        name: req.name,
        email: req.email.toLowerCase().trim(),
        phone: req.phone,
        photo: req.photo || '',
        subjectsTaught: req.subjectsTaught || ['Science', 'Mathematics'],
        assignedBatches: [req.tuitionBatch || 'Morning Batch A'],
        qualifications: req.qualifications || 'B.Sc, B.Ed Faculty Mentor',
        joinedDate: new Date().toISOString().split('T')[0],
        isActive: true,
      };

      DataService.saveTeacher(newTeacher);
      if (req.password) {
        DataService.setPassword(newTeacher.email, req.password);
      } else {
        DataService.setPassword(newTeacher.email, 'Teacher@123');
      }

      req.status = 'approved';
      setStorageItem(STORAGE_KEYS.REGISTRATION_REQUESTS, list);
      DataService.logActivity('Admin', 'Approved Staff Appointment', `${req.name} (${teacherId})`);
      return { success: true, message: `Approved! Assigned Staff ID: ${teacherId}`, recordId: teacherId };
    }
  },
};
