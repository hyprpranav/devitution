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
  AttendanceStatus,
  NotificationItem,
  User,
  AuditLog,
  RegistrationRequest,
  UploadedDocument,
} from '../types';
import { FirebaseDataStore } from './firebaseDataStore';
import { FirebaseFunctionsService } from './firebaseFunctions';
import { CloudinaryService } from './cloudinary';
import { collection, doc, FieldPath, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { auth, db } from './firebase';

export interface CentreSettings {
  centreName: string;
  centreTagline: string;
  phone: string;
  email: string;
  address: string;
  academicYear: string;
  logoUrl?: string;
  primaryColor?: string;
  cloudinaryCloudName?: string;
  cloudinaryUploadPreset?: string;
}

export type OwnProfileUpdate = {
  name: string;
  phone: string;
  photoUrl: string;
  student?: Pick<
    StudentProfile,
    'dob' | 'gender' | 'parentName' | 'parentContact' | 'residentialAddress' | 'schoolName' | 'additionalInfo'
  >;
};

const DEFAULT_SETTINGS: CentreSettings = {
  centreName: '',
  centreTagline: '',
  phone: '',
  email: '',
  address: '',
  academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
};

export const STORAGE_KEYS = {
  USERS: 'devitution_users',
  STUDENTS: 'devitution_students',
  TEACHERS: 'devitution_teachers',
  SUBJECTS: 'devitution_subjects',
  CHAPTERS: 'devitution_chapters',
  ATTENDANCE: 'devitution_attendance',
  MATERIALS: 'devitution_materials',
  UPLOADED_DOCUMENTS: 'devitution_uploaded_documents',
  QUESTIONS: 'devitution_questions',
  TESTS: 'devitution_tests',
  SUBMISSIONS: 'devitution_submissions',
  ASSIGNMENTS: 'devitution_assignments',
  ASSIGNMENT_SUBMISSIONS: 'devitution_asg_submissions',
  NOTIFICATIONS: 'devitution_notifications',
  AUDIT_LOGS: 'devitution_audit_logs',
  SETTINGS: 'devitution_settings',
  REGISTRATION_REQUESTS: 'devitution_registration_requests',
};

const getStorageItem = <T>(key: string, fallback: T): T =>
  FirebaseDataStore.get(key, fallback);

const setStorageItem = <T>(key: string, data: T): Promise<void> =>
  FirebaseDataStore.save(key, data);

const LEGACY_CENTRE_SETTING_FIELDS = [
  'centreName',
  'centreTagline',
  'phone',
  'email',
  'address',
  'academicYear',
  'logoUrl',
  'primaryColor',
  'cloudinaryCloudName',
  'cloudinaryUploadPreset',
] as const;

const parseLegacySettings = (key: string): Record<string, unknown> | undefined => {
  const raw = window.localStorage.getItem(key);
  if (!raw) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Saved settings "${key}" could not be read. They were left untouched; contact support before clearing browser data.`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Saved settings "${key}" have an invalid format and were left untouched.`);
  }
  return parsed as Record<string, unknown>;
};

const migrateLegacyCentreSettings = async (): Promise<void> => {
  if (typeof window === 'undefined') return;

  const settingsKey = 'devitution_settings';
  const cloudinaryKey = 'devitution_cloudinary_config';
  const legacySettings = parseLegacySettings(settingsKey);
  const legacyCloudinary = parseLegacySettings(cloudinaryKey);
  if (!legacySettings && !legacyCloudinary) return;

  const currentSettings = FirebaseDataStore.get<Record<string, unknown>>(STORAGE_KEYS.SETTINGS, {});
  const patch: Record<string, unknown> = {};

  LEGACY_CENTRE_SETTING_FIELDS.forEach((field) => {
    const source = field === 'cloudinaryCloudName' || field === 'cloudinaryUploadPreset'
      ? legacyCloudinary?.[field === 'cloudinaryCloudName' ? 'cloudName' : 'uploadPreset']
        ?? legacySettings?.[field]
      : legacySettings?.[field];
    if (typeof source !== 'string') return;

    const currentValue = currentSettings[field];
    const isCloudinaryField = field === 'cloudinaryCloudName' || field === 'cloudinaryUploadPreset';
    if (!(field in currentSettings) || (isCloudinaryField && currentValue === '')) {
      patch[field] = source;
    }
  });

  if (Object.keys(patch).length > 0) {
    await FirebaseDataStore.save(STORAGE_KEYS.SETTINGS, { ...currentSettings, ...patch });
  }

  window.localStorage.removeItem(settingsKey);
  window.localStorage.removeItem(cloudinaryKey);
};

export const PERMANENT_ROOT_ADMIN: User = {
  id: 'usr-admin-root',
  name: 'Nirmala Devi G',
  username: 'devitution7',
  email: 'devitution7@gmail.com',
  role: 'admin',
  isActive: true,
  isPermanent: true,
  mustChangePassword: false,
  createdAt: '2026-11-22',
};

export const DataService = {
  initializeFromFirebase: async (role: User['role'], uid: string, studentId?: string) => {
    await FirebaseDataStore.loadForUser(role, uid, studentId);
    if (role === 'admin') await migrateLegacyCentreSettings();
    const settings = DataService.getSettings();
    const configuredCloudinary = CloudinaryService.getConfig();
    CloudinaryService.saveConfig({
      cloudName: settings.cloudinaryCloudName || configuredCloudinary.cloudName,
      uploadPreset: settings.cloudinaryUploadPreset || configuredCloudinary.uploadPreset,
    });
  },

  clearMemory: () => {
    FirebaseDataStore.clearCache();
    CloudinaryService.resetConfig();
  },

  getUsers: (): User[] => getStorageItem(STORAGE_KEYS.USERS, []),

  saveUser: async (user: User): Promise<void> => {
    if (!user.id) throw new Error('A Firebase user ID is required.');
    const users = DataService.getUsers();
    const existing = users.find((item) => item.id === user.id);
    const next = existing ? users.map((item) => item.id === user.id ? user : item) : [...users, user];
    await setStorageItem(STORAGE_KEYS.USERS, next);
  },

  deleteUser: async (id: string): Promise<void> => {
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
      throw new Error('The permanent root administrator account cannot be deleted.');
    }
    const targetRole = target?.role;
    if (target && (targetRole === 'student' || targetRole === 'teacher') && target.profileId) {
      await FirebaseFunctionsService.deleteManagedAccount(targetRole, target.profileId);
      await setStorageItem(STORAGE_KEYS.USERS, list.filter((u) => u.id !== id));
    } else {
      throw new Error('Only student and teacher Firebase accounts can be deleted here.');
    }
  },

  // Generate Next Student ID: 5-character format 'DT001', 'DT002', ..., 'DT030'
  // Based on max existing DT sequence so deleting any prior student never renumbers remaining students
  generateNextStudentId: (): string => {
    const students = DataService.getStudents();
    let maxNum = 0;
    students.forEach((s) => {
      const match = s.studentId && s.studentId.match(/DT(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    });
    const nextNum = maxNum + 1;
    return `DT${String(nextNum).padStart(3, '0')}`;
  },

  // Students
  getStudents: (): StudentProfile[] => getStorageItem(STORAGE_KEYS.STUDENTS, []),
  getStudentById: (id: string): StudentProfile | undefined => {
    const clean = id.trim().toLowerCase();
    return DataService.getStudents().find(
      (s) => s.id === id || s.studentId.toLowerCase() === clean
    );
  },
  saveStudent: async (student: StudentProfile): Promise<void> => {
    const list = DataService.getStudents();
    const idx = list.findIndex((s) => s.id === student.id || s.studentId === student.studentId);
    if (idx >= 0) {
      list[idx] = student;
    } else {
      list.unshift(student);
    }
    await setStorageItem(STORAGE_KEYS.STUDENTS, list);
    await DataService.logActivity('Admin/Teacher', 'Save Student Profile', `${student.name} (${student.studentId})`);
  },
  provisionStudentAccount: async (student: StudentProfile): Promise<{ created: boolean }> => {
    const result = await FirebaseFunctionsService.provisionUserAccount('student', student);
    const students = DataService.getStudents();
    const next = students.some((item) => item.id === student.id)
      ? students.map((item) => item.id === student.id ? student : item)
      : [student, ...students];
    FirebaseDataStore.replaceCache(STORAGE_KEYS.STUDENTS, next);
    const users = DataService.getUsers();
    const account: User = {
      id: result.uid,
      profileId: student.id,
      name: student.name,
      email: result.email,
      role: 'student',
      studentId: student.studentId,
      phone: student.studentContact,
      isActive: student.isActive,
      createdAt: new Date().toISOString(),
    };
    FirebaseDataStore.replaceCache(
      STORAGE_KEYS.USERS,
      users.some((item) => item.id === account.id)
        ? users.map((item) => item.id === account.id ? account : item)
        : [...users, account]
    );
    return { created: result.created };
  },
  deleteStudent: async (id: string): Promise<void> => {
    const student = DataService.getStudentById(id);
    if (!student) throw new Error(`Student "${id}" was not found in Firebase.`);
    await FirebaseFunctionsService.deleteManagedAccount('student', student.id);
    await setStorageItem(STORAGE_KEYS.STUDENTS, DataService.getStudents().filter((s) => s.id !== student.id));
    const users = DataService.getUsers().filter((u) => u.studentId !== student.studentId);
    await setStorageItem(STORAGE_KEYS.USERS, users);
    await DataService.logActivity('Admin', 'Delete Student', student.studentId);
  },

  // Teachers
  getTeachers: (): TeacherProfile[] => getStorageItem(STORAGE_KEYS.TEACHERS, []),
  saveTeacher: async (teacher: TeacherProfile): Promise<void> => {
    const list = DataService.getTeachers();
    const idx = list.findIndex((t) => t.id === teacher.id || t.teacherId === teacher.teacherId);
    if (idx >= 0) {
      list[idx] = teacher;
    } else {
      list.push(teacher);
    }
    await setStorageItem(STORAGE_KEYS.TEACHERS, list);
    await DataService.logActivity('Admin', 'Save Teacher', teacher.name);
  },
  provisionTeacherAccount: async (teacher: TeacherProfile): Promise<{ created: boolean }> => {
    const result = await FirebaseFunctionsService.provisionUserAccount('teacher', teacher);
    const teachers = DataService.getTeachers();
    const next = teachers.some((item) => item.id === teacher.id)
      ? teachers.map((item) => item.id === teacher.id ? teacher : item)
      : [...teachers, teacher];
    FirebaseDataStore.replaceCache(STORAGE_KEYS.TEACHERS, next);
    const users = DataService.getUsers();
    const account: User = {
      id: result.uid,
      profileId: teacher.id,
      name: teacher.name,
      email: result.email,
      role: 'teacher',
      teacherId: teacher.teacherId,
      phone: teacher.phone,
      isActive: teacher.isActive,
      createdAt: new Date().toISOString(),
    };
    FirebaseDataStore.replaceCache(
      STORAGE_KEYS.USERS,
      users.some((item) => item.id === account.id)
        ? users.map((item) => item.id === account.id ? account : item)
        : [...users, account]
    );
    return { created: result.created };
  },
  deleteTeacher: async (id: string): Promise<void> => {
    const teacher = DataService.getTeachers().find((item) => item.id === id || item.teacherId === id);
    if (!teacher) throw new Error(`Teacher "${id}" was not found in Firebase.`);
    await FirebaseFunctionsService.deleteManagedAccount('teacher', teacher.id);
    await setStorageItem(STORAGE_KEYS.TEACHERS, DataService.getTeachers().filter((item) => item.id !== teacher.id));
    const users = DataService.getUsers().filter((u) => u.teacherId !== teacher.teacherId);
    await setStorageItem(STORAGE_KEYS.USERS, users);
    await DataService.logActivity('Admin', 'Delete Teacher', id);
  },

  // Attendance
  getAttendance: (): AttendanceRecord[] => getStorageItem(STORAGE_KEYS.ATTENDANCE, []),
  markAttendance: async (record: AttendanceRecord): Promise<void> => {
    const list = DataService.getAttendance();
    const idx = list.findIndex(
      (a) => a.date === record.date && (a.studentId === record.studentId || a.id === record.id)
    );
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...record };
    } else {
      list.unshift(record);
    }
    await setStorageItem(STORAGE_KEYS.ATTENDANCE, list);
  },
  bulkMarkAttendance: async (records: AttendanceRecord[]): Promise<void> => {
    const list = DataService.getAttendance();
    records.forEach((rec) => {
      const idx = list.findIndex((a) => a.date === rec.date && a.studentId === rec.studentId);
      if (idx >= 0) {
        list[idx] = rec;
      } else {
        list.unshift(rec);
      }
    });
    await setStorageItem(STORAGE_KEYS.ATTENDANCE, list);
    await DataService.logActivity('Teacher/Admin', 'Bulk Attendance Saved', `${records.length} students marked`);
  },

  // Subjects & Materials
  getSubjects: (): Subject[] => getStorageItem(STORAGE_KEYS.SUBJECTS, []),
  saveSubject: async (subject: Subject): Promise<void> => {
    const list = DataService.getSubjects();
    const idx = list.findIndex((s) => s.id === subject.id);
    if (idx >= 0) {
      list[idx] = subject;
    } else {
      list.push(subject);
    }
    await setStorageItem(STORAGE_KEYS.SUBJECTS, list);
    await DataService.logActivity('Admin/Teacher', 'Save Subject', subject.name);
  },
  deleteSubject: async (id: string): Promise<void> => {
    const list = DataService.getSubjects().filter((s) => s.id !== id);
    await setStorageItem(STORAGE_KEYS.SUBJECTS, list);
  },

  getChapters: (): Chapter[] => getStorageItem(STORAGE_KEYS.CHAPTERS, []),
  saveChapter: async (chapter: Chapter): Promise<void> => {
    const list = DataService.getChapters();
    const idx = list.findIndex((c) => c.id === chapter.id);
    if (idx >= 0) list[idx] = chapter;
    else list.push(chapter);
    await setStorageItem(STORAGE_KEYS.CHAPTERS, list);
  },

  getMaterials: (): StudyMaterial[] => getStorageItem(STORAGE_KEYS.MATERIALS, []),
  saveMaterial: async (mat: StudyMaterial): Promise<void> => {
    const list = DataService.getMaterials();
    const idx = list.findIndex((m) => m.id === mat.id);
    if (idx >= 0) list[idx] = mat;
    else list.unshift(mat);
    await setStorageItem(STORAGE_KEYS.MATERIALS, list);
    await DataService.logActivity('Teacher', 'Upload Material', mat.title);
  },
  getUploadedDocuments: (): UploadedDocument[] =>
    getStorageItem(STORAGE_KEYS.UPLOADED_DOCUMENTS, []),
  saveUploadedDocument: async (document: UploadedDocument): Promise<void> => {
    const list = DataService.getUploadedDocuments();
    await setStorageItem(STORAGE_KEYS.UPLOADED_DOCUMENTS, [document, ...list]);
  },
  deleteMaterial: async (id: string): Promise<void> => {
    const list = DataService.getMaterials().filter((m) => m.id !== id);
    await setStorageItem(STORAGE_KEYS.MATERIALS, list);
  },

  // Questions / Question Bank
  getQuestions: (): Question[] => getStorageItem(STORAGE_KEYS.QUESTIONS, []),
  saveQuestion: async (q: Question): Promise<void> => {
    const list = DataService.getQuestions();
    const idx = list.findIndex((item) => item.id === q.id);
    if (idx >= 0) list[idx] = q;
    else list.unshift(q);
    await setStorageItem(STORAGE_KEYS.QUESTIONS, list);
  },
  bulkSaveQuestions: async (newQuestions: Question[]): Promise<void> => {
    const list = DataService.getQuestions();
    newQuestions.forEach((q) => {
      const idx = list.findIndex((item) => item.id === q.id);
      if (idx >= 0) list[idx] = q;
      else list.unshift(q);
    });
    await setStorageItem(STORAGE_KEYS.QUESTIONS, list);
  },
  deleteQuestion: async (id: string): Promise<void> => {
    const list = DataService.getQuestions().filter((q) => q.id !== id);
    await setStorageItem(STORAGE_KEYS.QUESTIONS, list);
  },

  // Tests & Submissions
  getTests: (): Test[] => getStorageItem(STORAGE_KEYS.TESTS, []),
  saveTest: async (test: Test): Promise<void> => {
    const list = DataService.getTests();
    const idx = list.findIndex((t) => t.id === test.id);
    if (idx >= 0) list[idx] = test;
    else list.unshift(test);
    await setStorageItem(STORAGE_KEYS.TESTS, list);
    await DataService.logActivity('Teacher', 'Save Test', test.title);
  },
  deleteTest: async (id: string): Promise<void> => {
    const list = DataService.getTests().filter((t) => t.id !== id);
    await setStorageItem(STORAGE_KEYS.TESTS, list);
  },

  getSubmissions: (): TestSubmission[] => getStorageItem(STORAGE_KEYS.SUBMISSIONS, []),
  saveSubmission: async (sub: TestSubmission): Promise<void> => {
    const list = DataService.getSubmissions();
    const currentUser = DataService.getUsers().find((item) => item.id === auth.currentUser?.uid);
    if (
      currentUser?.role === 'student' &&
      list.some((item) => item.testId === sub.testId && item.studentId === sub.studentId)
    ) {
      throw new Error('A submission for this test has already been saved. Contact your teacher if you need help.');
    }
    const idx = list.findIndex((s) => s.id === sub.id || (s.testId === sub.testId && s.studentId === sub.studentId));
    if (idx >= 0) list[idx] = sub;
    else list.unshift(sub);
    await setStorageItem(STORAGE_KEYS.SUBMISSIONS, list);
  },

  // Assignments
  getAssignments: (): Assignment[] => getStorageItem(STORAGE_KEYS.ASSIGNMENTS, []),
  saveAssignment: async (asg: Assignment): Promise<void> => {
    const list = DataService.getAssignments();
    const idx = list.findIndex((a) => a.id === asg.id);
    if (idx >= 0) list[idx] = asg;
    else list.unshift(asg);
    await setStorageItem(STORAGE_KEYS.ASSIGNMENTS, list);
    await DataService.logActivity('Teacher', 'Create Assignment', asg.title);
  },
  deleteAssignment: async (id: string): Promise<void> => {
    const list = DataService.getAssignments().filter((a) => a.id !== id);
    await setStorageItem(STORAGE_KEYS.ASSIGNMENTS, list);
  },

  getAssignmentSubmissions: (): AssignmentSubmission[] =>
    getStorageItem(STORAGE_KEYS.ASSIGNMENT_SUBMISSIONS, []),
  saveAssignmentSubmission: async (sub: AssignmentSubmission): Promise<void> => {
    const list = DataService.getAssignmentSubmissions();
    const idx = list.findIndex(
      (s) => s.id === sub.id || (s.assignmentId === sub.assignmentId && s.studentId === sub.studentId)
    );
    if (idx >= 0) list[idx] = sub;
    else list.unshift(sub);
    await setStorageItem(STORAGE_KEYS.ASSIGNMENT_SUBMISSIONS, list);
  },

  // Notifications
  getNotifications: (): NotificationItem[] => getStorageItem(STORAGE_KEYS.NOTIFICATIONS, []),
  addNotification: async (notif: NotificationItem): Promise<void> => {
    const list = DataService.getNotifications();
    list.unshift(notif);
    await setStorageItem(STORAGE_KEYS.NOTIFICATIONS, list);
  },
  markNotificationRead: async (id: string): Promise<void> => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in before updating notification status.');
    await updateDoc(doc(db, 'notifications', id), new FieldPath('isReadBy', uid), true);
    const list = DataService.getNotifications().map((item) =>
      item.id === id
        ? { ...item, isRead: true, isReadBy: { ...item.isReadBy, [uid]: true } }
        : item
    );
    FirebaseDataStore.replaceCache(STORAGE_KEYS.NOTIFICATIONS, list);
  },

  // Audit Logs
  getAuditLogs: (): AuditLog[] => getStorageItem(STORAGE_KEYS.AUDIT_LOGS, []),
  logActivity: async (
    actor: string,
    action: string,
    target: string,
    details?: string
  ): Promise<void> => {
    const logs = DataService.getAuditLogs();
    const reference = doc(collection(db, 'audit_logs'));
    const entry: AuditLog = {
      id: reference.id,
      actor,
      action,
      target,
      ...(details !== undefined ? { details } : {}),
      timestamp: new Date().toLocaleString(),
    };
    logs.unshift(entry);
    if (logs.length > 100) logs.pop();
    await setDoc(reference, entry);
    FirebaseDataStore.replaceCache(STORAGE_KEYS.AUDIT_LOGS, logs);
  },

  // Settings
  getSettings: (): CentreSettings => ({
    ...DEFAULT_SETTINGS,
    ...(getStorageItem<Partial<CentreSettings> | undefined>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS) || {}),
  }),
  updateOwnProfile: async (user: User, updates: OwnProfileUpdate): Promise<void> => {
    const uid = auth.currentUser?.uid;
    if (!uid || uid !== user.id) throw new Error('You can only update your signed-in profile.');
    const name = updates.name.trim();
    const phone = updates.phone.trim();
    if (!name) throw new Error('Enter your name before saving your profile.');
    if (user.role === 'student' && !updates.student) {
      throw new Error('Student profile details are required for this update.');
    }

    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      name,
      phone,
      photoUrl: updates.photoUrl,
    });

    let updatedStudent: StudentProfile | undefined;
    let updatedTeacher: TeacherProfile | undefined;
    if (user.role === 'student') {
      const student = DataService.getStudents().find(
        (record) => record.id === user.profileId || record.studentId === user.studentId
      );
      if (!student) throw new Error('Your Firebase student profile is not linked to this account.');
      updatedStudent = {
        ...student,
        ...updates.student,
        name,
        photo: updates.photoUrl,
        studentContact: phone,
      };
      batch.update(doc(db, 'students', student.id), {
        name: updatedStudent.name,
        photo: updatedStudent.photo,
        studentContact: updatedStudent.studentContact,
        dob: updatedStudent.dob,
        gender: updatedStudent.gender,
        parentName: updatedStudent.parentName,
        parentContact: updatedStudent.parentContact,
        residentialAddress: updatedStudent.residentialAddress,
        schoolName: updatedStudent.schoolName,
        additionalInfo: updatedStudent.additionalInfo ?? '',
      });
    } else if (user.role === 'teacher') {
      const teacher = DataService.getTeachers().find(
        (record) => record.id === user.profileId || record.teacherId === user.teacherId
      );
      if (!teacher) throw new Error('Your Firebase teacher profile is not linked to this account.');
      updatedTeacher = { ...teacher, name, phone, photo: updates.photoUrl };
      batch.update(doc(db, 'teachers', teacher.id), {
        name: updatedTeacher.name,
        phone: updatedTeacher.phone,
        photo: updatedTeacher.photo,
      });
    }

    await batch.commit();

    const users = DataService.getUsers();
    const updatedUser: User = { ...user, name, phone, photoUrl: updates.photoUrl };
    FirebaseDataStore.replaceCache(
      STORAGE_KEYS.USERS,
      users.some((record) => record.id === uid)
        ? users.map((record) => record.id === uid ? updatedUser : record)
        : [...users, updatedUser]
    );
    if (updatedStudent) {
      const studentToCache = updatedStudent;
      FirebaseDataStore.replaceCache(
        STORAGE_KEYS.STUDENTS,
        DataService.getStudents().map((record) => record.id === studentToCache.id ? studentToCache : record)
      );
    }
    if (updatedTeacher) {
      const teacherToCache = updatedTeacher;
      FirebaseDataStore.replaceCache(
        STORAGE_KEYS.TEACHERS,
        DataService.getTeachers().map((record) => record.id === teacherToCache.id ? teacherToCache : record)
      );
    }
  },
  saveSettings: async (settings: CentreSettings): Promise<void> => {
    await setStorageItem(STORAGE_KEYS.SETTINGS, settings);
    CloudinaryService.saveConfig({
      cloudName: settings.cloudinaryCloudName || '',
      uploadPreset: settings.cloudinaryUploadPreset || '',
    });
  },

  // Registration & Admission Requests (Self-Service with Admin Approval)
  getRegistrationRequests: (): RegistrationRequest[] =>
    getStorageItem(STORAGE_KEYS.REGISTRATION_REQUESTS, []),

  rejectRegistrationRequest: async (id: string, notes?: string): Promise<void> => {
    await FirebaseFunctionsService.reviewRegistrationRequest(id, 'reject', notes);
    const list = DataService.getRegistrationRequests().map((r) =>
      r.id === id
        ? { ...r, status: 'rejected' as const, adminNotes: notes || 'Application rejected by administration.' }
        : r
    );
    FirebaseDataStore.replaceCache(STORAGE_KEYS.REGISTRATION_REQUESTS, list);
    await DataService.logActivity('Admin', 'Registration Rejected', `Request ${id}`);
  },

  approveRegistrationRequest: async (
    id: string
  ): Promise<{ success: boolean; message: string; recordId?: string }> => {
    const result = await FirebaseFunctionsService.reviewRegistrationRequest(id, 'approve');
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Administrator authentication was lost. Sign in again.');
    await DataService.initializeFromFirebase('admin', uid);
    await DataService.logActivity('Admin', 'Registration Approved', `Request ${id}`);
    return {
      success: true,
      message: `Approved! Assigned ID: ${result.id || result.profileId}`,
      recordId: result.id || result.profileId,
    };
  },

  // QR Code Instant Attendance Marking
  markAttendanceViaQR: async (
    studentId: string,
    status: AttendanceStatus = 'present',
    markedBy: string = 'Staff (QR Scanner)',
    remarks: string = 'Verified & Scanned via Student QR Badge'
  ): Promise<{ success: boolean; message: string; record?: AttendanceRecord; student?: StudentProfile }> => {
    const student = DataService.getStudentById(studentId);
    if (!student) {
      return { success: false, message: `No student found matching ID "${studentId}".` };
    }
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const record: AttendanceRecord = {
      id: `att-${today}-${student.studentId}`,
      date: today,
      studentId: student.studentId,
      studentName: student.name,
      studyingClass: student.studyingClass,
      batch: student.tuitionBatch,
      status,
      arrivalTime: nowTime,
      departureTime: '',
      remarks,
      markedBy,
      markedAt: new Date().toLocaleString(),
    };

    await DataService.markAttendance(record);
    await DataService.logActivity(
      markedBy,
      'QR Attendance Recorded',
      `${student.name} (${student.studentId}) marked ${status.toUpperCase()} at ${nowTime}`
    );

    return {
      success: true,
      message: `Success: Attendance recorded for ${student.name} (${student.studentId}) as ${status.toUpperCase()} at ${nowTime}`,
      record,
      student,
    };
  },

  // Backup & Export Methods
  exportDatabaseJSON: (): string => {
    const backup = {
      exportTimestamp: new Date().toISOString(),
      centre: DataService.getSettings(),
      usersCount: DataService.getUsers().length,
      studentsCount: DataService.getStudents().length,
      teachersCount: DataService.getTeachers().length,
      attendanceCount: DataService.getAttendance().length,
      data: {
        settings: DataService.getSettings(),
        users: DataService.getUsers(),
        students: DataService.getStudents(),
        teachers: DataService.getTeachers(),
        attendance: DataService.getAttendance(),
        subjects: DataService.getSubjects(),
        chapters: DataService.getChapters(),
        materials: DataService.getMaterials(),
        questions: DataService.getQuestions(),
        tests: DataService.getTests(),
        submissions: DataService.getSubmissions(),
        assignments: DataService.getAssignments(),
        assignmentSubmissions: DataService.getAssignmentSubmissions(),
        auditLogs: DataService.getAuditLogs(),
        registrationRequests: DataService.getRegistrationRequests(),
      },
    };
    return JSON.stringify(backup, null, 2);
  },

  exportStudentsCSV: (classFilter?: string): string => {
    let list = DataService.getStudents();
    if (classFilter && classFilter !== 'ALL') {
      list = list.filter((s) => s.studyingClass === classFilter);
    }
    const headers = [
      'Student ID',
      'Name',
      'Class',
      'Board',
      'Group Specialization',
      'Tuition Batch',
      'School Name',
      'Parent Name',
      'Parent Phone',
      'Student Phone',
      'Email Address',
      'DOB',
      'Gender',
      'Residential Address',
      'Admission Date',
      'Status',
    ];
    const rows = list.map((s) => [
      s.studentId,
      `"${(s.name || '').replace(/"/g, '""')}"`,
      s.studyingClass,
      s.boardSyllabus || 'CBSE',
      `"${(s.groupSpecialization || '').replace(/"/g, '""')}"`,
      `"${(s.tuitionBatch || '').replace(/"/g, '""')}"`,
      `"${(s.schoolName || '').replace(/"/g, '""')}"`,
      `"${(s.parentName || '').replace(/"/g, '""')}"`,
      s.parentContact,
      s.studentContact || '',
      s.email,
      s.dob,
      s.gender,
      `"${(s.residentialAddress || '').replace(/"/g, '""')}"`,
      s.admissionDate,
      s.isActive ? 'Active' : 'Inactive',
    ]);
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  },

  exportAttendanceCSV: (filterParam?: string): string => {
    let list = DataService.getAttendance();
    if (filterParam && filterParam !== 'ALL') {
      list = list.filter(
        (a) => a.date === filterParam || a.studyingClass === filterParam
      );
    }
    const headers = [
      'Date',
      'Student ID',
      'Student Name',
      'Class',
      'Batch',
      'Status',
      'Arrival Time',
      'Departure Time',
      'Marked By',
      'Remarks',
      'Timestamp',
    ];
    const rows = list.map((a) => [
      a.date,
      a.studentId,
      `"${(a.studentName || '').replace(/"/g, '""')}"`,
      a.studyingClass,
      `"${(a.batch || '').replace(/"/g, '""')}"`,
      a.status.toUpperCase(),
      a.arrivalTime,
      a.departureTime || '',
      `"${(a.markedBy || '').replace(/"/g, '""')}"`,
      `"${(a.remarks || '').replace(/"/g, '""')}"`,
      `"${(a.markedAt || '').replace(/"/g, '""')}"`,
    ]);
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  },
};
