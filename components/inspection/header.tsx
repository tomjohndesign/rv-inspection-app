'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ChevronLeft, List } from 'lucide-react';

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
  
  return (
    <header className="sticky top-0 z-50 bg-background border-b pt-safe">
      <div className="flex items-center justify-between px-4 py-3">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => router.push('/')}
          className="h-10 w-10"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        
        <div className="text-center flex-1">
          <p className="text-xs text-muted-foreground">{zoneName}</p>
          <p className="text-sm font-medium tabular-nums">
            {currentIndex + 1} of {totalItems}
          </p>
        </div>
        
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => router.push('/checklist')}
          className="h-10 w-10"
        >
          <List className="w-5 h-5" />
        </Button>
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
