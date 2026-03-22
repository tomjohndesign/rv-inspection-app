'use client';

import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import { getTotalItemCount, ZONES } from '@/lib/inspection-data';
import { ClipboardCheck, ArrowRight, List, MessageSquare } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const { startInspection, sessionId, startedAt, stepResults } = useInspectionStore();
  
  const hasActiveSession = sessionId && startedAt;
  const totalItems = getTotalItemCount();
  
  // Calculate progress from stepResults
  const allStepResults = Object.values(stepResults);
  const completedSteps = allStepResults.filter(r => r.status !== 'pending').length;
  const concernCount = allStepResults.filter(r => r.status === 'concern').length;
  const failCount = allStepResults.filter(r => r.status === 'fail').length;
  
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
  
  const handleChatInspection = () => {
    router.push('/chat');
  };

  return (
    <main className="min-h-screen flex flex-col pt-safe">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-auto native-scroll px-4 py-6" style={{ paddingBottom: '180px' }}>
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
        {hasActiveSession && completedSteps > 0 && (
          <div className="border rounded-lg p-3 mb-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground">Steps Completed</p>
              <p className="text-xs font-medium">{completedSteps}</p>
            </div>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-foreground rounded-full transition-all"
                style={{ width: `${Math.min((completedSteps / (totalItems * 5)) * 100, 100)}%` }}
              />
            </div>
            {(concernCount > 0 || failCount > 0) && (
              <div className="flex gap-3 mt-2 text-xs">
                {concernCount > 0 && <span>{concernCount} concerns</span>}
                {failCount > 0 && <span>{failCount} failures</span>}
              </div>
            )}
          </div>
        )}
        
        <p className="text-xs text-muted-foreground text-center">
          Estimated time: 4-6 hours
        </p>
      </div>

      {/* Fixed Bottom Action Bar */}
      <div className="bottom-bar px-4 py-3">
        {hasActiveSession ? (
          <>
            <button 
              onClick={handleContinue}
              className="w-full h-14 rounded-lg bg-foreground text-background font-medium flex items-center justify-center gap-2 mb-3 active:opacity-90"
            >
              Continue Inspection
              <ArrowRight className="w-5 h-5" />
            </button>
            <div className="flex gap-3">
              <button 
                onClick={handleViewChecklist}
                className="flex-1 h-12 rounded-lg border flex items-center justify-center gap-2 font-medium active:bg-muted"
              >
                <List className="w-4 h-4" />
                Checklist
              </button>
              {completedSteps > 0 && (
                <button 
                  onClick={handleViewReport}
                  className="flex-1 h-12 rounded-lg border flex items-center justify-center font-medium active:bg-muted"
                >
                  View Report
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <button 
              onClick={handleChatInspection}
              className="w-full h-14 rounded-lg bg-foreground text-background font-medium flex items-center justify-center gap-2 mb-3 active:opacity-90"
            >
              <MessageSquare className="w-5 h-5" />
              AI-Guided Inspection
            </button>
            <div className="flex gap-3">
              <button 
                onClick={handleStart}
                className="flex-1 h-12 rounded-lg border flex items-center justify-center gap-2 font-medium active:bg-muted"
              >
                Step-by-Step
                <ArrowRight className="w-4 h-4" />
              </button>
              <button 
                onClick={handleViewChecklist}
                className="flex-1 h-12 rounded-lg border flex items-center justify-center gap-2 font-medium active:bg-muted"
              >
                <List className="w-4 h-4" />
                Checklist
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
