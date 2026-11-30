// Direct Firebase Firestore Data Service
// Simplified direct Firestore operations replacing Cloud Functions
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { RegistrationRequest, StudentProfile, User, UserRole } from '../types';
import { db } from './firebase';

type RegistrationInput = Omit<
  RegistrationRequest,
  'id' | 'status' | 'requestedAt' | 'password' | 'type' | 'qualifications' | 'subjectsTaught' | 'adminNotes'
> & {
  type: 'student';
};

/**
 * Determine the next unique Student ID in format DT001, DT002, etc.
 * Directly queries Firestore to prevent collisions and duplicates.
 */
const getNextStudentId = async (): Promise<string> => {
  const studentsSnap = await getDocs(collection(db, 'students'));
  let maxNum = 0;
  studentsSnap.forEach((docSnap) => {
    const data = docSnap.data();
    const match = typeof data.studentId === 'string' && data.studentId.match(/DT(\d+)/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  });
  return `DT${String(maxNum + 1).padStart(3, '0')}`;
};

export const FirebaseFunctionsService = {
  /**
   * Submit an admission / registration request directly into Firestore.
   * Publicly accessible from Landing Page.
   */
  submitRegistrationRequest: async (
    request: RegistrationInput,
    password: string
  ): Promise<{ id: string }> => {
    const email = request.email.toLowerCase().trim();
    const name = request.name.trim();

    // Check if an existing pending application exists for this email
    const duplicateQuery = query(
      collection(db, 'registration_requests'),
      where('email', '==', email),
      where('status', '==', 'pending')
    );
    const duplicateSnap = await getDocs(duplicateQuery);
    if (!duplicateSnap.empty) {
      throw new Error('A pending admission application already exists for this email.');
    }

    // Check if student with this email is already enrolled
    const studentQuery = query(
      collection(db, 'students'),
      where('email', '==', email)
    );
    const studentSnap = await getDocs(studentQuery);
    if (!studentSnap.empty) {
      throw new Error('A student is already enrolled with this email address.');
    }

    const requestRef = doc(collection(db, 'registration_requests'));
    const requestRecord: RegistrationRequest & { password?: string } = {
      id: requestRef.id,
      type: 'student',
      name,
      email,
      phone: request.phone || '',
      studyingClass: request.studyingClass || '',
      boardSyllabus: request.boardSyllabus || 'CBSE',
      groupSpecialization: request.groupSpecialization || '',
      schoolName: request.schoolName || '',
      parentName: request.parentName || '',
      parentContact: request.parentContact || '',
      residentialAddress: request.residentialAddress || '',
      tuitionBatch: request.tuitionBatch || '',
      enrolledSubjects: Array.isArray(request.enrolledSubjects) ? request.enrolledSubjects : [],
      photo: typeof request.photo === 'string' && request.photo.startsWith('http') ? request.photo : '',
      status: 'pending',
      requestedAt: new Date().toISOString(),
      password: password || 'devi',
    };

    await setDoc(requestRef, requestRecord);
    return { id: requestRef.id };
  },

  /**
   * Provision or update student profile and corresponding user login account directly in Firestore.
   */
  provisionUserAccount: async (
    profile: StudentProfile
  ): Promise<{ uid: string; email: string; created: boolean }> => {
    const email = profile.email.toLowerCase().trim();
    const name = profile.name.trim();
    const profileId = profile.id || `std-${Date.now()}`;
    const studentId = profile.studentId || (await getNextStudentId());
    const active = profile.isActive !== false;

    // Check if user record exists for this profile
    const userQuery = query(
      collection(db, 'users'),
      where('profileId', '==', profileId)
    );
    const userSnap = await getDocs(userQuery);
    const userDocId = userSnap.empty ? `usr-${studentId.toLowerCase()}` : userSnap.docs[0].id;

    const fullProfile: StudentProfile = {
      ...profile,
      id: profileId,
      studentId,
      email,
      name,
      isActive: active,
    };

    const userData: User = {
      id: userDocId,
      profileId,
      studentId,
      name,
      email,
      username: studentId.toLowerCase(),
      phone: profile.studentContact || profile.parentContact || '',
      role: 'student',
      isActive: active,
      createdAt: profile.admissionDate || new Date().toISOString(),
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'students', profileId), fullProfile, { merge: true });
    batch.set(doc(db, 'users', userDocId), userData, { merge: true });
    await batch.commit();

    return { uid: userDocId, email, created: userSnap.empty };
  },

  /**
   * Delete student profile and corresponding user account from Firestore.
   */
  deleteManagedAccount: async (
    id: string
  ): Promise<void> => {
    // Delete student profile document
    await deleteDoc(doc(db, 'students', id));

    // Delete linked user account document(s)
    const usersSnapshot = await getDocs(
      query(collection(db, 'users'), where('profileId', '==', id))
    );
    for (const userDoc of usersSnapshot.docs) {
      const data = userDoc.data();
      if (data.role !== 'admin' && !data.isPermanent) {
        await deleteDoc(doc(db, 'users', userDoc.id));
      }
    }
  },

  /**
   * Review and approve/reject an admission request directly in Firestore.
   */
  reviewRegistrationRequest: async (
    id: string,
    action: 'approve' | 'reject',
    notes?: string
  ): Promise<{ status: string; email?: string; role?: UserRole; profileId?: string; id?: string; sendPasswordReset?: boolean }> => {
    const requestRef = doc(db, 'registration_requests', id);
    const requestSnap = await getDoc(requestRef);
    if (!requestSnap.exists()) {
      throw new Error('Registration request not found.');
    }
    const registration = requestSnap.data() as RegistrationRequest & { password?: string };

    if (action === 'reject') {
      await updateDoc(requestRef, {
        status: 'rejected',
        adminNotes: typeof notes === 'string' && notes.trim().length > 0
          ? notes.trim()
          : 'Application rejected by administration.',
        reviewedAt: new Date().toISOString(),
      });
      return { status: 'rejected' };
    }

    if (action !== 'approve') {
      throw new Error(`Invalid registration review action: ${action}`);
    }

    const studentId = await getNextStudentId();
    const profileId = `std-${id}`;
    const email = (registration.email || '').toLowerCase().trim();
    const name = registration.name || '';

    const currentYear = new Date().getFullYear();
    const academicYear = `${currentYear}-${currentYear + 1}`;

    const profile: StudentProfile = {
      id: profileId,
      studentId,
      name,
      photo: registration.photo || '',
      dob: '',
      gender: 'Other',
      parentName: registration.parentName || '',
      parentContact: registration.parentContact || registration.phone || '',
      studentContact: registration.phone || '',
      email,
      residentialAddress: registration.residentialAddress || '',
      schoolName: registration.schoolName || '',
      studyingClass: registration.studyingClass || '',
      boardSyllabus: registration.boardSyllabus || 'CBSE',
      groupSpecialization: registration.groupSpecialization || '',
      academicYear,
      tuitionBatch: registration.tuitionBatch || '',
      enrolledSubjects: Array.isArray(registration.enrolledSubjects) ? registration.enrolledSubjects : [],
      admissionDate: new Date().toISOString().split('T')[0],
      upcomingExamDates: [],
      additionalInfo: '',
      isActive: true,
    };

    const userDocId = `usr-${studentId.toLowerCase()}`;
    const userAccount: User = {
      id: userDocId,
      profileId,
      studentId,
      name,
      email,
      username: studentId.toLowerCase(),
      phone: registration.phone || '',
      role: 'student',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'students', profileId), profile);
    batch.set(doc(db, 'users', userDocId), userAccount);
    batch.update(requestRef, {
      status: 'approved',
      profileId,
      studentId,
      reviewedAt: new Date().toISOString(),
    });
    await batch.commit();

    return {
      status: 'approved',
      email,
      role: 'student',
      profileId,
      id: studentId,
      sendPasswordReset: false,
    };
  },
};

export type { RegistrationInput };
