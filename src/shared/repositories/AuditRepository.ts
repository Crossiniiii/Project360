import { supabase } from '@/shared/services/supabase';

export class AuditRepository {
    private static collection = 'audit_logs';

    static async getAll(): Promise<any[]> {
        const { data, error } = await supabase
            .from(this.collection)
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    }

    static async log(data: {
        action: string;
        resource_type: string;
        user_id: string;
        user_name: string;
        user_role: string;
        success: boolean;
        ip_address?: string;
        details?: any;
    }): Promise<string> {
        const { data: result, error } = await supabase
            .from(this.collection)
            .insert([{
                ...data,
                created_at: new Date().toISOString(),
            }])
            .select('id')
            .single();
        if (error) throw error;
        return result?.id || '';
    }
}
