'use client';

import { useState, useRef, useEffect } from 'react';
import { useInspectionStore } from '@/lib/inspection-store';
import type { InspectionItem, InspectionZone, InspectionStep } from '@/lib/inspection-data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Send, Mic, MicOff, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSwipeBack } from '@/hooks/use-native-navigation';

interface AiAssistantProps {
  item: InspectionItem;
  zone: InspectionZone;
  stepIndex: number;
  currentStep: InspectionStep;
  onClose: () => void;
}

// Simple markdown renderer for AI responses
function renderMarkdown(text: string) {
  // Split into lines and process
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let inList = false;
  
  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="list-disc list-inside space-y-1 my-2">
          {listItems.map((item, i) => (
            <li key={i} className="text-sm">{formatInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
      inList = false;
    }
  };
  
  const formatInline = (text: string) => {
    // Bold
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // Inline code
    text = text.replace(/`(.+?)`/g, '<code class="bg-muted px-1 py-0.5 rounded text-xs">$1</code>');
    return <span dangerouslySetInnerHTML={{ __html: text }} />;
  };
  
  lines.forEach((line, i) => {
    const trimmed = line.trim();
    
    // Bullet points
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      inList = true;
      listItems.push(trimmed.slice(2));
      return;
    }
    
    // Numbered list
    if (/^\d+\.\s/.test(trimmed)) {
      inList = true;
      listItems.push(trimmed.replace(/^\d+\.\s/, ''));
      return;
    }
    
    flushList();
    
    // Headers
    if (trimmed.startsWith('### ')) {
      elements.push(<h4 key={i} className="font-semibold text-sm mt-3 mb-1">{trimmed.slice(4)}</h4>);
      return;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(<h3 key={i} className="font-semibold mt-3 mb-1">{trimmed.slice(3)}</h3>);
      return;
    }
    if (trimmed.startsWith('# ')) {
      elements.push(<h2 key={i} className="font-bold mt-3 mb-1">{trimmed.slice(2)}</h2>);
      return;
    }
    
    // Empty line
    if (!trimmed) {
      elements.push(<div key={i} className="h-2" />);
      return;
    }
    
    // Regular paragraph
    elements.push(<p key={i} className="text-sm leading-relaxed">{formatInline(trimmed)}</p>);
  });
  
  flushList();
  
  return <div className="space-y-1">{elements}</div>;
}

export function AiAssistant({ item, zone, stepIndex, currentStep, onClose }: AiAssistantProps) {
  const { globalAiHistory, addGlobalAiMessage, stepResults, stepMedia, getStepKey } = useInspectionStore();
  const stepKey = getStepKey(item.id, stepIndex);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  
  // Enable swipe from left edge to close
  useSwipeBack(onClose);
  
  const currentResult = stepResults[stepKey];
  const currentMedia = stepMedia[stepKey] || [];
  
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as typeof window & { 
        SpeechRecognition?: typeof window.SpeechRecognition;
        webkitSpeechRecognition?: typeof window.SpeechRecognition;
      }).SpeechRecognition || (window as typeof window & { 
        webkitSpeechRecognition?: typeof window.SpeechRecognition;
      }).webkitSpeechRecognition;
      
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        
        recognition.onresult = (event: SpeechRecognitionEvent) => {
          const transcript = event.results[0][0].transcript;
          setInput(transcript);
          setIsListening(false);
        };
        
        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
        
        recognitionRef.current = recognition;
      }
    }
    
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore errors from already-stopped recognition
      }
    };
  }, []);
  
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [globalAiHistory]);
  
  const toggleListening = () => {
    if (!recognitionRef.current) return;
    
    try {
      if (isListening) {
        recognitionRef.current.stop();
        setIsListening(false);
      } else {
        recognitionRef.current.start();
        setIsListening(true);
      }
    } catch {
      setIsListening(false);
    }
  };
  
  const handleSend = async (messageOverride?: string) => {
    const message = messageOverride || input.trim();
    if (!message || isLoading) return;
    
    setInput('');
    addGlobalAiMessage('user', message, item.id, item.title);
    setIsLoading(true);
    
    try {
      const response = await fetch('/api/ai-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          context: {
            item: {
              id: item.id,
              title: item.title,
              description: item.description,
              guidance: item.guidance,
              knownIssue: item.knownIssue,
              checkPoints: item.checkPoints,
            },
            zone: {
              id: zone.id,
              name: zone.name,
            },
          stepIndex,
          stepInstruction: currentStep.instruction,
          stepExpectedResult: currentStep.expectedResult,
          status: currentResult?.status,
          hasPhotos: currentMedia.filter(m => m.type === 'photo').length,
          hasVideos: currentMedia.filter(m => m.type === 'video').length,
            conversationHistory: globalAiHistory,
          },
        }),
      });
      
      if (!response.ok) throw new Error('Failed to get AI response');
      
      const data = await response.json();
      addGlobalAiMessage('assistant', data.response, item.id, item.title);
    } catch {
      addGlobalAiMessage('assistant', 'Sorry, I encountered an error. Please try again.', item.id, item.title);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  
  const suggestedPrompts = [
    "What should I photograph?",
    "How do I test this?",
    "Draft warranty language",
  ];
  
  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-2 py-2 pt-safe border-b">
        <button 
          onClick={onClose}
          className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
          aria-label="Close"
        >
          <X className="w-6 h-6" />
        </button>
        
        <div className="text-center flex-1">
          <p className="font-semibold">AI Assistant</p>
        </div>
        
        <div className="w-11" />
      </div>
      
      {/* Context Banner */}
      <div className="px-4 py-2 bg-muted border-b">
        <p className="text-xs text-muted-foreground">
          Current: <span className="text-foreground">{item.title}</span>
        </p>
      </div>
      
      {/* Messages */}
      <div className="flex-1 overflow-auto native-scroll p-4" ref={scrollRef}>
        {globalAiHistory.length === 0 && !isLoading && (
          <div className="py-8">
            <p className="text-sm text-muted-foreground text-center mb-4">
              Ask about this inspection item
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {suggestedPrompts.map((prompt, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  onClick={() => handleSend(prompt)}
                  className="text-xs"
                >
                  {prompt}
                </Button>
              ))}
            </div>
          </div>
        )}
        
        <div className="space-y-4">
          {globalAiHistory.map((msg, idx) => (
            <div key={idx}>
              {/* Item context label for messages from different items */}
              {msg.itemTitle && (idx === 0 || globalAiHistory[idx - 1]?.itemId !== msg.itemId) && (
                <p className="text-xs text-muted-foreground mb-1 px-1">
                  {msg.itemTitle}
                </p>
              )}
              <div
                className={cn(
                  "flex",
                  msg.role === 'user' ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-xl px-4 py-3",
                    msg.role === 'user'
                      ? "bg-foreground text-background"
                      : "bg-muted"
                  )}
                >
                  {msg.role === 'assistant' ? (
                    renderMarkdown(msg.content)
                  ) : (
                    <p className="text-sm">{msg.content}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-xl px-4 py-3">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Input */}
      <div className="p-4 pb-safe border-t flex gap-2">
        <Button
          variant={isListening ? "default" : "outline"}
          size="icon"
          onClick={toggleListening}
          className="h-12 w-12 flex-shrink-0"
          disabled={!recognitionRef.current}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </Button>
        
        <Input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question..."
          className="h-12 text-base"
        />
        
        <Button
          onClick={() => handleSend()}
          disabled={!input.trim() || isLoading}
          className="h-12 w-12 flex-shrink-0"
        >
          <Send className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}
