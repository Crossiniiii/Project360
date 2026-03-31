import { create } from 'zustand';
import { RoomService } from '@/shared/services/RoomService';
import { useAuthStore } from './authStore';

interface RoomStore {
    rooms: any[];
    loading: boolean;
    loadRooms: () => Promise<void>;
    updateRoom: (roomId: string, patch: any) => Promise<void>;
    addRoom: (roomData: any) => Promise<string | void>;
    deleteRoom: (roomId: string) => Promise<void>;
}

export const useRoomStore = create<RoomStore>((set, get) => ({
    rooms: [],
    loading: false,

    loadRooms: async () => {
        const { user } = useAuthStore.getState();
        if (!user) {
            console.warn('[roomStore] loadRooms called but no user is logged in');
            set({ loading: false });
            return;
        }

        set({ loading: true });
        try {
            const fbRooms = await RoomService.getAll();
            set({ rooms: fbRooms || [] });
        } catch (err) {
            console.error('Failed to load rooms:', err);
        } finally {
            set({ loading: false });
        }
    },

    updateRoom: async (roomId, patch) => {
        if (!roomId) {
            console.error('updateRoom called without roomId', { patch });
            return;
        }

        // Sanitize patch for Firestore (no undefined)
        const sanitizedPatch = Object.entries(patch).reduce((acc, [key, value]) => {
            acc[key] = value === undefined ? null : value;
            return acc;
        }, {} as any);

        // Immediate Optimistic update
        set(state => {
            const nextRooms = state.rooms.map(r => r.id === roomId ? { ...r, ...sanitizedPatch } : r);
            return { rooms: nextRooms };
        });

        try {
            await RoomService.update(roomId, sanitizedPatch);

            // Re-fetch to ensure sync with DB
            setTimeout(() => {
                get().loadRooms();
            }, 3000);
        } catch (err: any) {
            console.error(`[roomStore] Failed to update room ${roomId}:`, err);
        }
    },

    addRoom: async (roomData) => {
        try {
            const newId = await RoomService.add(roomData);
            if (newId) {
                // Background reload to sync with any server-side changes
                get().loadRooms();
                return newId;
            }
        } catch (err) {
            console.error('Failed to add room:', err);
            throw err;
        }
    },

    deleteRoom: async (roomId) => {
        if (!roomId) {
            console.error('deleteRoom called without roomId');
            return;
        }

        // Immediate optimistic update
        set(state => ({
            rooms: state.rooms.filter(r => r.id !== roomId)
        }));

        try {
            await RoomService.delete(roomId);
            // Re-fetch to ensure sync with DB
            setTimeout(() => {
                get().loadRooms();
            }, 3000);
        } catch (err: any) {
            console.error(`[roomStore] Failed to delete room ${roomId}:`, err);
            // Reload rooms to restore state if deletion failed
            get().loadRooms();
        }
    }
}));
