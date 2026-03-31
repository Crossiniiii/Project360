import { supabase } from '@/shared/services/supabase';

export class UserRepository {
    private static collection = 'users';

    static async getAll(): Promise<any[]> {
        const { data, error } = await supabase
            .from(this.collection)
            .select('*');
        if (error) throw error;
        return data || [];
    }
}
