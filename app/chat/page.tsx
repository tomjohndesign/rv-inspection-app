'use client';

import { useState, useRef, useEffect } from 'react';
import { 
  Renderer, 
  StateProvider, 
  ActionProvider, 
  VisibilityProvider,
  ValidationProvider,
  useUIStream 
} from '@json-render/react';
import { Menu, Send, Mic, MicOff, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { registry } from '@/lib/inspection-registry';
import { useChatInspectionStore } from '@/lib/chat-inspection-store';
import { ZONES } from '@/lib/inspection-data';
import { ProgressSidebar } from '@/components/chat/progress-sidebar';

// SpeechRecognition types for TypeScript
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  }
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
}

export default function InspectionChatPage() {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string; spec?: unknown }>>([]);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  
  const { 
    sessionId,
    startSession, 
    getOverallProgress,
    confirmRating,
    addPhoto,
    setCurrentContext,
  } = useChatInspectionStore();
  
  // Build items for progress calculation
  const allItems = ZONES.flatMap(z => z.items.map(item => ({ id: item.id, steps: item.steps })));
  const progress = getOverallProgress(allItems);
  
  // JSON Render streaming hook
  const { spec, isStreaming, send } = useUIStream({
    api: '/api/inspection-chat',
    onComplete: (completedSpec) => {
      // Store the completed spec in conversation history
      setConversationHistory(prev => [
        ...prev,
        { role: 'assistant', content: '', spec: completedSpec }
      ]);
    },
  });
  
  // Start session if needed
  useEffect(() => {
    if (!sessionId) {
      startSession();
    }
  }, [sessionId, startSession]);
  
  // Send initial message to start the inspection
  useEffect(() => {
    if (sessionId && conversationHistory.length === 0) {
      const initialMessage = "I'm ready to start the pre-delivery inspection of my 2026 Brinkley G3970. Where should we begin?";
      setConversationHistory([{ role: 'user', content: initialMessage }]);
      send(initialMessage);
    }
  }, [sessionId, conversationHistory.length, send]);
  
  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [spec, conversationHistory]);
  
  // Handle sending a message
  const handleSend = () => {
    if (!inputValue.trim() || isStreaming) return;
    
    const message = inputValue.trim();
    setConversationHistory(prev => [...prev, { role: 'user', content: message }]);
    send(message);
    setInputValue('');
  };
  
  // Action handlers for catalog-defined actions
  const actionHandlers: Record<string, (params: Record<string, unknown>) => void> = {
    takePhoto: (params) => {
      console.log('[v0] takePhoto action:', params);
    },
    
    submitRating: (params) => {
      console.log('[v0] submitRating action:', params);
      const { itemId, rating } = params as { itemId: string; rating: 'good' | 'concern' | 'fail' };
      confirmRating(itemId, 0, rating);
      
      const ratingText = rating === 'good' 
        ? 'Good - it looks fine' 
        : rating === 'concern' 
          ? 'Concern - there might be an issue'
          : 'Fail - there is a definite problem';
      
      setConversationHistory(prev => [...prev, { role: 'user', content: ratingText }]);
      send(ratingText);
    },
    
    submitExplanation: (params) => {
      console.log('[v0] submitExplanation action:', params);
      const { explanation } = params as { itemId: string; explanation: string };
      setConversationHistory(prev => [...prev, { role: 'user', content: explanation }]);
      send(explanation);
    },
    
    navigateTo: (params) => {
      console.log('[v0] navigateTo action:', params);
      const { itemId } = params as { zoneId: string; itemId: string };
      setCurrentContext(itemId, null);
      
      const message = `Let's look at that next.`;
      setConversationHistory(prev => [...prev, { role: 'user', content: message }]);
      send(message);
    },
    
    generateReport: () => {
      console.log('[v0] generateReport action');
      router.push('/chat/report');
    },
  };
  
  // Voice input
  const startListening = () => {
    const SpeechRecognitionConstructor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionConstructor) return;
    
    recognitionRef.current = new SpeechRecognitionConstructor();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    
    recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInputValue(transcript);
    };
    
    recognitionRef.current.start();
    setIsListening(true);
  };
  
  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };
  
  return (
    <div className="flex flex-col h-[100dvh] bg-background">
      {/* Header */}
      <header className="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex items-center justify-between h-14 px-4">
          <button 
            onClick={() => router.push('/')}
            className="h-11 w-11 -ml-2 flex items-center justify-center rounded-lg active:bg-muted"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div className="flex-1 text-center">
            <p className="text-sm font-medium">RV Inspection</p>
            <p className="text-xs text-muted-foreground">
              {progress.completed}/{progress.total} checks
            </p>
          </div>
          
          <button 
            onClick={() => setShowSidebar(true)}
            className="h-11 w-11 -mr-2 flex items-center justify-center rounded-lg active:bg-muted"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>
      
      {/* Messages / Rendered UI */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Conversation history */}
        {conversationHistory.map((msg, idx) => (
          <div key={idx}>
            {msg.role === 'user' ? (
              <div className="flex justify-end">
                <div className="max-w-[85%] bg-foreground text-background rounded-2xl rounded-br-md px-4 py-2">
                  <p className="text-sm">{msg.content}</p>
                </div>
              </div>
            ) : msg.spec ? (
              // Render completed assistant spec
              <div className="max-w-full">
                <StateProvider initialState={{}}>
                  <VisibilityProvider>
                    <ActionProvider handlers={actionHandlers}>
                      <ValidationProvider customFunctions={{}}>
                        <Renderer 
                          spec={msg.spec as never} 
                          registry={registry} 
                          loading={false}
                        />
                      </ValidationProvider>
                    </ActionProvider>
                  </VisibilityProvider>
                </StateProvider>
              </div>
            ) : null}
          </div>
        ))}
        
        {/* Currently streaming spec */}
        {spec && (
          <div className="max-w-full">
            <StateProvider initialState={{}}>
              <VisibilityProvider>
                <ActionProvider handlers={actionHandlers}>
                  <ValidationProvider customFunctions={{}}>
                    <Renderer 
                      spec={spec as never} 
                      registry={registry} 
                      loading={isStreaming}
                    />
                  </ValidationProvider>
                </ActionProvider>
              </VisibilityProvider>
            </StateProvider>
          </div>
        )}
        
        {/* Streaming indicator */}
        {isStreaming && !spec && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
      </div>
      
      {/* Input Area */}
      <div className="flex-shrink-0 border-t bg-background p-4 pb-safe">
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Type a message..."
              rows={1}
              className="w-full min-h-[44px] max-h-32 px-4 py-3 pr-12 rounded-2xl border bg-muted/30 resize-none text-base focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              onClick={isListening ? stopListening : startListening}
              className={cn(
                "absolute right-2 bottom-2 h-8 w-8 rounded-full flex items-center justify-center",
                isListening ? "bg-red-500 text-white" : "text-muted-foreground active:bg-muted"
              )}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>
          
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || isStreaming}
            className="h-11 w-11 rounded-full bg-foreground text-background flex items-center justify-center disabled:opacity-50"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
      
      {/* Progress Sidebar */}
      <ProgressSidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        onJumpToItem={(zoneId, itemId, itemTitle) => {
          setShowSidebar(false);
          setCurrentContext(itemId, null);
          const message = `Let's look at ${itemTitle}.`;
          setConversationHistory(prev => [...prev, { role: 'user', content: message }]);
          send(message);
        }}
      />
    </div>
  );
}
