export type UserRole = 'applicant' | 'recruiter' | 'admin';

export interface User {
    id: string;
    full_name: string;
    email: string;
    password?: string;
    phone?: string;
    role: UserRole;
    department?: string;
    is_active: boolean;
    created_at: string;
    last_login?: string;
    failed_login_attempts: number;
    account_locked_until?: string;
    email_verified: boolean;
}

export interface AuthTokens {
    access_token: string;
    refresh_token: string;
    expires_in: number;
}

export interface AuthState {
    user: User | null;
    tokens: AuthTokens | null;
    isAuthenticated: boolean;
    loading: boolean;
}
