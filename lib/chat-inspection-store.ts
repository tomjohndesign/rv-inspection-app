import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Rating = 'good' | 'concern' | 'fail';

export interface StepResult {
  itemId: string;
  stepIndex: number;
  rating: Rating;
  explanation?: string;
  photos: string[];
  timestamp: number;
}

export interface ZoneProgress {
  zoneId: string;
  totalSteps: number;
  completedSteps: number;
  concerns: number;
  failures: number;
}

export interface InspectionPhoto {
  id: string;
  dataUrl: string;
  itemId?: string;
  stepIndex?: number;
  timestamp: number;
  caption?: string;
}

interface ChatInspectionState {
  // Session
  sessionId: string | null;
  startedAt: number | null;
  completedAt: number | null;
  
  // Inspector info (hardcoded for this use case)
  inspectorName: string;
  dealershipName: string;
  vin: string;
  
  // Inspection state
  results: Record<string, StepResult>; // key: `${itemId}:${stepIndex}`
  photos: InspectionPhoto[];
  
  // Current context
  currentItemId: string | null;
  currentStepIndex: number | null;
  
  // Pending rating (for confirmation flow)
  pendingRating: {
    itemId: string;
    stepIndex: number;
    rating: Rating;
    messageId: string;
  } | null;
  
  // Actions
  startSession: () => void;
  endSession: () => void;
  
  setCurrentContext: (itemId: string | null, stepIndex: number | null) => void;
  
  setPendingRating: (itemId: string, stepIndex: number, rating: Rating, messageId: string) => void;
  clearPendingRating: () => void;
  
  confirmRating: (itemId: string, stepIndex: number, rating: Rating, explanation?: string) => void;
  changeRating: (itemId: string, stepIndex: number, newRating: Rating, explanation?: string) => void;
  
  addPhoto: (photo: Omit<InspectionPhoto, 'id' | 'timestamp'>) => string;
  
  getStepKey: (itemId: string, stepIndex: number) => string;
  getResult: (itemId: string, stepIndex: number) => StepResult | undefined;
  getZoneProgress: (zoneId: string, zoneItems: { id: string; steps: unknown[] }[]) => ZoneProgress;
  getOverallProgress: (allItems: { id: string; steps: unknown[] }[]) => { total: number; completed: number; concerns: number; failures: number };
  
  reset: () => void;
}

const initialState = {
  sessionId: null,
  startedAt: null,
  completedAt: null,
  inspectorName: 'Tom Johnson',
  dealershipName: 'ANL RV Sales',
  vin: '',
  results: {},
  photos: [],
  currentItemId: null,
  currentStepIndex: null,
  pendingRating: null,
};

export const useChatInspectionStore = create<ChatInspectionState>()(
  persist(
    (set, get) => ({
      ...initialState,
      
      startSession: () => set({
        sessionId: `session-${Date.now()}`,
        startedAt: Date.now(),
        completedAt: null,
        results: {},
        photos: [],
        currentItemId: null,
        currentStepIndex: null,
        pendingRating: null,
      }),
      
      endSession: () => set({
        completedAt: Date.now(),
      }),
      
      setCurrentContext: (itemId, stepIndex) => set({
        currentItemId: itemId,
        currentStepIndex: stepIndex,
      }),
      
      setPendingRating: (itemId, stepIndex, rating, messageId) => set({
        pendingRating: { itemId, stepIndex, rating, messageId },
      }),
      
      clearPendingRating: () => set({
        pendingRating: null,
      }),
      
      confirmRating: (itemId, stepIndex, rating, explanation) => {
        const key = `${itemId}:${stepIndex}`;
        const existingResult = get().results[key];
        const existingPhotos = existingResult?.photos || [];
        
        set(state => ({
          results: {
            ...state.results,
            [key]: {
              itemId,
              stepIndex,
              rating,
              explanation,
              photos: existingPhotos,
              timestamp: Date.now(),
            },
          },
          pendingRating: null,
        }));
      },
      
      changeRating: (itemId, stepIndex, newRating, explanation) => {
        const key = `${itemId}:${stepIndex}`;
        const existingResult = get().results[key];
        
        if (existingResult) {
          set(state => ({
            results: {
              ...state.results,
              [key]: {
                ...existingResult,
                rating: newRating,
                explanation: explanation || existingResult.explanation,
                timestamp: Date.now(),
              },
            },
          }));
        }
      },
      
      addPhoto: (photo) => {
        const id = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        const newPhoto: InspectionPhoto = {
          ...photo,
          id,
          timestamp: Date.now(),
        };
        
        set(state => ({
          photos: [...state.photos, newPhoto],
        }));
        
        // If there's a current context, also link it to the result
        const { currentItemId, currentStepIndex } = get();
        if (currentItemId !== null && currentStepIndex !== null) {
          const key = `${currentItemId}:${currentStepIndex}`;
          const existingResult = get().results[key];
          if (existingResult) {
            set(state => ({
              results: {
                ...state.results,
                [key]: {
                  ...existingResult,
                  photos: [...existingResult.photos, id],
                },
              },
            }));
          }
        }
        
        return id;
      },
      
      getStepKey: (itemId, stepIndex) => `${itemId}:${stepIndex}`,
      
      getResult: (itemId, stepIndex) => {
        const key = `${itemId}:${stepIndex}`;
        return get().results[key];
      },
      
      getZoneProgress: (zoneId, zoneItems) => {
        const results = get().results;
        let totalSteps = 0;
        let completedSteps = 0;
        let concerns = 0;
        let failures = 0;
        
        for (const item of zoneItems) {
          const stepCount = item.steps.length;
          totalSteps += stepCount;
          
          for (let i = 0; i < stepCount; i++) {
            const key = `${item.id}:${i}`;
            const result = results[key];
            if (result) {
              completedSteps++;
              if (result.rating === 'concern') concerns++;
              if (result.rating === 'fail') failures++;
            }
          }
        }
        
        return { zoneId, totalSteps, completedSteps, concerns, failures };
      },
      
      getOverallProgress: (allItems) => {
        const results = get().results;
        let total = 0;
        let completed = 0;
        let concerns = 0;
        let failures = 0;
        
        for (const item of allItems) {
          const stepCount = item.steps.length;
          total += stepCount;
          
          for (let i = 0; i < stepCount; i++) {
            const key = `${item.id}:${i}`;
            const result = results[key];
            if (result) {
              completed++;
              if (result.rating === 'concern') concerns++;
              if (result.rating === 'fail') failures++;
            }
          }
        }
        
        return { total, completed, concerns, failures };
      },
      
      reset: () => set(initialState),
    }),
    {
      name: 'chat-inspection-storage',
    }
  )
);
