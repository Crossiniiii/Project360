import { NotificationType, Notification } from '@/shared/types/misc';
import { supabase } from '@/shared/services/supabase';

export class NotificationService {
    static async getByUserId(userId: string): Promise<Notification[]> {
        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', userId);
        
        if (error) throw error;
        return (data || []).map(doc => ({ id: doc.id, ...doc } as Notification));
    }

    static async markAsRead(id: string): Promise<void> {
        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true, read_at: new Date().toISOString() })
            .eq('id', id);
        
        if (error) throw error;
    }

    static async create(notification: Omit<Notification, 'id' | 'created_at' | 'read_at'>): Promise<Notification> {
        const created_at = new Date().toISOString();
        const { data, error } = await supabase
            .from('notifications')
            .insert([{ 
                ...notification,
                created_at,
                read_at: null
            }])
            .select()
            .single();
        
        if (error) throw error;
        return { ...(data as Notification) };
    }

    static async markAllRead(userId: string): Promise<void> {
        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true, read_at: new Date().toISOString() })
            .eq('user_id', userId);
        
        if (error) throw error;
    }

    static async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from('notifications')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
    }

    static async notify(userId: string, title: string, message: string, type: NotificationType): Promise<Notification> {
        return this.create({ user_id: userId, title, message, type, is_read: false });
    }
}
