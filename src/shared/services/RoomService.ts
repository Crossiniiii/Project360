import { supabase } from '@/shared/services/supabase';
import type { InterviewRoom } from '@/shared/types/misc';

export class RoomService {
    static async getAll(): Promise<InterviewRoom[]> {
        const { data, error } = await supabase.from('interview_rooms').select('*');
        if (error) throw error;
        return (data || []).map(doc => ({ 
            id: doc.id, 
            room_number: doc.name,
            name: doc.name,
            status: doc.is_active ? 'AVAILABLE' as const : 'INACTIVE' as const,
            is_active: doc.is_active,
        } as InterviewRoom));
    }

    static async add(data: Partial<InterviewRoom>): Promise<string> {
        const { data: result, error } = await supabase
            .from('interview_rooms')
            .insert([{
                name: data.name || data.room_number,
                location: null,
                capacity: 1,
                equipment: null,
                is_active: data.is_active ?? true,
            }])
            .select()
            .single();
        if (error) throw error;
        return result?.id || '';
    }

    static async update(id: string, updates: Partial<InterviewRoom>): Promise<void> {
        const { error } = await supabase
            .from('interview_rooms')
            .update({
                name: updates.name,
                location: null,
                capacity: 1,
                equipment: null,
                is_active: updates.is_active,
            })
            .eq('id', id);
        if (error) throw error;
    }

    static async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from('interview_rooms')
            .delete()
            .eq('id', id);
        if (error) throw error;
    }

    static async getAvailable(): Promise<InterviewRoom[]> {
        const { data, error } = await supabase
            .from('interview_rooms')
            .select('*')
            .eq('is_active', true);
        if (error) throw error;
        return (data || []).map(doc => ({ 
            id: doc.id, 
            room_number: doc.name,
            name: doc.name,
            status: 'AVAILABLE' as const,
            is_active: doc.is_active,
        } as InterviewRoom));
    }

    static async getById(id: string): Promise<InterviewRoom | null> {
        const { data, error } = await supabase
            .from('interview_rooms')
            .select('*')
            .eq('id', id)
            .single();
        if (error && error.code !== 'PGRST116') throw error;
        if (!data) return null;
        return { 
            id: data.id, 
            room_number: data.name,
            name: data.name,
            status: data.is_active ? 'AVAILABLE' as const : 'INACTIVE' as const,
            is_active: data.is_active,
        } as InterviewRoom;
    }
}
