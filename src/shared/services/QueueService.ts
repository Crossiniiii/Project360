import { supabase } from '@/shared/services/supabase';
import { NotificationService } from './NotificationService';
import { AuditService } from './AuditService';

interface QueueEntry {
    id: string;
    application_id: string;
    queue_date: string;
    queue_number: number;
    queue_type: 'INITIAL' | 'FINAL';
    status: 'waiting' | 'calling' | 'interviewing' | 'completed' | 'skipped';
    created_at: string;
    updated_at: string;
}

export class QueueService {
    /**
     * Get the next available queue number for today
     */
    static async getNextQueueNumber(queueType: 'INITIAL' | 'FINAL' = 'INITIAL'): Promise<number> {
        const today = new Date().toISOString().split('T')[0];
        
        // Get the highest queue number for today and type
        const { data, error } = await supabase
            .from('queue')
            .select('queue_number')
            .eq('queue_date', today)
            .eq('queue_type', queueType)
            .order('queue_number', { ascending: false })
            .limit(1);
        
        if (error) throw error;
        
        const highestNumber = data?.[0]?.queue_number || 0;
        return highestNumber + 1;
    }

    /**
     * Orchestrates assigning a queue number, updating the application,
     * and logging the audit trail.
     */
    static async assignQueue(payload: {
        applicationId: string;
        applicantName: string;
        roomId: string;
        roomName: string;
        adminId: string;
        adminName: string;
        adminRole: string;
        queueType?: 'INITIAL' | 'FINAL';
    }): Promise<{ queueNumber: number; queueId: string }> {
        // Get proper queue number from database
        const queueNumber = await this.getNextQueueNumber(payload.queueType || 'INITIAL');
        const today = new Date().toISOString().split('T')[0];
        
        // 1. Create queue entry with correct schema
        const queueEntry = {
            application_id: payload.applicationId,
            queue_date: today,
            queue_number: queueNumber,
            queue_type: payload.queueType || 'INITIAL',
            status: 'waiting',
        };
        
        const { data, error } = await supabase
            .from('queue')
            .insert([queueEntry])
            .select()
            .single();
        
        if (error) throw error;

        // 2. Update application with queue number
        await supabase
            .from('applications')
            .update({ queue_number: queueNumber })
            .eq('id', payload.applicationId);

        // 3. Create Notification for applicant
        await NotificationService.create({
            user_id: payload.applicationId,
            type: 'queue_assigned',
            title: 'Interview Queue Assignment',
            message: `You have been assigned queue number ${queueNumber} for ${payload.queueType} interview.`,
            is_read: false
        }).catch(err => console.warn('Failed to create notification:', err));

        // 4. Audit Log
        await AuditService.logAction({
            action: 'ASSIGN_QUEUE',
            resource_type: 'QUEUE',
            user_id: payload.adminId,
            user_name: payload.adminName,
            user_role: payload.adminRole,
            success: true,
            details: {
                applicationId: payload.applicationId,
                queueNumber: queueNumber,
                roomName: payload.roomName
            }
        }).catch(err => console.warn('Failed to log action:', err));

        return { queueNumber, queueId: data?.id || '' };
    }

    static async getTodayActive(type?: 'INITIAL' | 'FINAL'): Promise<QueueEntry[]> {
        const today = new Date().toISOString().split('T')[0];
        
        let query = supabase
            .from('queue')
            .select('*')
            .eq('queue_date', today);
        
        if (type) {
            query = query.eq('queue_type', type);
        }
        
        const { data, error } = await query;
        if (error) throw error;
        return (data || []) as QueueEntry[];
    }

    static async getTodaysQueue(): Promise<QueueEntry[]> {
        const today = new Date().toISOString().split('T')[0];
        const { data, error } = await supabase
            .from('queue')
            .select('*')
            .gte('created_at', today);
        
        if (error) throw error;
        return (data || []).map(doc => ({ id: doc.id, ...doc } as QueueEntry));
    }

    static async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from('queue')
            .delete()
            .eq('id', id);
        if (error) throw error;
    }

    static async update(id: string, updates: Partial<QueueEntry>): Promise<void> {
        const { error } = await supabase
            .from('queue')
            .update({
                ...updates,
                updated_at: new Date().toISOString()
            })
            .eq('id', id);
        if (error) throw error;
    }

    static async getTodaySummary(type?: 'INITIAL' | 'FINAL'): Promise<{ count: number; latestQueueNumber: number }> {
        const today = new Date().toISOString().split('T')[0];
        let query = supabase
            .from('queue')
            .select('queue_number', { count: 'exact' })
            .eq('queue_date', today)
            .order('queue_number', { ascending: false })
            .limit(1);

        if (type) {
            query = query.eq('queue_type', type);
        }

        const { data, error, count } = await query;
        if (error) throw error;

        return {
            count: count ?? 0,
            latestQueueNumber: data?.[0]?.queue_number ?? 0,
        };
    }

    static async resetToday(queueType?: 'INITIAL' | 'FINAL'): Promise<void> {
        const today = new Date().toISOString().split('T')[0];
        let query = supabase
            .from('queue')
            .delete()
            .eq('queue_date', today);

        if (queueType) {
            query = query.eq('queue_type', queueType);
        }

        const { error } = await query;
        if (error) throw error;
    }
}
