'use client';

import { useRouter } from 'next/navigation';
import { ChevronLeft, List } from 'lucide-react';
import { useNativeBack } from '@/hooks/use-native-navigation';

interface InspectionHeaderProps {
  currentIndex: number;
  totalItems: number;
  zoneName: string;
}

export function InspectionHeader({ 
  currentIndex, 
  totalItems, 
  zoneName 
}: InspectionHeaderProps) {
  const router = useRouter();
  const goBack = useNativeBack('/');
  
  return (
    <header className="sticky top-0 z-50 bg-background border-b pt-safe">
      <div className="flex items-center justify-between px-2 py-2">
        <button 
          onClick={goBack}
          className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
          aria-label="Go back"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        
        <div className="text-center flex-1">
          <p className="text-xs text-muted-foreground">{zoneName}</p>
          <p className="text-sm font-medium tabular-nums">
            {currentIndex + 1} of {totalItems}
          </p>
        </div>
        
        <button 
          onClick={() => router.push('/checklist')}
          className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
          aria-label="View checklist"
        >
          <List className="w-5 h-5" />
        </button>
      </div>
      
      {/* Progress bar */}
      <div className="h-0.5 bg-muted">
        <div 
          className="h-full bg-foreground transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / totalItems) * 100}%` }}
        />
      </div>
    </header>
  );
}
