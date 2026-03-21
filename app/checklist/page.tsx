'use client';

import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import { ZONES, getAllItemsFlat } from '@/lib/inspection-data';
import { ChevronLeft, Check, AlertTriangle, X, Circle, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNativeBack, useSwipeBack } from '@/hooks/use-native-navigation';

export default function ChecklistPage() {
  const router = useRouter();
  const goBack = useNativeBack('/');
  const { stepResults, goToItem, sessionId, startInspection, getStepKey } = useInspectionStore();
  
  // Enable swipe from left edge to go back
  useSwipeBack(goBack);
  
  const allItems = getAllItemsFlat();
  
  // Get aggregate status for an item based on its steps
  const getItemStatus = (itemId: string, totalSteps: number): 'pending' | 'good' | 'concern' | 'fail' | 'partial' => {
    let hasAnyRating = false;
    let hasConcern = false;
    let hasFail = false;
    let allGood = true;
    let completedCount = 0;
    
    for (let i = 0; i < totalSteps; i++) {
      const key = getStepKey(itemId, i);
      const result = stepResults[key];
      if (result && result.status !== 'pending') {
        hasAnyRating = true;
        completedCount++;
        if (result.status === 'concern') hasConcern = true;
        if (result.status === 'fail') hasFail = true;
        if (result.status !== 'good') allGood = false;
      }
    }
    
    if (!hasAnyRating) return 'pending';
    if (hasFail) return 'fail';
    if (hasConcern) return 'concern';
    if (completedCount < totalSteps) return 'partial';
    if (allGood) return 'good';
    return 'partial';
  };
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'good':
        return <Check className="w-5 h-5 text-green-600" />;
      case 'concern':
        return <AlertTriangle className="w-5 h-5 text-amber-600" />;
      case 'fail':
        return <X className="w-5 h-5 text-red-600" />;
      case 'partial':
        return <Circle className="w-5 h-5 text-blue-500" strokeWidth={3} />;
      default:
        return <Circle className="w-5 h-5 text-muted-foreground" />;
    }
  };
  
  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'good':
        return 'bg-green-500/10';
      case 'concern':
        return 'bg-amber-500/10';
      case 'fail':
        return 'bg-red-500/10';
      case 'partial':
        return 'bg-blue-500/10';
      default:
        return '';
    }
  };
  
  const handleItemClick = (globalIndex: number) => {
    if (!sessionId) {
      startInspection('Tom Johnson', 'ANL RV Sales', '');
    }
    goToItem(globalIndex);
    router.push('/inspect');
  };
  
  // Count rated items
  const ratedItemIds = new Set<string>();
  Object.keys(stepResults).forEach(key => {
    const [itemId] = key.split(':');
    if (stepResults[key]?.status !== 'pending') {
      ratedItemIds.add(itemId);
    }
  });
  
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b pt-safe">
        <div className="flex items-center gap-2 px-2 py-2">
          <button 
            onClick={goBack}
            className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
            aria-label="Go back"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex-1">
            <h1 className="font-semibold">Checklist</h1>
            <p className="text-xs text-muted-foreground">
              {ratedItemIds.size} of {allItems.length} items started
            </p>
          </div>
        </div>
      </header>
      
      {/* Checklist */}
      <div className="flex-1 overflow-auto native-scroll pb-safe">
        {ZONES.map((zone) => {
          // Find the starting global index for this zone
          const zoneStartIndex = allItems.findIndex(item => item.zone.id === zone.id);
          
          return (
            <div key={zone.id} className="border-b last:border-b-0">
              {/* Zone Header */}
              <div className="sticky top-0 bg-muted/80 backdrop-blur-sm px-4 py-2 border-b z-[1]">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  {zone.name}
                </p>
              </div>
              
              {/* Items */}
              <div>
                {zone.items.map((item, itemIdx) => {
                  const globalIndex = zoneStartIndex + itemIdx;
                  const status = getItemStatus(item.id, item.steps.length);
                  
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleItemClick(globalIndex)}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-4 border-b last:border-b-0 text-left transition-colors active:bg-muted min-h-[56px]",
                        getStatusStyle(status)
                      )}
                    >
                      <div className="flex-shrink-0">
                        {getStatusIcon(status)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.steps.length} steps</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
