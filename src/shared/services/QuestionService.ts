import { supabase } from '@/shared/services/supabase';
import { InterviewQuestion } from '@/shared/types/misc';

export class QuestionService {
    static async getAll(): Promise<InterviewQuestion[]> {
        const { data, error } = await supabase.from('interview_questions').select('*');
        if (error) throw error;
        return (data || []).map(doc => ({ id: doc.id, ...doc } as InterviewQuestion));
    }

    static async add(data: Partial<InterviewQuestion>): Promise<string> {
        const { data: result, error } = await supabase
            .from('interview_questions')
            .insert([{
                ...data,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }])
            .select()
            .single();
        if (error) throw error;
        return result?.id || '';
    }

    static async update(id: string, updates: Partial<InterviewQuestion>): Promise<void> {
        const { error } = await supabase
            .from('interview_questions')
            .update({
                ...updates,
                updated_at: new Date().toISOString()
            })
            .eq('id', id);
        if (error) throw error;
    }

    static async delete(id: string): Promise<void> {
        const { error } = await supabase
            .from('interview_questions')
            .delete()
            .eq('id', id);
        if (error) throw error;
    }

    static async getByType(type: 'initial' | 'final'): Promise<InterviewQuestion[]> {
        const { data, error } = await supabase
            .from('interview_questions')
            .select('*')
            .eq('question_type', type);
        if (error) throw error;
        return (data || []).map(doc => ({ id: doc.id, ...doc } as InterviewQuestion));
    }

    static async getActive(): Promise<InterviewQuestion[]> {
        const { data, error } = await supabase
            .from('interview_questions')
            .select('*')
            .eq('is_active', true);
        if (error) throw error;
        return (data || []).map(doc => ({ id: doc.id, ...doc } as InterviewQuestion));
    }
}
