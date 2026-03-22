'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import { getAllItemsFlat, getTotalItemCount } from '@/lib/inspection-data';
import { InspectionHeader } from '@/components/inspection/header';
import { InspectionStep } from '@/components/inspection/step';

export default function InspectPage() {
  const router = useRouter();
  const { sessionId, currentItemIndex } = useInspectionStore();
  
  const allItems = getAllItemsFlat();
  const totalItems = getTotalItemCount();
  const currentItem = allItems[currentItemIndex];
  
  useEffect(() => {
    if (!sessionId) {
      router.replace('/');
    }
  }, [sessionId, router]);
  
  if (!sessionId || !currentItem) {
    return null;
  }
  
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <InspectionHeader 
        currentIndex={currentItemIndex}
        totalItems={totalItems}
        zoneName={currentItem.zone.name}
      />
      
      <InspectionStep 
        zone={currentItem.zone}
        item={currentItem.item}
        itemIndex={currentItemIndex}
        totalItems={totalItems}
      />
    </div>
  );
}
