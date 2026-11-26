import { httpsCallable } from 'firebase/functions';
import type { RegistrationRequest, StudentProfile, TeacherProfile, UserRole } from '../types';
import { functions } from './firebase';

type RegistrationInput = Omit<RegistrationRequest, 'id' | 'status' | 'requestedAt' | 'password'>;

export const FirebaseFunctionsService = {
  submitRegistrationRequest: async (
    request: RegistrationInput,
    password: string
  ): Promise<{ id: string }> => {
    const callable = httpsCallable<RegistrationInput & { password: string }, { id: string }>(
      functions,
      'submitRegistrationRequest'
    );
    const result = await callable({ ...request, password });
    return result.data;
  },

  provisionUserAccount: async (
    role: 'student' | 'teacher',
    profile: StudentProfile | TeacherProfile
  ): Promise<{ uid: string; email: string; created: boolean }> => {
    const callable = httpsCallable<
      { role: 'student' | 'teacher'; profile: StudentProfile | TeacherProfile },
      { uid: string; email: string; created: boolean }
    >(functions, 'provisionUserAccount');
    const result = await callable({ role, profile });
    return result.data;
  },

  deleteManagedAccount: async (
    role: 'student' | 'teacher',
    id: string
  ): Promise<void> => {
    const callable = httpsCallable<{ role: 'student' | 'teacher'; id: string }, { deleted: boolean }>(
      functions,
      'deleteManagedAccount'
    );
    await callable({ role, id });
  },

  reviewRegistrationRequest: async (
    id: string,
    action: 'approve' | 'reject',
    notes?: string
  ): Promise<{ status: string; email?: string; role?: UserRole; profileId?: string; id?: string; sendPasswordReset?: boolean }> => {
    const callable = httpsCallable<
      { id: string; action: 'approve' | 'reject'; notes?: string },
      { status: string; email?: string; role?: UserRole; profileId?: string; id?: string; sendPasswordReset?: boolean }
    >(functions, 'reviewRegistrationRequest');
    const result = await callable({ id, action, notes });
    return result.data;
  },
};

export type { RegistrationInput };
