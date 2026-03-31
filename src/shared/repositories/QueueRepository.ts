import { supabase } from '@/shared/services/supabase';

export class QueueRepository {
    private static collection = 'queue';

    static async getToday(type?: 'INITIAL' | 'FINAL'): Promise<any[]> {
        const today = new Date().toISOString().split('T')[0];
        let query = supabase
            .from(this.collection)
            .select('*')
            .eq('queue_date', today);
        
        if (type) {
            query = query.eq('queue_type', type);
        }
        
        const { data, error } = await query;
        if (error) throw error;
        return data || [];
    }

    static async addEntry(entry: Record<string, any>): Promise<string> {
        const { data: result, error } = await supabase
            .from(this.collection)
            .insert([entry])
            .select('id')
            .single();
        if (error) throw error;
        return result?.id || '';
    }

    static async update(id: string, patch: Record<string, any>): Promise<void> {
        const { error } = await supabase
            .from(this.collection)
            .update(patch)
            .eq('id', id);
        if (error) throw error;
    }

    static async assignQueueNumber(
        applicationId: string,
        applicantName: string,
        roomId: string,
        roomName: string,
        queueType: 'INITIAL' | 'FINAL' = 'INITIAL'
    ): Promise<{ queueNumber: number }> {
        const today = new Date().toISOString().split('T')[0];
        const timestamp = new Date().toISOString();
        
        // Get count of today's entries (simplified transaction pattern)
        const { data: existingEntries } = await supabase
            .from(this.collection)
            .select('*', { count: 'exact' })
            .eq('queue_date', today);
        
        const nextNum = (existingEntries?.length || 0) + 1;

        // Add queue entry
        const { error: queueError } = await supabase
            .from(this.collection)
            .insert([{
                application_id: applicationId,
                applicant_name: applicantName,
                queue_number: nextNum,
                queue_date: today,
                status: 'WAITING',
                assigned_at: timestamp,
                assigned_room_id: roomId,
                assigned_room_name: roomName,
                queue_type: queueType,
            }]);
        
        if (queueError) throw queueError;

        // Update application status (non-critical, wrap in try-catch)
        try {
            const targetStatus = queueType === 'FINAL' ? 'FINAL_INTERVIEW' : 'QUEUE_ASSIGNED';
            await supabase
                .from('applications')
                .update({
                    current_status: targetStatus,
                    queue_number: nextNum,
                    queue_type: queueType,
                    assigned_interview_room_id: roomId,
                    assigned_interview_room_name: roomName,
                    updated_at: timestamp
                })
                .eq('id', applicationId);
        } catch (err) {
            console.warn('[QueueRepository] Failed to update application status:', err);
        }

        return { queueNumber: nextNum };
    }

    static async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from(this.collection)
            .delete()
            .eq('id', id);
        if (error) throw error;
    }
}
