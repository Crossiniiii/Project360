import { supabase } from '@/shared/services/supabase';
import type { User, UserRole } from '@/shared/types';

export class UserService {
    static async getAll(): Promise<User[]> {
        const { data, error } = await supabase.from('users').select('*');
        if (error) throw error;
        return (data || []).map(doc => ({ id: doc.id, ...doc } as User));
    }

    static async getById(id: string): Promise<User | null> {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', id)
            .single();
        if (error && error.code !== 'PGRST116') throw error;
        return data as User | null;
    }

    static async getByEmail(email: string): Promise<User | null> {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('email', email)
            .single();
        if (error && error.code !== 'PGRST116') throw error;
        return data as User | null;
    }

    static async create(userData: Omit<User, 'id' | 'created_at'>): Promise<User> {
        const { data, error } = await supabase
            .from('users')
            .insert([{
                ...userData,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }])
            .select()
            .single();
        if (error) throw error;
        return { id: data?.id, ...userData, created_at: new Date().toISOString() } as User;
    }

    static async update(id: string, updates: Partial<User>): Promise<void> {
        const { error } = await supabase
            .from('users')
            .update(updates)
            .eq('id', id);
        if (error) throw error;
    }

    static async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from('users')
            .delete()
            .eq('id', id);
        if (error) throw error;
    }

    static async getByRole(role: UserRole): Promise<User[]> {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('role', role);
        if (error) throw error;
        return (data || []).map(doc => ({ id: doc.id, ...doc } as User));
    }

    static async updateFailedLoginAttempts(email: string, attempts: number): Promise<void> {
        await supabase
            .from('users')
            .update({ 
                failed_login_attempts: attempts, 
                last_login_attempt: new Date().toISOString() 
            })
            .eq('email', email);
    }

    static async lockAccount(email: string, lockedMinutes: number): Promise<void> {
        const lockedUntil = new Date(Date.now() + lockedMinutes * 60 * 1000);
        await supabase
            .from('users')
            .update({ 
                account_locked: true, 
                locked_until: lockedUntil.toISOString() 
            })
            .eq('email', email);
    }

    static async unlockAccount(email: string): Promise<void> {
        await supabase
            .from('users')
            .update({ 
                account_locked: false, 
                locked_until: null, 
                failed_login_attempts: 0 
            })
            .eq('email', email);
    }
}
