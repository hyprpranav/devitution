import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type { UserRole } from '../types';

const COLLECTIONS: Record<string, string> = {
  'devitution_users': 'users',
  'devitution_students': 'students',
  'devitution_teachers': 'teachers',
  'devitution_subjects': 'subjects',
  'devitution_chapters': 'chapters',
  'devitution_attendance': 'attendance',
  'devitution_materials': 'study_materials',
  'devitution_uploaded_documents': 'uploaded_documents',
  'devitution_questions': 'question_bank',
  'devitution_tests': 'tests',
  'devitution_submissions': 'test_submissions',
  'devitution_assignments': 'assignments',
  'devitution_asg_submissions': 'assignment_submissions',
  'devitution_notifications': 'notifications',
  'devitution_audit_logs': 'audit_logs',
  'devitution_registration_requests': 'registration_requests',
};

const memory = new Map<string, unknown>();

const requireFirebaseUser = (): string => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in with Firebase before accessing application data.');
  return uid;
};

const stripUndefined = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(stripUndefined);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).filter(([, child]) => child !== undefined).map(
        ([key, child]) => [key, stripUndefined(child)]
      )
    );
  }
  return value;
};

const normalizeDocs = (snapshot: { docs: Array<{ id: string; data: () => DocumentData }> }) =>
  snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));

const cacheCollection = (key: string, value: unknown) => {
  memory.set(key, value);
};

const clone = <T>(value: T): T => {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value)) as T;
};

export const FirebaseDataStore = {
  get: <T>(key: string, fallback: T): T =>
    clone((memory.has(key) ? memory.get(key) : fallback) as T),

  replaceCache: (key: string, value: unknown): void => {
    memory.set(key, value);
  },

  clearCache: (): void => {
    memory.clear();
  },

  loadForUser: async (role: UserRole, userId: string, studentId?: string): Promise<void> => {
    requireFirebaseUser();
    const isAdmin = role === 'admin';
    if (role === 'student' && !studentId) {
      throw new Error('The student account is not linked to a student profile.');
    }

    const loadList = async (key: string, constraints: ReturnType<typeof where>[] = []) => {
      const target = collection(db, COLLECTIONS[key]);
      const snapshot = constraints.length > 0
        ? await getDocs(query(target, ...constraints))
        : await getDocs(target);
      const records: Array<Record<string, unknown> & { id: string }> = normalizeDocs(snapshot);
      if (key === 'devitution_notifications') {
        cacheCollection(key, records.map((record) => ({
          ...record,
          isRead: record.isReadBy && typeof record.isReadBy === 'object'
            ? (record.isReadBy as Record<string, boolean>)[userId] === true
            : record.isRead === true,
        })));
      } else {
        cacheCollection(key, records);
      }
    };

    const loads: Promise<void>[] = [
      loadList('devitution_students', studentId && !isAdmin
        ? [where('studentId', '==', studentId)]
        : []),
      loadList('devitution_subjects'),
      loadList('devitution_chapters'),
      loadList('devitution_materials'),
      loadList('devitution_tests', role === 'student' ? [where('isPublished', '==', true)] : []),
      loadList('devitution_assignments'),
      loadList('devitution_notifications'),
    ];

    if (isAdmin) {
      loads.push(
        loadList('devitution_teachers'),
        loadList('devitution_attendance'),
        loadList('devitution_questions'),
        loadList('devitution_uploaded_documents'),
        loadList('devitution_submissions'),
        loadList('devitution_asg_submissions')
      );
    } else {
      if (studentId) {
        loads.push(
          loadList('devitution_attendance', [where('studentId', '==', studentId)]),
          loadList('devitution_submissions', [where('studentId', '==', studentId)]),
          loadList('devitution_asg_submissions', [where('studentId', '==', studentId)])
        );
      }
    }

    if (isAdmin) {
      loads.push(
        loadList('devitution_users'),
        loadList('devitution_registration_requests'),
        loadList('devitution_audit_logs')
      );
    } else {
      const ownUser = await getDoc(doc(db, 'users', userId));
      cacheCollection('devitution_users', ownUser.exists()
        ? [{ ...ownUser.data(), id: ownUser.id }]
        : []);
    }

    const settings = await getDoc(doc(db, 'settings', 'centre'));
    cacheCollection('devitution_settings', settings.exists() ? settings.data() : {});
    await Promise.all(loads);
  },

  save: async (key: string, value: unknown): Promise<void> => {
    requireFirebaseUser();
    if (key === 'devitution_teachers') {
      throw new Error('Historical teacher profiles are read-only.');
    }
    if (key === 'devitution_settings') {
      await setDoc(doc(db, 'settings', 'centre'), stripUndefined(value) as DocumentData, { merge: true });
      memory.set(key, value);
      return;
    }

    const collectionName = COLLECTIONS[key];
    if (!collectionName) throw new Error(`Unknown Firebase data collection: ${key}`);
    if (!Array.isArray(value)) throw new Error(`Firebase collection "${collectionName}" requires a record list.`);

    const previous = memory.get(key);
    const oldRecords = Array.isArray(previous) ? previous : [];
    const nextRecords = value as Array<Record<string, unknown>>;
    const oldById = new Map(oldRecords.map((record: Record<string, unknown>) => [String(record.id), record]));
    const nextById = new Map<string, Record<string, unknown>>();

    for (const record of nextRecords) {
      if (typeof record.id !== 'string' || record.id.length === 0) {
        throw new Error(`Every ${collectionName} record must have a stable ID.`);
      }
      nextById.set(record.id, record);
    }

    const operations: Array<
      | { type: 'delete'; id: string }
      | { type: 'set'; id: string; data: Record<string, unknown> }
    > = [];
    oldById.forEach((_record, id) => {
      if (!nextById.has(id)) operations.push({ type: 'delete', id });
    });
    nextById.forEach((record, id) => {
      const old = oldById.get(id);
      if (old && JSON.stringify(old) === JSON.stringify(record)) return;
      operations.push({ type: 'set', id, data: record });
    });

    for (let offset = 0; offset < operations.length; offset += 400) {
      const batch = writeBatch(db);
      operations.slice(offset, offset + 400).forEach((operation) => {
        const reference = doc(db, collectionName, operation.id);
        if (operation.type === 'delete') batch.delete(reference);
        else batch.set(reference, stripUndefined(operation.data) as DocumentData);
      });
      await batch.commit();
    }
    memory.set(key, value);
  },

  delete: async (key: string, id: string): Promise<void> => {
    requireFirebaseUser();
    if (key === 'devitution_teachers') {
      throw new Error('Historical teacher profiles are read-only.');
    }
    const collectionName = COLLECTIONS[key];
    if (!collectionName) throw new Error(`Unknown Firebase data collection: ${key}`);
    await deleteDoc(doc(db, collectionName, id));
  },
};
