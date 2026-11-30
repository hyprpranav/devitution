import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updatePassword as updateFirebasePassword,
  verifyBeforeUpdateEmail,
  type User as FirebaseAuthUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User, UserRole } from '../types';
import { DataService, PERMANENT_ROOT_ADMIN, type OwnProfileUpdate } from '../services/dataService';
import { auth, db } from '../services/firebase';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  isAuthenticated: boolean;
  isReady: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  updatePassword: (newPassword: string, currentPassword?: string) => Promise<boolean>;
  updateOwnProfile: (updates: OwnProfileUpdate) => Promise<void>;
  requestEmailChange: (email: string) => Promise<void>;
  mustChangePassword: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const getFirebaseAuthErrorMessage = (error: unknown): string => {
  const code =
    error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
      ? error.code
      : '';

  if (code === 'auth/operation-not-allowed') {
    return 'Firebase Email/Password sign-in is disabled. Enable it in Firebase Authentication settings.';
  }
  if (code === 'auth/user-not-found') {
    return 'No Firebase account exists for this email address.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return 'Firebase rejected these sign-in details. Check the email and password.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Firebase could not be reached. Check your internet connection and try again.';
  }
  if (code === 'permission-denied' || code === 'firestore/permission-denied') {
    return 'Firebase denied access. Check the deployed Firestore rules and account permissions.';
  }

  return error instanceof Error ? error.message : 'Firebase authentication failed.';
};

const createUserProfile = (uid: string, data: Record<string, unknown>): User => {
  if (data.role === 'teacher') {
    throw new Error('Teacher accounts are no longer supported. Contact the administrator.');
  }
  if (data.role !== 'admin' && data.role !== 'student') {
    throw new Error('The Firebase account is missing a valid user role.');
  }
  return {
    id: uid,
    name: typeof data.name === 'string' ? data.name : '',
    email: typeof data.email === 'string' ? data.email : '',
    username: typeof data.username === 'string' ? data.username : undefined,
    role: data.role,
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : undefined,
    phone: typeof data.phone === 'string' ? data.phone : undefined,
    isActive: data.isActive !== false,
    isPermanent: data.isPermanent === true,
    mustChangePassword: data.mustChangePassword === true,
    profileId: typeof data.profileId === 'string' ? data.profileId : undefined,
    studentId: typeof data.studentId === 'string' ? data.studentId : undefined,
    teacherId: typeof data.teacherId === 'string' ? data.teacherId : undefined,
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
  };
};

const syncVerifiedEmail = async (
  firebaseUser: FirebaseAuthUser,
  data: Record<string, unknown>
): Promise<Record<string, unknown>> => {
  const email = firebaseUser.email?.trim().toLowerCase();
  const storedEmail = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (!firebaseUser.emailVerified || !email || storedEmail === email) return data;

  await firebaseUser.getIdToken(true);
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', firebaseUser.uid), { email });
  const profileId = typeof data.profileId === 'string' ? data.profileId : '';
  if (profileId && data.role === 'student') {
    batch.update(doc(db, 'students', profileId), { email });
  }
  await batch.commit();
  return { ...data, email };
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => onAuthStateChanged(auth, async (firebaseUser) => {
    if (!firebaseUser) {
      DataService.clearMemory();
      setUser(null);
      setIsReady(true);
      return;
    }

    try {
      const email = firebaseUser.email?.trim().toLowerCase() || '';

      const userRef = doc(db, 'users', firebaseUser.uid);
      let profileSnapshot = await getDoc(userRef);
      if (email === PERMANENT_ROOT_ADMIN.email.toLowerCase() && !profileSnapshot.exists()) {
        await setDoc(userRef, {
          ...PERMANENT_ROOT_ADMIN,
          id: firebaseUser.uid,
          email,
          role: 'admin',
          isActive: true,
          isPermanent: true,
          createdAt: new Date().toISOString(),
        });
        profileSnapshot = await getDoc(userRef);
      } else if (!profileSnapshot.exists()) {
        // Check if user was registered under their profile or studentId
        const existingUserQuery = query(collection(db, 'users'), where('email', '==', email));
        const existingUserSnap = await getDocs(existingUserQuery);
        if (!existingUserSnap.empty) {
          const existingData = existingUserSnap.docs[0].data();
          await setDoc(userRef, {
            ...existingData,
            id: firebaseUser.uid,
          }, { merge: true });
          profileSnapshot = await getDoc(userRef);
        }
      }

      if (!profileSnapshot.exists()) {
        await signOut(auth);
        setUser(null);
        setIsReady(true);
        return;
      }

      let profileData = profileSnapshot.data();
      if (profileData.role === 'teacher') {
        await signOut(auth);
        setUser(null);
        setIsReady(true);
        return;
      }
      let profile = createUserProfile(firebaseUser.uid, profileData);
      if (profile.isActive === false) {
        await signOut(auth);
        setUser(null);
        setIsReady(true);
        return;
      }

      profileData = await syncVerifiedEmail(firebaseUser, profileData);
      profile = createUserProfile(firebaseUser.uid, profileData);
      await DataService.initializeFromFirebase(profile.role, firebaseUser.uid, profile.studentId);
      setUser(profile);
      setIsReady(true);
    } catch (error) {
      console.error('Unable to restore the Firebase session.', error);
      DataService.clearMemory();
      setUser(null);
      await signOut(auth);
      setIsReady(true);
    }
  }), []);

  const login = async (identifier: string, password = ''): Promise<{ success: boolean; message?: string }> => {
    const rawIdentifier = identifier.trim();
    if (!rawIdentifier) return { success: false, message: 'Please enter your student ID, email address, or username.' };
    if (!password) return { success: false, message: 'Please enter your password.' };

    const normalized = rawIdentifier.toLowerCase();
    let email = '';

    if (normalized.includes('@')) {
      email = normalized;
    } else if (
      normalized === PERMANENT_ROOT_ADMIN.username?.toLowerCase() ||
      normalized === 'admin'
    ) {
      email = PERMANENT_ROOT_ADMIN.email.toLowerCase();
    } else {
      // Look up student by student ID, username, or phone in Firestore
      try {
        const usersRef = collection(db, 'users');
        const qStudentId = query(usersRef, where('studentId', '==', rawIdentifier.toUpperCase()));
        const snapStudentId = await getDocs(qStudentId);
        if (!snapStudentId.empty) {
          email = snapStudentId.docs[0].data().email || '';
        } else {
          const qUsername = query(usersRef, where('username', '==', normalized));
          const snapUsername = await getDocs(qUsername);
          if (!snapUsername.empty) {
            email = snapUsername.docs[0].data().email || '';
          } else {
            const qPhone = query(usersRef, where('phone', '==', rawIdentifier));
            const snapPhone = await getDocs(qPhone);
            if (!snapPhone.empty) {
              email = snapPhone.docs[0].data().email || '';
            } else {
              // Also check students collection directly
              const studentsRef = collection(db, 'students');
              const sSnap = await getDocs(query(studentsRef, where('studentId', '==', rawIdentifier.toUpperCase())));
              if (!sSnap.empty) {
                email = sSnap.docs[0].data().email || '';
              }
            }
          }
        }
      } catch (err) {
        console.error('Failed looking up student by identifier in Firestore:', err);
      }
    }

    if (!email) {
      return {
        success: false,
        message: `No student or administrator account found matching "${rawIdentifier}". Please check your Student ID or Email.`,
      };
    }

    try {
      let credentialUser: FirebaseAuthUser;
      try {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        credentialUser = credential.user;
      } catch (authError: any) {
        const code = authError?.code;
        // If user account is not created in Firebase Auth yet, auto-provision if credentials match
        if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
          if (email === PERMANENT_ROOT_ADMIN.email.toLowerCase() && password === 'devigopi@7') {
            const newCred = await createUserWithEmailAndPassword(auth, email, password);
            credentialUser = newCred.user;
          } else {
            // Check if student exists in Firestore
            const studentCheck = await getDocs(query(collection(db, 'users'), where('email', '==', email)));
            if (!studentCheck.empty) {
              const newCred = await createUserWithEmailAndPassword(auth, email, password);
              credentialUser = newCred.user;
            } else {
              return { success: false, message: getFirebaseAuthErrorMessage(authError) };
            }
          }
        } else {
          return { success: false, message: getFirebaseAuthErrorMessage(authError) };
        }
      }

      const userRef = doc(db, 'users', credentialUser.uid);
      let profileSnapshot = await getDoc(userRef);
      if (email === PERMANENT_ROOT_ADMIN.email.toLowerCase() && !profileSnapshot.exists()) {
        await setDoc(userRef, {
          ...PERMANENT_ROOT_ADMIN,
          id: credentialUser.uid,
          email,
          role: 'admin',
          isActive: true,
          isPermanent: true,
          createdAt: new Date().toISOString(),
        });
        profileSnapshot = await getDoc(userRef);
      } else if (!profileSnapshot.exists()) {
        // Link existing Firestore user record to this new Firebase Auth UID
        const existingUserQuery = query(collection(db, 'users'), where('email', '==', email));
        const existingUserSnap = await getDocs(existingUserQuery);
        if (!existingUserSnap.empty) {
          const existingData = existingUserSnap.docs[0].data();
          await setDoc(userRef, {
            ...existingData,
            id: credentialUser.uid,
          }, { merge: true });
          profileSnapshot = await getDoc(userRef);
        }
      }

      if (!profileSnapshot.exists()) {
        await signOut(auth);
        return {
          success: false,
          message: 'This account has not been approved or linked to an application profile yet.',
        };
      }

      let profileData = profileSnapshot.data();
      if (profileData.role === 'teacher') {
        await signOut(auth);
        return {
          success: false,
          message: 'Teacher accounts are no longer supported. Contact the administrator.',
        };
      }
      let profile = createUserProfile(credentialUser.uid, profileData);
      if (!profile.isActive) {
        await signOut(auth);
        return { success: false, message: 'This account has been deactivated. Contact the tuition administration.' };
      }

      profileData = await syncVerifiedEmail(credentialUser, profileData);
      profile = createUserProfile(credentialUser.uid, profileData);
      await DataService.initializeFromFirebase(profile.role, credentialUser.uid, profile.studentId);
      setUser(profile);
      await DataService.logActivity(profile.role, 'User Sign In', `${profile.name} (${profile.email})`);
      return { success: true };
    } catch (error) {
      return { success: false, message: getFirebaseAuthErrorMessage(error) };
    }
  };

  const logout = async (): Promise<void> => {
    if (user) {
      await DataService.logActivity(user.role, 'User Sign Out', user.email);
    }
    await signOut(auth);
    DataService.clearMemory();
    setUser(null);
  };

  const updatePassword = async (newPassword: string, currentPassword?: string): Promise<boolean> => {
    const firebaseUser = auth.currentUser;
    if (!user || !firebaseUser) {
      throw new Error('Sign in with Firebase before changing this account password.');
    }
    if (currentPassword) {
      if (!firebaseUser.email) throw new Error('This Firebase account does not have an email address for reauthentication.');
      const credential = EmailAuthProvider.credential(firebaseUser.email, currentPassword);
      await reauthenticateWithCredential(firebaseUser, credential);
    }
    await updateFirebasePassword(firebaseUser, newPassword);
    await updateDoc(doc(db, 'users', firebaseUser.uid), { mustChangePassword: false });
    setUser({ ...user, mustChangePassword: false });
    return true;
  };

  const updateOwnProfile = async (updates: OwnProfileUpdate): Promise<void> => {
    if (!user) throw new Error('Sign in with Firebase before updating your profile.');
    await DataService.updateOwnProfile(user, updates);
    setUser({
      ...user,
      name: updates.name.trim(),
      phone: updates.phone.trim(),
      photoUrl: updates.photoUrl,
    });
  };

  const requestEmailChange = async (email: string): Promise<void> => {
    const firebaseUser = auth.currentUser;
    const nextEmail = email.trim().toLowerCase();
    if (!user || !firebaseUser) {
      throw new Error('Sign in with Firebase before changing your email address.');
    }
    if (!nextEmail || !nextEmail.includes('@')) {
      throw new Error('Enter a valid email address.');
    }
    if (nextEmail === firebaseUser.email?.toLowerCase()) return;
    await verifyBeforeUpdateEmail(firebaseUser, nextEmail);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'admin',
        isAuthenticated: !!user,
        isReady,
        login,
        logout,
        updatePassword,
        updateOwnProfile,
        requestEmailChange,
        mustChangePassword: !!user?.mustChangePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
