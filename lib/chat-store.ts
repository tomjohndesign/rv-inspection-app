import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { InspectionResult, InspectionStatus, ZoneProgress } from './chat-types';
import { ZONES } from './inspection-data';

interface PendingRating {
  itemId: string;
  rating: InspectionStatus;
  messageIndex: number;
}

interface ChatStore {
  // Session
  sessionId: string | null;
  startedAt: number | null;
  completedAt: number | null;
  inspectorName: string;
  dealershipName: string;
  vin: string;
  
  // Inspection results
  results: Record<string, InspectionResult>;
  
  // Current context
  currentZoneId: string | null;
  currentItemId: string | null;
  
  // Pending rating (for undo functionality)
  pendingRating: PendingRating | null;
  
  // UI state
  showProgress: boolean;
  
  // Actions
  startSession: () => void;
  endSession: () => void;
  resetSession: () => void;
  
  setCurrentContext: (zoneId: string | null, itemId: string | null) => void;
  
  // Rating management
  setPendingRating: (itemId: string, rating: InspectionStatus, messageIndex: number) => void;
  confirmRating: (explanation?: string) => void;
  clearPendingRating: () => void;
  changePendingRating: (newRating: InspectionStatus) => void;
  
  // Direct result management
  addResult: (itemId: string, status: InspectionStatus, explanation?: string) => void;
  addPhotoToResult: (itemId: string, photoDataUrl: string) => void;
  
  // Progress
  getZoneProgress: () => ZoneProgress[];
  getOverallProgress: () => { total: number; completed: number; concerns: number; failures: number };
  
  // UI
  toggleProgress: () => void;
  setShowProgress: (show: boolean) => void;
}

export const useChatStore = create<ChatStore>()(
  persist(
    (set, get) => ({
      // Initial state
      sessionId: null,
      startedAt: null,
      completedAt: null,
      inspectorName: 'Tom Johnson',
      dealershipName: 'ANL RV Sales',
      vin: '',
      results: {},
      currentZoneId: null,
      currentItemId: null,
      pendingRating: null,
      showProgress: false,
      
      startSession: () => set({
        sessionId: `session-${Date.now()}`,
        startedAt: Date.now(),
        completedAt: null,
        results: {},
        currentZoneId: null,
        currentItemId: null,
        pendingRating: null,
      }),
      
      endSession: () => set({ completedAt: Date.now() }),
      
      resetSession: () => set({
        sessionId: null,
        startedAt: null,
        completedAt: null,
        results: {},
        currentZoneId: null,
        currentItemId: null,
        pendingRating: null,
        showProgress: false,
      }),
      
      setCurrentContext: (zoneId, itemId) => set({
        currentZoneId: zoneId,
        currentItemId: itemId,
      }),
      
      setPendingRating: (itemId, rating, messageIndex) => set({
        pendingRating: { itemId, rating, messageIndex },
      }),
      
      confirmRating: (explanation) => {
        const { pendingRating, results } = get();
        if (!pendingRating) return;
        
        const existing = results[pendingRating.itemId];
        set({
          results: {
            ...results,
            [pendingRating.itemId]: {
              itemId: pendingRating.itemId,
              status: pendingRating.rating,
              explanation: explanation || existing?.explanation,
              photos: existing?.photos || [],
              timestamp: Date.now(),
            },
          },
          pendingRating: null,
        });
      },
      
      clearPendingRating: () => set({ pendingRating: null }),
      
      changePendingRating: (newRating) => {
        const { pendingRating } = get();
        if (!pendingRating) return;
        set({
          pendingRating: { ...pendingRating, rating: newRating },
        });
      },
      
      addResult: (itemId, status, explanation) => {
        const { results } = get();
        const existing = results[itemId];
        set({
          results: {
            ...results,
            [itemId]: {
              itemId,
              status,
              explanation: explanation || existing?.explanation,
              photos: existing?.photos || [],
              timestamp: Date.now(),
            },
          },
        });
      },
      
      addPhotoToResult: (itemId, photoDataUrl) => {
        const { results } = get();
        const existing = results[itemId];
        set({
          results: {
            ...results,
            [itemId]: {
              itemId,
              status: existing?.status || 'pending',
              explanation: existing?.explanation,
              photos: [...(existing?.photos || []), photoDataUrl],
              timestamp: Date.now(),
            },
          },
        });
      },
      
      getZoneProgress: () => {
        const { results } = get();
        return ZONES.map(zone => {
          const zoneResults = zone.items.map(item => results[item.id]).filter(Boolean);
          return {
            zoneId: zone.id,
            zoneName: zone.name,
            totalItems: zone.items.length,
            completed: zoneResults.filter(r => r.status !== 'pending').length,
            concerns: zoneResults.filter(r => r.status === 'concern').length,
            failures: zoneResults.filter(r => r.status === 'fail').length,
          };
        });
      },
      
      getOverallProgress: () => {
        const { results } = get();
        const allResults = Object.values(results);
        const totalItems = ZONES.reduce((sum, z) => sum + z.items.length, 0);
        return {
          total: totalItems,
          completed: allResults.filter(r => r.status !== 'pending').length,
          concerns: allResults.filter(r => r.status === 'concern').length,
          failures: allResults.filter(r => r.status === 'fail').length,
        };
      },
      
      toggleProgress: () => set(s => ({ showProgress: !s.showProgress })),
      setShowProgress: (show) => set({ showProgress: show }),
    }),
    {
      name: 'rv-chat-inspection',
      partialize: (state) => ({
        sessionId: state.sessionId,
        startedAt: state.startedAt,
        completedAt: state.completedAt,
        results: state.results,
        currentZoneId: state.currentZoneId,
        currentItemId: state.currentItemId,
      }),
    }
  )
);
