'use client';

import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import { getTotalItems, ZONES } from '@/lib/inspection-data';
import { Button } from '@/components/ui/button';
import { ClipboardCheck, ArrowRight, List } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const { startInspection, sessionId, startedAt, getProgress, results } = useInspectionStore();
  
  const hasActiveSession = sessionId && startedAt;
  const progress = getProgress();
  const completedItems = Object.keys(results).length;
  const totalItems = getTotalItems();
  
  const handleStart = () => {
    startInspection('Tom Johnson', 'ANL RV Sales', '');
    router.push('/inspect');
  };
  
  const handleContinue = () => {
    router.push('/inspect');
  };
  
  const handleViewChecklist = () => {
    router.push('/checklist');
  };
  
  const handleViewReport = () => {
    router.push('/report');
  };

  return (
    <main className="min-h-screen flex flex-col px-4 py-6 pb-safe">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-foreground mb-4">
          <ClipboardCheck className="w-7 h-7 text-background" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">G3970 Inspector</h1>
        <p className="text-sm text-muted-foreground mt-1">2026 Brinkley Model G</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="border rounded-lg p-3">
          <p className="text-2xl font-semibold">{ZONES.length}</p>
          <p className="text-xs text-muted-foreground">Zones</p>
        </div>
        <div className="border rounded-lg p-3">
          <p className="text-2xl font-semibold">{totalItems}</p>
          <p className="text-xs text-muted-foreground">Checkpoints</p>
        </div>
      </div>

      {/* Your Config */}
      <div className="border rounded-lg p-3 mb-6">
        <p className="text-xs text-muted-foreground mb-2">Configuration</p>
        <div className="flex flex-wrap gap-1.5">
          {['Queen Master', 'Double Queens', 'MORryde IS', 'Slide Toppers', 'Double Pane', 'GEN-Y Hitch'].map((opt) => (
            <span key={opt} className="text-xs border px-2 py-0.5 rounded">{opt}</span>
          ))}
        </div>
      </div>

      {/* Recalls Notice */}
      <div className="border rounded-lg p-3 mb-6">
        <p className="text-xs text-muted-foreground mb-1">Active Recalls</p>
        <p className="text-sm">Solar controller, entry steps</p>
      </div>

      {/* Session Info */}
      <div className="border rounded-lg p-3 mb-6">
        <p className="text-xs text-muted-foreground mb-1">Inspector</p>
        <p className="text-sm font-medium">Tom Johnson</p>
        <p className="text-xs text-muted-foreground mt-2 mb-1">Dealership</p>
        <p className="text-sm font-medium">ANL RV Sales</p>
      </div>

      {/* Active Session Progress */}
      {hasActiveSession && (
        <div className="border rounded-lg p-3 mb-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-muted-foreground">Progress</p>
            <p className="text-xs font-medium">{completedItems}/{totalItems}</p>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-foreground rounded-full transition-all"
              style={{ width: `${(completedItems / totalItems) * 100}%` }}
            />
          </div>
          {(progress.concern > 0 || progress.fail > 0) && (
            <div className="flex gap-3 mt-2 text-xs">
              {progress.concern > 0 && <span>{progress.concern} concerns</span>}
              {progress.fail > 0 && <span>{progress.fail} failures</span>}
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="mt-auto space-y-3">
        {hasActiveSession ? (
          <>
            <Button 
              onClick={handleContinue}
              className="w-full h-14 text-base"
            >
              Continue Inspection
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <div className="flex gap-3">
              <Button 
                variant="outline"
                onClick={handleViewChecklist}
                className="flex-1 h-12"
              >
                <List className="w-4 h-4 mr-2" />
                Checklist
              </Button>
              {completedItems > 0 && (
                <Button 
                  variant="outline"
                  onClick={handleViewReport}
                  className="flex-1 h-12"
                >
                  View Report
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            <Button 
              onClick={handleStart}
              className="w-full h-14 text-base"
            >
              Start Inspection
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button 
              variant="outline"
              onClick={handleViewChecklist}
              className="w-full h-12"
            >
              <List className="w-4 h-4 mr-2" />
              View Full Checklist
            </Button>
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground text-center mt-6">
        Estimated time: 4-6 hours
      </p>
    </main>
  );
}
