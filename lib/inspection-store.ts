import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { InspectionStatus } from './inspection-data';

interface MediaItem {
  id: string;
  type: 'photo' | 'video' | 'voice';
  dataUrl: string;
  timestamp: number;
  annotations?: string;
  transcription?: string;
}

interface StepResult {
  status: InspectionStatus;
  notes?: string;
  timestamp: number;
}

interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
  itemId?: string;
  stepIndex?: number;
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
  
  // Current position - now tracks both item and step within item
  currentItemIndex: number;
  currentStepIndex: number;
  
  // Results at step level (itemId:stepIndex -> StepResult)
  stepResults: Record<string, StepResult>;
  
  // Media attached to specific steps (itemId:stepIndex -> MediaItem[])
  stepMedia: Record<string, MediaItem[]>;
  
  // Notes at step level
  stepNotes: Record<string, string>;
  
  // Global AI conversation history
  globalAiHistory: AiMessage[];
  
  // Actions
  startInspection: (inspector: string, dealership: string, vin: string) => void;
  
  // Navigation
  setCurrentItem: (itemIndex: number, stepIndex?: number) => void;
  nextStep: (totalStepsInItem: number) => boolean; // Returns true if moved to next item
  prevStep: () => void;
  goToItem: (itemIndex: number) => void;
  
  // Step-level actions
  setStepStatus: (itemId: string, stepIndex: number, status: InspectionStatus) => void;
  addStepNote: (itemId: string, stepIndex: number, note: string) => void;
  addStepMedia: (itemId: string, stepIndex: number, media: Omit<MediaItem, 'id' | 'timestamp'>) => void;
  updateMediaAnnotation: (key: string, mediaId: string, annotations: string) => void;
  removeMedia: (key: string, mediaId: string) => void;
  
  // AI
  addGlobalAiMessage: (role: 'user' | 'assistant', content: string, itemId?: string, stepIndex?: number) => void;
  
  // Session
  completeInspection: () => void;
  resetInspection: () => void;
  
  // Helpers
  getStepKey: (itemId: string, stepIndex: number) => string;
  getItemProgress: (itemId: string, totalSteps: number) => { completed: number; good: number; concern: number; fail: number };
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
      currentStepIndex: 0,
      stepResults: {},
      stepMedia: {},
      stepNotes: {},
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
          currentStepIndex: 0,
          stepResults: {},
          stepMedia: {},
          stepNotes: {},
          globalAiHistory: [],
        });
      },
      
      setCurrentItem: (itemIndex, stepIndex = 0) => {
        set({ 
          currentItemIndex: itemIndex,
          currentStepIndex: stepIndex 
        });
      },
      
      nextStep: (totalStepsInItem) => {
        const { currentStepIndex, currentItemIndex } = get();
        
        if (currentStepIndex < totalStepsInItem - 1) {
          // More steps in current item
          set({ currentStepIndex: currentStepIndex + 1 });
          return false;
        } else {
          // Move to next item, reset step to 0
          set({ 
            currentItemIndex: currentItemIndex + 1,
            currentStepIndex: 0 
          });
          return true;
        }
      },
      
      prevStep: () => {
        const { currentStepIndex, currentItemIndex } = get();
        
        if (currentStepIndex > 0) {
          set({ currentStepIndex: currentStepIndex - 1 });
        } else if (currentItemIndex > 0) {
          // Go to previous item - we'd need to know its step count
          // For now just go to previous item step 0
          set({ 
            currentItemIndex: currentItemIndex - 1,
            currentStepIndex: 0 
          });
        }
      },
      
      goToItem: (itemIndex) => {
        set({ 
          currentItemIndex: itemIndex,
          currentStepIndex: 0 
        });
      },
      
      getStepKey: (itemId, stepIndex) => `${itemId}:${stepIndex}`,
      
      setStepStatus: (itemId, stepIndex, status) => {
        const key = `${itemId}:${stepIndex}`;
        const { stepResults } = get();
        
        set({
          stepResults: {
            ...stepResults,
            [key]: { status, timestamp: Date.now() },
          },
        });
      },
      
      addStepNote: (itemId, stepIndex, note) => {
        const key = `${itemId}:${stepIndex}`;
        const { stepNotes } = get();
        const existing = stepNotes[key] || '';
        
        set({
          stepNotes: {
            ...stepNotes,
            [key]: existing ? `${existing}\n${note}` : note,
          },
        });
      },
      
      addStepMedia: (itemId, stepIndex, mediaData) => {
        const key = `${itemId}:${stepIndex}`;
        const { stepMedia } = get();
        const existing = stepMedia[key] || [];
        
        const newMedia: MediaItem = {
          ...mediaData,
          id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          timestamp: Date.now(),
        };
        
        set({
          stepMedia: {
            ...stepMedia,
            [key]: [...existing, newMedia],
          },
        });
      },
      
      updateMediaAnnotation: (key, mediaId, annotations) => {
        const { stepMedia } = get();
        const existing = stepMedia[key] || [];
        
        set({
          stepMedia: {
            ...stepMedia,
            [key]: existing.map(m =>
              m.id === mediaId ? { ...m, annotations } : m
            ),
          },
        });
      },
      
      removeMedia: (key, mediaId) => {
        const { stepMedia } = get();
        const existing = stepMedia[key] || [];
        
        set({
          stepMedia: {
            ...stepMedia,
            [key]: existing.filter(m => m.id !== mediaId),
          },
        });
      },
      
      addGlobalAiMessage: (role, content, itemId, stepIndex) => {
        const { globalAiHistory } = get();
        
        set({
          globalAiHistory: [
            ...globalAiHistory,
            { role, content, itemId, stepIndex, timestamp: Date.now() },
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
          currentStepIndex: 0,
          stepResults: {},
          stepMedia: {},
          stepNotes: {},
          globalAiHistory: [],
        });
      },
      
      getItemProgress: (itemId, totalSteps) => {
        const { stepResults } = get();
        let completed = 0, good = 0, concern = 0, fail = 0;
        
        for (let i = 0; i < totalSteps; i++) {
          const key = `${itemId}:${i}`;
          const result = stepResults[key];
          if (result && result.status !== 'pending') {
            completed++;
            if (result.status === 'good') good++;
            if (result.status === 'concern') concern++;
            if (result.status === 'fail') fail++;
          }
        }
        
        return { completed, good, concern, fail };
      },
    }),
    {
      name: 'g3970-inspection',
    }
  )
);
