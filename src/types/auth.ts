export type AuthMode = 'login' | 'register' | 'forgot-password';

export type UserRoleType = 'passenger' | 'driver' | 'both';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullname: string;
  institution: string;
  userType: UserRoleType;
  email: string;
  password: string;
}

export interface AuthFeedback {
  tone: 'error' | 'info' | 'success';
  title: string;
  message: string;
}

export interface AuthSubmissionResult {
  ok: boolean;
  feedback?: AuthFeedback;
}
