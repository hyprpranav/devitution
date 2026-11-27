import { httpsCallable } from 'firebase/functions';
import type { RegistrationRequest, StudentProfile, UserRole } from '../types';
import { functions } from './firebase';

type RegistrationInput = Omit<
  RegistrationRequest,
  'id' | 'status' | 'requestedAt' | 'password' | 'type' | 'qualifications' | 'subjectsTaught' | 'adminNotes'
> & {
  type: 'student';
};

export const FirebaseFunctionsService = {
  submitRegistrationRequest: async (
    request: RegistrationInput,
    password: string
  ): Promise<{ id: string }> => {
    const callable = httpsCallable<
      { request: RegistrationInput & { password: string } },
      { id: string }
    >(
      functions,
      'submitRegistrationRequest'
    );
    const result = await callable({ request: { ...request, password } });
    return result.data;
  },

  provisionUserAccount: async (
    profile: StudentProfile
  ): Promise<{ uid: string; email: string; created: boolean }> => {
    const callable = httpsCallable<
      { account: { role: 'student'; profile: StudentProfile } },
      { uid: string; email: string; created: boolean }
    >(functions, 'provisionUserAccount');
    const result = await callable({ account: { role: 'student', profile } });
    return result.data;
  },

  deleteManagedAccount: async (
    id: string
  ): Promise<void> => {
    const callable = httpsCallable<
      { account: { role: 'student'; id: string } },
      { deleted: boolean }
    >(
      functions,
      'deleteManagedAccount'
    );
    await callable({ account: { role: 'student', id } });
  },

  reviewRegistrationRequest: async (
    id: string,
    action: 'approve' | 'reject',
    notes?: string
  ): Promise<{ status: string; email?: string; role?: UserRole; profileId?: string; id?: string; sendPasswordReset?: boolean }> => {
    const callable = httpsCallable<
      { review: { id: string; action: 'approve' | 'reject'; notes?: string } },
      { status: string; email?: string; role?: UserRole; profileId?: string; id?: string; sendPasswordReset?: boolean }
    >(functions, 'reviewRegistrationRequest');
    const result = await callable({
      review: { id, action, ...(notes === undefined ? {} : { notes }) },
    });
    return result.data;
  },
};

export type { RegistrationInput };
