'use client';

import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import { ZONES, getAllItems } from '@/lib/inspection-data';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Check, AlertTriangle, X, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ChecklistPage() {
  const router = useRouter();
  const { results, setCurrentItem, sessionId, startInspection } = useInspectionStore();
  
  const allItems = getAllItems();
  
  const getStatusIcon = (itemId: string) => {
    const result = results[itemId];
    if (!result || result.status === 'pending') {
      return <Circle className="w-4 h-4 text-muted-foreground" />;
    }
    switch (result.status) {
      case 'good':
        return <Check className="w-4 h-4 text-foreground" />;
      case 'concern':
        return <AlertTriangle className="w-4 h-4" />;
      case 'fail':
        return <X className="w-4 h-4" />;
    }
  };
  
  const getStatusStyle = (itemId: string) => {
    const result = results[itemId];
    if (!result || result.status === 'pending') return '';
    switch (result.status) {
      case 'good':
        return 'bg-muted';
      case 'concern':
        return 'bg-warning/10';
      case 'fail':
        return 'bg-destructive/10';
    }
  };
  
  const handleItemClick = (globalIndex: number) => {
    if (!sessionId) {
      startInspection('Tom Johnson', 'ANL RV Sales', '');
    }
    setCurrentItem(globalIndex);
    router.push('/inspect');
  };
  
  let globalIndex = 0;
  
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b px-4 py-3 pt-safe">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => router.back()}
            className="h-10 w-10"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="font-semibold">Checklist</h1>
            <p className="text-xs text-muted-foreground">
              {Object.keys(results).length} of {allItems.length} rated
            </p>
          </div>
        </div>
      </header>
      
      {/* Checklist */}
      <div className="flex-1 overflow-auto pb-safe">
        {ZONES.map((zone) => {
          const zoneStartIndex = globalIndex;
          
          return (
            <div key={zone.id} className="border-b last:border-b-0">
              {/* Zone Header */}
              <div className="sticky top-0 bg-muted/50 px-4 py-2 border-b">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  {zone.name}
                </p>
              </div>
              
              {/* Items */}
              <div>
                {zone.items.map((item, itemIdx) => {
                  const currentGlobalIndex = zoneStartIndex + itemIdx;
                  globalIndex = currentGlobalIndex + 1;
                  
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleItemClick(currentGlobalIndex)}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-3 border-b last:border-b-0 text-left transition-colors active:bg-muted",
                        getStatusStyle(item.id)
                      )}
                    >
                      <div className="flex-shrink-0">
                        {getStatusIcon(item.id)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.title}</p>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-muted-foreground rotate-180 flex-shrink-0" />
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
