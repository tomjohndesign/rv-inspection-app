import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { InspectionStatus, InspectionResult } from './inspection-data';

interface MediaItem {
  id: string;
  type: 'photo' | 'video' | 'voice';
  dataUrl: string;
  timestamp: number;
  annotations?: string;
  transcription?: string;
}

interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
  itemId?: string;
  itemTitle?: string;
  timestamp: number;
}

interface InspectionState {
  // Session info
  sessionId: string;
  startedAt: number | null;
  completedAt: number | null;
  inspectorName: string;
  dealershipName: string;
  vin: string;
  
  // Current position
  currentItemIndex: number;
  
  // Results
  results: Record<string, InspectionResult>;
  media: Record<string, MediaItem[]>;
  
  // Global AI conversation history (persistent across all items)
  globalAiHistory: AiMessage[];
  
  // Actions
  startInspection: (inspector: string, dealership: string, vin: string) => void;
  setCurrentItem: (index: number) => void;
  nextItem: () => void;
  prevItem: () => void;
  
  setItemStatus: (itemId: string, status: InspectionStatus) => void;
  addItemNote: (itemId: string, note: string) => void;
  addMedia: (itemId: string, media: Omit<MediaItem, 'id' | 'timestamp'>) => void;
  updateMediaAnnotation: (itemId: string, mediaId: string, annotations: string) => void;
  removeMedia: (itemId: string, mediaId: string) => void;
  
  addGlobalAiMessage: (role: 'user' | 'assistant', content: string, itemId?: string, itemTitle?: string) => void;
  
  completeInspection: () => void;
  resetInspection: () => void;
  
  getProgress: () => { completed: number; total: number; good: number; concern: number; fail: number };
}

export const useInspectionStore = create<InspectionState>()(
  persist(
    (set, get) => ({
      sessionId: '',
      startedAt: null,
      completedAt: null,
      inspectorName: '',
      dealershipName: '',
      vin: '',
      currentItemIndex: 0,
      results: {},
      media: {},
      globalAiHistory: [],
      
      startInspection: (inspector, dealership, vin) => {
        set({
          sessionId: `inspection-${Date.now()}`,
          startedAt: Date.now(),
          completedAt: null,
          inspectorName: inspector,
          dealershipName: dealership,
          vin,
          currentItemIndex: 0,
          results: {},
          media: {},
          globalAiHistory: [],
        });
      },
      
      setCurrentItem: (index) => set({ currentItemIndex: index }),
      
      nextItem: () => {
        const { currentItemIndex } = get();
        set({ currentItemIndex: currentItemIndex + 1 });
      },
      
      prevItem: () => {
        const { currentItemIndex } = get();
        if (currentItemIndex > 0) {
          set({ currentItemIndex: currentItemIndex - 1 });
        }
      },
      
      setItemStatus: (itemId, status) => {
        const { results } = get();
        const existing = results[itemId] || {
          itemId,
          status: 'pending',
          notes: '',
          photos: [],
          videos: [],
          voiceNotes: [],
          timestamp: Date.now(),
        };
        
        set({
          results: {
            ...results,
            [itemId]: { ...existing, status, timestamp: Date.now() },
          },
        });
      },
      
      addItemNote: (itemId, note) => {
        const { results } = get();
        const existing = results[itemId] || {
          itemId,
          status: 'pending' as InspectionStatus,
          notes: '',
          photos: [],
          videos: [],
          voiceNotes: [],
          timestamp: Date.now(),
        };
        
        set({
          results: {
            ...results,
            [itemId]: {
              ...existing,
              notes: existing.notes ? `${existing.notes}\n${note}` : note,
              timestamp: Date.now(),
            },
          },
        });
      },
      
      addMedia: (itemId, mediaData) => {
        const { media } = get();
        const existing = media[itemId] || [];
        const newMedia: MediaItem = {
          ...mediaData,
          id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          timestamp: Date.now(),
        };
        
        set({
          media: {
            ...media,
            [itemId]: [...existing, newMedia],
          },
        });
      },
      
      updateMediaAnnotation: (itemId, mediaId, annotations) => {
        const { media } = get();
        const existing = media[itemId] || [];
        
        set({
          media: {
            ...media,
            [itemId]: existing.map(m =>
              m.id === mediaId ? { ...m, annotations } : m
            ),
          },
        });
      },
      
      removeMedia: (itemId, mediaId) => {
        const { media } = get();
        const existing = media[itemId] || [];
        
        set({
          media: {
            ...media,
            [itemId]: existing.filter(m => m.id !== mediaId),
          },
        });
      },
      
      addGlobalAiMessage: (role, content, itemId, itemTitle) => {
        const { globalAiHistory } = get();
        
        set({
          globalAiHistory: [
            ...globalAiHistory,
            { role, content, itemId, itemTitle, timestamp: Date.now() },
          ],
        });
      },
      
      completeInspection: () => {
        set({ completedAt: Date.now() });
      },
      
      resetInspection: () => {
        set({
          sessionId: '',
          startedAt: null,
          completedAt: null,
          inspectorName: '',
          dealershipName: '',
          vin: '',
          currentItemIndex: 0,
          results: {},
          media: {},
          globalAiHistory: [],
        });
      },
      
      getProgress: () => {
        const { results } = get();
        const entries = Object.values(results);
        return {
          completed: entries.filter(r => r.status !== 'pending').length,
          total: entries.length,
          good: entries.filter(r => r.status === 'good').length,
          concern: entries.filter(r => r.status === 'concern').length,
          fail: entries.filter(r => r.status === 'fail').length,
        };
      },
    }),
    {
      name: 'g3970-inspection',
    }
  )
);
