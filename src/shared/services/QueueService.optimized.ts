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

interface QueueWithApplicant extends QueueEntry {
    applications: {
        applicant_name: string;
        applicant_email: string;
        position_title?: string;
    };
}

export class OptimizedQueueService {
    /**
     * Atomic queue number generation using PostgreSQL function
     */
    static async getNextQueueNumber(queueType: 'INITIAL' | 'FINAL' = 'INITIAL'): Promise<number> {
        const { data, error } = await supabase
            .rpc('get_next_queue_number', { p_queue_type: queueType });
        
        if (error) throw error;
        return data || 1;
    }

    /**
     * Optimized queue assignment with single transaction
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
        const queueType = payload.queueType || 'INITIAL';
        const today = new Date().toISOString().split('T')[0];
        
        try {
            // Use a single RPC call for atomic operations
            const { data, error } = await supabase.rpc('assign_queue_atomic', {
                p_application_id: payload.applicationId,
                p_applicant_name: payload.applicantName,
                p_queue_type: queueType,
                p_queue_date: today,
                p_room_id: payload.roomId,
                p_room_name: payload.roomName,
                p_admin_id: payload.adminId,
                p_admin_name: payload.adminName,
                p_admin_role: payload.adminRole
            });

            if (error) throw error;
            
            if (!data || !data.success) {
                throw new Error(data?.error || 'Failed to assign queue');
            }

            return { 
                queueNumber: data.queue_number, 
                queueId: data.queue_id 
            };
        } catch (error) {
            console.error('[QueueService] assignQueue failed:', error);
            throw error;
        }
    }

    /**
     * Get today's queue with applicant information in single query
     */
    static async getTodayActive(type?: 'INITIAL' | 'FINAL'): Promise<QueueWithApplicant[]> {
        const today = new Date().toISOString().split('T')[0];
        
        let query = supabase
            .from('queue')
            .select(`
                id,
                application_id,
                queue_date,
                queue_number,
                queue_type,
                status,
                created_at,
                updated_at,
                applications!inner(
                    applicant_name,
                    applicant_email,
                    position_title
                )
            `)
            .eq('queue_date', today)
            .in('status', ['waiting', 'calling'])
            .order('queue_number');
        
        if (type) {
            query = query.eq('queue_type', type);
        }
        
        const { data, error } = await query;
        if (error) throw error;
        return (data || []) as QueueWithApplicant[];
    }

    /**
     * Call next applicant with optimistic updates
     */
    static async callNext(queueId: string, roomName?: string): Promise<void> {
        try {
            // Update queue status and get applicant info in one query
            const { data, error } = await supabase
                .from('queue')
                .update({ 
                    status: 'calling',
                    updated_at: new Date().toISOString()
                })
                .eq('id', queueId)
                .select(`
                    id,
                    queue_number,
                    queue_type,
                    applications!inner(
                        applicant_name,
                        applicant_email,
                        id
                    )
                `)
                .single();

            if (error) throw error;

            // Update application status
            await supabase
                .from('applications')
                .update({ 
                    current_status: 'INITIAL_INTERVIEW',
                    updated_at: new Date().toISOString()
                })
                .eq('id', data.application_id);

            // Send notification (non-blocking)
            NotificationService.create({
                user_id: data.applications.id,
                title: 'Interview Call',
                message: `You are being called for interview. Please proceed to ${roomName || 'the interview room'}.`,
                notification_type: 'interview_call',
                is_read: false
            }).catch(err => console.warn('Failed to send notification:', err));

        } catch (error) {
            console.error('[QueueService] callNext failed:', error);
            throw error;
        }
    }

    /**
     * Batch operations for better performance
     */
    static async callMultiple(queueIds: string[], roomName?: string): Promise<void> {
        try {
            // Update all queue entries at once
            const { error } = await supabase
                .from('queue')
                .update({ 
                    status: 'calling',
                    updated_at: new Date().toISOString()
                })
                .in('id', queueIds);

            if (error) throw error;

            // Get applications to update
            const { data: queueData } = await supabase
                .from('queue')
                .select('application_id')
                .in('id', queueIds);

            if (queueData?.length) {
                const applicationIds = queueData.map(q => q.application_id);
                await supabase
                    .from('applications')
                    .update({ 
                        current_status: 'INITIAL_INTERVIEW',
                        updated_at: new Date().toISOString()
                    })
                    .in('id', applicationIds);
            }
        } catch (error) {
            console.error('[QueueService] callMultiple failed:', error);
            throw error;
        }
    }

    /**
     * Get queue statistics with single query
     */
    static async getTodayStats(): Promise<{
        totalWaiting: number;
        totalCalling: number;
        initialWaiting: number;
        finalWaiting: number;
    }> {
        const today = new Date().toISOString().split('T')[0];
        
        const { data, error } = await supabase
            .from('queue')
            .select('status, queue_type')
            .eq('queue_date', today);

        if (error) throw error;
        
        const stats = {
            totalWaiting: 0,
            totalCalling: 0,
            initialWaiting: 0,
            finalWaiting: 0
        };

        (data || []).forEach(item => {
            if (item.status === 'waiting') {
                stats.totalWaiting++;
                if (item.queue_type === 'INITIAL') stats.initialWaiting++;
                else if (item.queue_type === 'FINAL') stats.finalWaiting++;
            } else if (item.status === 'calling') {
                stats.totalCalling++;
            }
        });

        return stats;
    }
}
