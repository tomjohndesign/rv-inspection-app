'use client';

import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import { getAllItemsFlat, getTotalItems } from '@/lib/inspection-data';
import { InspectionHeader } from '@/components/inspection/header';
import { InspectionStep } from '@/components/inspection/step';
import { FloorPlanMini } from '@/components/inspection/floor-plan-mini';
import { useEffect } from 'react';

export default function InspectPage() {
  const router = useRouter();
  const { sessionId, currentItemIndex, results } = useInspectionStore();
  
  const allItems = getAllItemsFlat();
  const totalItems = getTotalItems();
  const currentItem = allItems[currentItemIndex];
  
  // Redirect if no active session
  useEffect(() => {
    if (!sessionId) {
      router.replace('/');
    }
  }, [sessionId, router]);
  
  if (!sessionId || !currentItem) {
    return null;
  }
  
  const completedCount = Object.values(results).filter(r => r.status !== 'pending').length;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <InspectionHeader 
        currentIndex={currentItemIndex}
        totalItems={totalItems}
        completedCount={completedCount}
        zoneName={currentItem.zone.shortName}
      />
      
      <FloorPlanMini currentZoneId={currentItem.zone.id} />
      
      <InspectionStep 
        zone={currentItem.zone}
        item={currentItem.item}
        itemIndex={currentItemIndex}
        totalItems={totalItems}
      />
    </div>
  );
}
