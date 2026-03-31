import { supabase } from '@/shared/services/supabase';
import type { Notification } from '@/shared/types/misc';

export class NotificationRepository {
    private static collection = 'notifications';

    static async getByUserId(userId: string): Promise<Notification[]> {
        const { data, error } = await supabase
            .from(this.collection)
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []) as Notification[];
    }

    static async markAsRead(id: string): Promise<void> {
        const { error } = await supabase
            .from(this.collection)
            .update({
                is_read: true,
                read_at: new Date().toISOString()
            })
            .eq('id', id);
        if (error) throw error;
    }

    static async markAllRead(userId: string): Promise<void> {
        const { error } = await supabase
            .from(this.collection)
            .update({
                is_read: true,
                read_at: new Date().toISOString()
            })
            .eq('user_id', userId)
            .eq('is_read', false);
        if (error) throw error;
    }

    static async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from(this.collection)
            .delete()
            .eq('id', id);
        if (error) throw error;
    }

    static async create(data: Partial<Notification>): Promise<string> {
        const { data: result, error } = await supabase
            .from(this.collection)
            .insert([{
                ...data,
                created_at: new Date().toISOString()
            }])
            .select('id')
            .single();
        if (error) throw error;
        return result?.id || '';
    }
}
