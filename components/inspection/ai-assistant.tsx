'use client';

import { useState, useRef, useEffect } from 'react';
import { useInspectionStore } from '@/lib/inspection-store';
import type { InspectionItem, InspectionZone } from '@/lib/inspection-data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { X, Send, Mic, MicOff, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AiAssistantProps {
  item: InspectionItem;
  zone: InspectionZone;
  onClose: () => void;
}

export function AiAssistant({ item, zone, onClose }: AiAssistantProps) {
  const { aiConversations, addAiMessage, results, media } = useInspectionStore();
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  
  const conversation = aiConversations[item.id] || [];
  const currentResult = results[item.id];
  const itemMedia = media[item.id] || [];
  
  useEffect(() => {
    // Initialize speech recognition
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
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);
  
  useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversation]);
  
  useEffect(() => {
    // Auto-start with context if no conversation yet
    if (conversation.length === 0 && currentResult?.status) {
      const autoMessage = currentResult.status === 'fail' 
        ? `I found an issue with "${item.title}". What should I document or check further?`
        : `I have a concern about "${item.title}". Can you help me understand what to look for?`;
      
      handleSend(autoMessage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const toggleListening = () => {
    if (!recognitionRef.current) return;
    
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };
  
  const handleSend = async (messageOverride?: string) => {
    const message = messageOverride || input.trim();
    if (!message || isLoading) return;
    
    setInput('');
    addAiMessage(item.id, 'user', message);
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
            status: currentResult?.status,
            notes: currentResult?.notes,
            hasPhotos: itemMedia.filter(m => m.type === 'photo').length,
            hasVideos: itemMedia.filter(m => m.type === 'video').length,
            conversationHistory: conversation,
          },
        }),
      });
      
      if (!response.ok) throw new Error('Failed to get AI response');
      
      const data = await response.json();
      addAiMessage(item.id, 'assistant', data.response);
    } catch (error) {
      addAiMessage(item.id, 'assistant', 'Sorry, I encountered an error. Please try again.');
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
    "How do I test this properly?",
    "What causes this issue?",
    "Draft warranty language",
  ];
  
  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 pt-safe border-b">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onClose}
          className="touch-target"
        >
          <X className="w-6 h-6" />
        </Button>
        
        <div className="text-center">
          <p className="font-medium text-sm">AI Assistant</p>
          <p className="text-xs text-muted-foreground">{item.title}</p>
        </div>
        
        <div className="w-10" />
      </div>
      
      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        {conversation.length === 0 && !isLoading && (
          <div className="text-center py-8">
            <p className="text-muted-foreground text-sm mb-4">
              Ask me anything about inspecting this item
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
          {conversation.map((msg, idx) => (
            <div
              key={idx}
              className={cn(
                "flex",
                msg.role === 'user' ? "justify-end" : "justify-start"
              )}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-3",
                  msg.role === 'user'
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-muted rounded-bl-sm"
                )}
              >
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-3">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
      
      {/* Suggested Actions */}
      {conversation.length > 0 && !isLoading && (
        <div className="px-4 py-2 border-t flex gap-2 overflow-x-auto">
          {suggestedPrompts.map((prompt, idx) => (
            <Button
              key={idx}
              variant="outline"
              size="sm"
              onClick={() => handleSend(prompt)}
              className="text-xs whitespace-nowrap flex-shrink-0"
            >
              {prompt}
            </Button>
          ))}
        </div>
      )}
      
      {/* Input */}
      <div className="p-4 pb-safe border-t flex gap-2">
        <Button
          variant={isListening ? "destructive" : "outline"}
          size="icon"
          onClick={toggleListening}
          className="h-12 w-12 touch-target flex-shrink-0"
          disabled={!recognitionRef.current}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </Button>
        
        <Input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about this inspection item..."
          className="h-12 text-base"
        />
        
        <Button
          onClick={() => handleSend()}
          disabled={!input.trim() || isLoading}
          className="h-12 w-12 touch-target flex-shrink-0"
        >
          <Send className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}
