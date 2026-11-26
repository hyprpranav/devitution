import { randomBytes } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getAuth, type UserRecord } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';

initializeApp();

const auth = getAuth();
const db = getFirestore();
const ROOT_ADMIN_EMAIL = 'devitution7@gmail.com';

type Role = 'admin' | 'teacher' | 'student';
const stringField = (value: unknown, name: string, maxLength = 500): string => {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > maxLength) {
    throw new HttpsError('invalid-argument', `Invalid ${name}.`);
  }
  return value.trim();
};

const objectField = (value: unknown, name: string): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpsError('invalid-argument', `Invalid ${name}.`);
  }
  return value as Record<string, unknown>;
};

const isRole = (value: unknown): value is Role =>
  value === 'admin' || value === 'teacher' || value === 'student';

const requireAdmin = async (request: CallableRequest): Promise<string> => {
  const uid = request.auth?.uid;
  const email = request.auth?.token.email;
  if (!uid || !email || request.auth?.token.email_verified !== true) {
    throw new HttpsError('unauthenticated', 'Sign in with a verified Firebase account.');
  }
  if (email.toLowerCase() === ROOT_ADMIN_EMAIL) return uid;

  const userDoc = await db.doc(`users/${uid}`).get();
  if (!userDoc.exists || userDoc.data()?.role !== 'admin' || userDoc.data()?.isActive === false) {
    throw new HttpsError('permission-denied', 'Administrator access is required.');
  }
  return uid;
};

const requireStaff = async (request: CallableRequest): Promise<string> => {
  const uid = request.auth?.uid;
  const email = request.auth?.token.email;
  if (!uid || !email || request.auth?.token.email_verified !== true) {
    throw new HttpsError('unauthenticated', 'Sign in with a verified Firebase account.');
  }
  if (email.toLowerCase() === ROOT_ADMIN_EMAIL) return uid;
  const userDoc = await db.doc(`users/${uid}`).get();
  if (!userDoc.exists || !['admin', 'teacher'].includes(String(userDoc.data()?.role)) || userDoc.data()?.isActive === false) {
    throw new HttpsError('permission-denied', 'Staff access is required.');
  }
  return uid;
};

const randomPassword = (): string => randomBytes(32).toString('base64url');

const getOrCreateAuthUser = async (
  email: string,
  name: string,
  phone: string,
  role: 'student' | 'teacher',
  profileId: string,
  isActive: boolean
): Promise<{ user: UserRecord; created: boolean }> => {
  try {
    const user = await auth.getUserByEmail(email);
    const userDoc = await db.doc(`users/${user.uid}`).get();
    if (userDoc.exists && (
      userDoc.data()?.role !== role ||
      (typeof userDoc.data()?.profileId === 'string' && userDoc.data()?.profileId !== profileId)
    )) {
      throw new HttpsError('already-exists', 'This email is already linked to another account.');
    }
    return {
      user: await auth.updateUser(user.uid, {
        displayName: name,
        disabled: !isActive,
        ...(phone.startsWith('+') ? { phoneNumber: phone } : {}),
      }),
      created: false,
    };
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
    if (code !== 'auth/user-not-found') throw error;
  }

  const user = await auth.createUser({
    email,
    password: randomPassword(),
    displayName: name,
    disabled: !isActive,
    emailVerified: false,
  });
  return { user, created: true };
};

export const submitRegistrationRequest = onCall(
  { enforceAppCheck: true },
  async (request) => {
    const data = objectField(request.data, 'request');
    const type = data.type;
    if (type !== 'student' && type !== 'teacher') {
      throw new HttpsError('invalid-argument', 'Registration type must be student or teacher.');
    }

    const email = stringField(data.email, 'email', 254).toLowerCase();
    const password = stringField(data.password, 'password', 128);
    const name = stringField(data.name, 'name', 120);
    const phone = stringField(data.phone, 'phone', 40);
    if (password.length < 8) {
      throw new HttpsError('invalid-argument', 'Password must be at least eight characters.');
    }
    const duplicate = await db.collection('registration_requests')
      .where('email', '==', email)
      .where('status', '==', 'pending')
      .limit(1)
      .get();
    if (!duplicate.empty) {
      throw new HttpsError('already-exists', 'A pending request already exists for this email.');
    }

    const requestRef = db.collection('registration_requests').doc();
    let account: UserRecord;
    try {
      account = await auth.createUser({
        email,
        password,
        displayName: name,
        emailVerified: false,
      });
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
      if (code === 'auth/email-already-exists') {
        throw new HttpsError('already-exists', 'An account already exists for this email.');
      }
      throw error;
    }

    const requestRecord = {
      id: requestRef.id,
      type,
      name,
      email,
      phone,
      studyingClass: typeof data.studyingClass === 'string' ? data.studyingClass.slice(0, 80) : '',
      boardSyllabus: typeof data.boardSyllabus === 'string' ? data.boardSyllabus.slice(0, 80) : '',
      groupSpecialization: typeof data.groupSpecialization === 'string' ? data.groupSpecialization.slice(0, 120) : '',
      schoolName: typeof data.schoolName === 'string' ? data.schoolName.slice(0, 160) : '',
      parentName: typeof data.parentName === 'string' ? data.parentName.slice(0, 120) : '',
      parentContact: typeof data.parentContact === 'string' ? data.parentContact.slice(0, 40) : '',
      residentialAddress: typeof data.residentialAddress === 'string' ? data.residentialAddress.slice(0, 500) : '',
      tuitionBatch: typeof data.tuitionBatch === 'string' ? data.tuitionBatch.slice(0, 120) : '',
      enrolledSubjects: Array.isArray(data.enrolledSubjects)
        ? data.enrolledSubjects.filter((item): item is string => typeof item === 'string').slice(0, 30)
        : [],
      qualifications: typeof data.qualifications === 'string' ? data.qualifications.slice(0, 200) : '',
      subjectsTaught: Array.isArray(data.subjectsTaught)
        ? data.subjectsTaught.filter((item): item is string => typeof item === 'string').slice(0, 30)
        : [],
      photo: typeof data.photo === 'string' && data.photo.startsWith('https://') ? data.photo : '',
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };
    try {
      await requestRef.set(requestRecord);
    } catch (error) {
      await auth.deleteUser(account.uid);
      throw error;
    }
    return { id: requestRef.id };
  }
);

export const provisionUserAccount = onCall(
  { enforceAppCheck: true },
  async (request) => {
    await requireStaff(request);
    const data = objectField(request.data, 'account');
    const role = data.role;
    if (role !== 'student' && role !== 'teacher') {
      throw new HttpsError('invalid-argument', 'Only student and teacher accounts can be provisioned here.');
    }
    const profile = objectField(data.profile, 'profile');
    const email = stringField(profile.email, 'email', 254).toLowerCase();
    const name = stringField(profile.name, 'name', 120);
    const phone = typeof profile.phone === 'string' ? profile.phone.slice(0, 40) : '';
    const profileId = stringField(profile.id, 'profile ID', 128);
    const active = profile.isActive !== false;
    if (email === ROOT_ADMIN_EMAIL) {
      throw new HttpsError('failed-precondition', 'The permanent administrator email cannot be used for a student or teacher profile.');
    }

    const linkedUser = await db.collection('users').where('profileId', '==', profileId).limit(1).get();
    let account: { user: UserRecord; created: boolean };
    if (!linkedUser.empty) {
      const linked = linkedUser.docs[0];
      if (linked.data().role !== role) {
        throw new HttpsError('already-exists', 'The profile is linked to a different account role.');
      }
      const existing = await auth.getUser(linked.id);
      account = {
        user: await auth.updateUser(existing.uid, {
          email,
          displayName: name,
          disabled: !active,
          ...(phone.startsWith('+') ? { phoneNumber: phone } : {}),
        }),
        created: false,
      };
    } else {
      account = await getOrCreateAuthUser(email, name, phone, role, profileId, active);
    }
    const { user, created } = account;
    const userData = {
      id: user.uid,
      name,
      email,
      phone,
      role,
      isActive: active,
      createdAt: typeof profile.createdAt === 'string' ? profile.createdAt : new Date().toISOString(),
      profileId,
      ...(role === 'student' ? { studentId: stringField(profile.studentId, 'student ID', 80) } : {}),
      ...(role === 'teacher' ? { teacherId: stringField(profile.teacherId, 'teacher ID', 80) } : {}),
    };
    const batch = db.batch();
    batch.set(db.doc(`users/${user.uid}`), userData, { merge: true });
    batch.set(db.doc(`${role === 'student' ? 'students' : 'teachers'}/${profileId}`), profile, { merge: true });
    await batch.commit();

    return { uid: user.uid, email, created };
  }
);

export const deleteManagedAccount = onCall(
  { enforceAppCheck: true },
  async (request) => {
    await requireAdmin(request);
    const data = objectField(request.data, 'account');
    const role = data.role;
    if (role !== 'student' && role !== 'teacher') {
      throw new HttpsError('invalid-argument', 'Only student and teacher accounts can be deleted here.');
    }
    const id = stringField(data.id, 'profile ID', 128);
    const profileRef = db.doc(`${role === 'student' ? 'students' : 'teachers'}/${id}`);
    const profile = await profileRef.get();
    if (!profile.exists) throw new HttpsError('not-found', 'Profile not found.');

    const email = profile.data()?.email;
    if (typeof email === 'string') {
      try {
        const account = await auth.getUserByEmail(email);
        const accountDoc = await db.doc(`users/${account.uid}`).get();
        if (accountDoc.data()?.isPermanent === true || email.toLowerCase() === ROOT_ADMIN_EMAIL) {
          throw new HttpsError('failed-precondition', 'The permanent administrator cannot be deleted.');
        }
        await auth.deleteUser(account.uid);
        await db.doc(`users/${account.uid}`).delete();
      } catch (error) {
        if (error instanceof HttpsError) throw error;
        const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
        if (code !== 'auth/user-not-found') throw error;
      }
    }
    await profileRef.delete();
    return { deleted: true };
  }
);

export const reviewRegistrationRequest = onCall(
  { enforceAppCheck: true },
  async (request) => {
    await requireAdmin(request);
    const data = objectField(request.data, 'review');
    const requestId = stringField(data.id, 'request ID', 128);
    const action = data.action;
    const requestRef = db.doc(`registration_requests/${requestId}`);
    const requestSnapshot = await requestRef.get();
    if (!requestSnapshot.exists) throw new HttpsError('not-found', 'Registration request not found.');
    const registration = requestSnapshot.data()!;
    if (registration.status !== 'pending') {
      throw new HttpsError('failed-precondition', 'This registration request has already been reviewed.');
    }

    if (action === 'reject') {
      await requestRef.update({
        status: 'rejected',
        adminNotes: typeof data.notes === 'string' ? data.notes.slice(0, 500) : 'Application rejected by administration.',
      });
      if (typeof registration.email === 'string') {
        try {
          const account = await auth.getUserByEmail(registration.email);
          const userDoc = await db.doc(`users/${account.uid}`).get();
          if (!userDoc.exists) await auth.deleteUser(account.uid);
        } catch (error) {
          const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
          if (code !== 'auth/user-not-found') throw error;
        }
      }
      return { status: 'rejected' };
    }
    if (action !== 'approve' || (registration.type !== 'student' && registration.type !== 'teacher')) {
      throw new HttpsError('invalid-argument', 'Invalid registration review action.');
    }

    const email = stringField(registration.email, 'email', 254).toLowerCase();
    const name = stringField(registration.name, 'name', 120);
    let profileId: string;
    let role: 'student' | 'teacher';
    let profile: Record<string, unknown>;
    if (registration.type === 'student') {
      role = 'student';
      const counterRef = db.doc('counters/studentId');
      const next = await db.runTransaction(async (transaction) => {
        const counter = await transaction.get(counterRef);
        const current = Number(counter.data()?.value || 0);
        const value = current + 1;
        transaction.set(counterRef, { value }, { merge: true });
        return value;
      });
      const studentId = `DT${String(next).padStart(3, '0')}`;
      profileId = `std-${requestId}`;
      profile = {
        id: profileId,
        studentId,
        name,
        photo: typeof registration.photo === 'string' ? registration.photo : '',
        dob: '',
        gender: 'Other',
        parentName: typeof registration.parentName === 'string' ? registration.parentName : '',
        parentContact: typeof registration.parentContact === 'string' ? registration.parentContact : registration.phone,
        studentContact: registration.phone,
        email,
        residentialAddress: typeof registration.residentialAddress === 'string' ? registration.residentialAddress : '',
        schoolName: typeof registration.schoolName === 'string' ? registration.schoolName : '',
        studyingClass: typeof registration.studyingClass === 'string' ? registration.studyingClass : '',
        boardSyllabus: registration.boardSyllabus || 'CBSE',
        groupSpecialization: typeof registration.groupSpecialization === 'string' ? registration.groupSpecialization : '',
        academicYear: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
        tuitionBatch: typeof registration.tuitionBatch === 'string' ? registration.tuitionBatch : '',
        enrolledSubjects: Array.isArray(registration.enrolledSubjects) ? registration.enrolledSubjects : [],
        admissionDate: new Date().toISOString().slice(0, 10),
        upcomingExamDates: [],
        isActive: true,
      };
    } else {
      role = 'teacher';
      const teachers = await db.collection('teachers').get();
      const teacherId = `TCH-${String(teachers.size + 1).padStart(3, '0')}`;
      profileId = `tch-${requestId}`;
      profile = {
        id: profileId,
        teacherId,
        name,
        email,
        phone: registration.phone,
        photo: typeof registration.photo === 'string' ? registration.photo : '',
        subjectsTaught: Array.isArray(registration.subjectsTaught) ? registration.subjectsTaught : [],
        assignedBatches: typeof registration.tuitionBatch === 'string' ? [registration.tuitionBatch] : [],
        qualifications: typeof registration.qualifications === 'string' ? registration.qualifications : '',
        joinedDate: new Date().toISOString().slice(0, 10),
        isActive: true,
      };
    }

    if (email === ROOT_ADMIN_EMAIL) {
      throw new HttpsError('failed-precondition', 'The permanent administrator email cannot be used for an admission request.');
    }
    const { user, created } = await getOrCreateAuthUser(
      email,
      name,
      typeof registration.phone === 'string' ? registration.phone : '',
      role,
      profileId,
      true
    );
    const userData = {
      id: user.uid,
      name,
      email,
      phone: typeof registration.phone === 'string' ? registration.phone : '',
      role,
      isActive: true,
      createdAt: new Date().toISOString(),
      profileId,
      ...(role === 'student'
        ? { studentId: profile.studentId }
        : { teacherId: profile.teacherId }),
    };
    const batch = db.batch();
    batch.set(db.doc(`${role === 'student' ? 'students' : 'teachers'}/${profileId}`), profile);
    batch.set(db.doc(`users/${user.uid}`), userData);
    batch.update(requestRef, { status: 'approved', profileId, uid: user.uid });
    await batch.commit();

    return {
      status: 'approved',
      email,
      role,
      profileId,
      id: role === 'student' ? profile.studentId : profile.teacherId,
      sendPasswordReset: created,
    };
  }
);
