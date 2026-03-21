'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Home, FileText } from 'lucide-react';

interface InspectionHeaderProps {
  currentIndex: number;
  totalItems: number;
  completedCount: number;
  zoneName: string;
}

export function InspectionHeader({ 
  currentIndex, 
  totalItems, 
  completedCount,
  zoneName 
}: InspectionHeaderProps) {
  const router = useRouter();
  const progressPercent = (completedCount / totalItems) * 100;
  
  return (
    <header className="sticky top-0 z-50 bg-background border-b pt-safe">
      <div className="flex items-center justify-between px-4 py-2">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => router.push('/')}
          className="touch-target"
        >
          <Home className="w-5 h-5" />
          <span className="sr-only">Home</span>
        </Button>
        
        <div className="text-center">
          <p className="text-xs text-muted-foreground">{zoneName}</p>
          <p className="text-sm font-medium">
            {currentIndex + 1} / {totalItems}
          </p>
        </div>
        
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => router.push('/report')}
          className="touch-target"
        >
          <FileText className="w-5 h-5" />
          <span className="sr-only">Report</span>
        </Button>
      </div>
      
      <Progress value={progressPercent} className="h-1 rounded-none" />
    </header>
  );
}
