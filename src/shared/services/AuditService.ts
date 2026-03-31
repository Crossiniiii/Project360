import { supabase } from '@/shared/services/supabase';
import { AuditLog } from '@/shared/types/misc';

export class AuditService {
    static async getAll(): Promise<AuditLog[]> {
        const { data, error } = await supabase
            .from('audit_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100);
        
        if (error) throw error;
        return (data || []).map(doc => ({ id: doc.id, ...doc } as AuditLog));
    }

    static async logAction(data: Omit<AuditLog, 'id' | 'created_at'>) {
        const { data: result, error } = await supabase
            .from('audit_logs')
            .insert([{
                action: data.action,
                resource_type: data.resource_type || 'SYSTEM',
                user_id: data.user_id || 'system',
                success: data.success,
                details: {
                    resource_id: data.resource_id,
                    user_name: data.user_name,
                    user_role: data.user_role,
                    ip_address: data.ip_address,
                    old_values: data.details?.old_values,
                    new_values: data.details?.new_values,
                    user_agent: data.details?.user_agent
                },
                created_at: new Date().toISOString()
            }])
            .select()
            .single();
        
        if (error) throw error;
        return { id: result?.id, ...data, created_at: new Date().toISOString() };
    }
}
