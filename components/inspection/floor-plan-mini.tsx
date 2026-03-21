'use client';

import { cn } from '@/lib/utils';

interface FloorPlanMiniProps {
  currentZoneId: string;
}

const ZONE_POSITIONS: Record<string, { label: string; position: string }> = {
  'exterior-front': { label: 'Front', position: 'left-0' },
  'exterior-driver': { label: 'Driver', position: 'left-[15%]' },
  'exterior-passenger': { label: 'Pass', position: 'left-[30%]' },
  'exterior-rear': { label: 'Rear', position: 'left-[45%]' },
  'roof': { label: 'Roof', position: 'left-[55%]' },
  'undercarriage': { label: 'Under', position: 'left-[15%]' },
  'master-bedroom': { label: 'Master', position: 'left-0' },
  'main-bathroom': { label: 'Bath', position: 'left-[20%]' },
  'living-kitchen': { label: 'Living', position: 'left-[35%]' },
  'garage': { label: 'Garage', position: 'left-[65%]' },
  'electrical': { label: 'Elec', position: 'left-[75%]' },
  'plumbing': { label: 'Plumb', position: 'left-[75%]' },
  'hvac': { label: 'HVAC', position: 'left-[85%]' },
  'propane': { label: 'LP', position: 'left-[90%]' },
  'final-checks': { label: 'Final', position: 'right-0' },
};

export function FloorPlanMini({ currentZoneId }: FloorPlanMiniProps) {
  const isExterior = currentZoneId.startsWith('exterior-') || currentZoneId === 'roof' || currentZoneId === 'undercarriage';
  const isSystems = ['electrical', 'plumbing', 'hvac', 'propane', 'final-checks'].includes(currentZoneId);
  
  return (
    <div className="bg-muted/30 border-b px-4 py-3">
      {/* Simple RV outline */}
      <div className="relative h-12 flex items-center">
        {/* RV body shape */}
        <div className="absolute inset-x-0 h-8 bg-muted rounded-lg flex items-center">
          {/* Front cap */}
          <div className="w-6 h-8 bg-muted-foreground/20 rounded-l-lg" />
          
          {/* Sections */}
          <div className="flex-1 flex h-full">
            {/* Master */}
            <div className={cn(
              "flex-[1] border-r border-muted-foreground/10 flex items-center justify-center text-[10px]",
              currentZoneId === 'master-bedroom' && "bg-primary/20"
            )}>
              <span className={cn(
                "text-muted-foreground",
                currentZoneId === 'master-bedroom' && "text-foreground font-medium"
              )}>M</span>
            </div>
            
            {/* Bath */}
            <div className={cn(
              "flex-[0.5] border-r border-muted-foreground/10 flex items-center justify-center text-[10px]",
              currentZoneId === 'main-bathroom' && "bg-primary/20"
            )}>
              <span className={cn(
                "text-muted-foreground",
                currentZoneId === 'main-bathroom' && "text-foreground font-medium"
              )}>B</span>
            </div>
            
            {/* Living/Kitchen */}
            <div className={cn(
              "flex-[1.5] border-r border-muted-foreground/10 flex items-center justify-center text-[10px]",
              currentZoneId === 'living-kitchen' && "bg-primary/20"
            )}>
              <span className={cn(
                "text-muted-foreground",
                currentZoneId === 'living-kitchen' && "text-foreground font-medium"
              )}>L/K</span>
            </div>
            
            {/* Garage */}
            <div className={cn(
              "flex-[1.2] flex items-center justify-center text-[10px]",
              currentZoneId === 'garage' && "bg-primary/20"
            )}>
              <span className={cn(
                "text-muted-foreground",
                currentZoneId === 'garage' && "text-foreground font-medium"
              )}>G</span>
            </div>
          </div>
          
          {/* Rear cap */}
          <div className="w-4 h-8 bg-muted-foreground/20 rounded-r" />
        </div>
        
        {/* Exterior indicator */}
        {isExterior && (
          <div className="absolute -top-1 inset-x-0 flex justify-center">
            <span className="text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
              {currentZoneId === 'roof' ? 'Roof' : 
               currentZoneId === 'undercarriage' ? 'Undercarriage' : 
               'Exterior'}
            </span>
          </div>
        )}
        
        {/* Systems indicator */}
        {isSystems && (
          <div className="absolute -top-1 inset-x-0 flex justify-center">
            <span className="text-[10px] bg-muted-foreground text-background px-2 py-0.5 rounded-full">
              Systems Check
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
