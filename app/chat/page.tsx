'use client';

import { useEffect, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, UIMessage } from 'ai';
import { Menu, Send, Mic, MicOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useChatInspectionStore } from '@/lib/chat-inspection-store';
import { getAllItemsFlat } from '@/lib/inspection-data';
import { 
  PhotoRequest, 
  RatingRequest, 
  ExplanationRequest, 
  SuggestNextArea,
  ProgressDisplay 
} from '@/components/chat/tool-components';
import { ProgressSidebar } from '@/components/chat/progress-sidebar';

// Helper to get text from message parts
function getMessageText(message: UIMessage): string {
  if (!message.parts) return '';
  return message.parts
    .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
    .map(p => p.text)
    .join('');
}

export default function InspectionChatPage() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  
  const { 
    sessionId,
    startSession, 
    getOverallProgress,
    confirmRating,
    addPhoto,
    setCurrentContext,
  } = useChatInspectionStore();
  
  const allItems = getAllItemsFlat();
  const progress = getOverallProgress(allItems);
  
  const { messages, sendMessage, status, setMessages } = useChat({
    transport: new DefaultChatTransport({ api: '/api/inspection-chat' }),
  });
  
  // Start session if needed
  useEffect(() => {
    if (!sessionId) {
      startSession();
    }
  }, [sessionId, startSession]);
  
  // Send initial message to start the inspection
  useEffect(() => {
    if (sessionId && messages.length === 0) {
      sendMessage({ 
        text: "I'm ready to start the pre-delivery inspection of my 2026 Brinkley G3970. Where should we begin?" 
      });
    }
  }, [sessionId, messages.length, sendMessage]);
  
  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);
  
  const isStreaming = status === 'streaming';
  
  // Handle sending a message
  const handleSend = () => {
    if (!inputValue.trim() || isStreaming) return;
    sendMessage({ text: inputValue.trim() });
    setInputValue('');
  };
  
  // Handle photo capture from tool
  const handlePhotoCapture = (dataUrl: string, itemId?: string | null) => {
    // Add photo to store
    addPhoto({ dataUrl, itemId: itemId || undefined });
    
    // Send as message with image
    sendMessage({
      text: 'Here is the photo',
      attachments: [{
        contentType: 'image/jpeg',
        data: dataUrl,
      }],
    });
  };
  
  // Handle rating from tool
  const handleRating = (
    itemId: string, 
    rating: 'good' | 'concern' | 'fail',
    messageIndex: number
  ) => {
    // For now, use step 0 - we'll refine this
    confirmRating(itemId, 0, rating);
    
    // Send rating as message
    const ratingText = rating === 'good' ? 'Good - looks fine' 
      : rating === 'concern' ? 'Concern - there might be an issue'
      : 'Fail - there is a problem';
    
    sendMessage({ text: ratingText });
  };
  
  // Handle explanation submission
  const handleExplanation = (explanation: string) => {
    sendMessage({ text: explanation });
  };
  
  // Handle suggestion selection
  const handleSuggestionSelect = (suggestion: { zoneId: string; itemTitle?: string | null }) => {
    setCurrentContext(suggestion.zoneId, null);
    sendMessage({ 
      text: `Let's inspect ${suggestion.itemTitle || 'that area'} next.` 
    });
  };
  
  // Voice input
  const startListening = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) return;
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    
    recognitionRef.current.onresult = (event) => {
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
  
  // Find the most recent rating tool to allow changing
  const findRecentRatingToolIndex = () => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i];
      if (msg.role === 'assistant' && msg.parts) {
        for (const part of msg.parts) {
          if (part.type === 'tool-invocation' && part.toolInvocation.toolName === 'rateStep') {
            return i;
          }
        }
      }
    }
    return -1;
  };
  
  const recentRatingIndex = findRecentRatingToolIndex();
  
  return (
    <div className="flex flex-col h-[100dvh] bg-background">
      {/* Header */}
      <header className="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex items-center justify-between h-14 px-4">
          <button 
            onClick={() => setShowSidebar(true)}
            className="h-11 w-11 -ml-2 flex items-center justify-center rounded-lg active:bg-muted"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="flex-1 text-center">
            <p className="text-sm font-medium">RV Inspection</p>
            <p className="text-xs text-muted-foreground">
              {progress.completed}/{progress.total} checks
            </p>
          </div>
          
          <button 
            className="h-11 w-11 -mr-2 flex items-center justify-center rounded-lg active:bg-muted"
            onClick={() => {/* TODO: Show progress details */}}
          >
            <div className="relative w-8 h-8">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18" cy="18" r="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="text-muted"
                />
                <circle
                  cx="18" cy="18" r="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeDasharray={`${(progress.completed / Math.max(progress.total, 1)) * 100}, 100`}
                  className="text-foreground"
                />
              </svg>
            </div>
          </button>
        </div>
      </header>
      
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, messageIndex) => (
          <div key={message.id}>
            {message.role === 'user' ? (
              // User message
              <div className="flex justify-end">
                <div className="max-w-[85%] bg-foreground text-background rounded-2xl rounded-br-md px-4 py-2">
                  <p className="text-sm">{getMessageText(message)}</p>
                </div>
              </div>
            ) : (
              // Assistant message with tool invocations
              <div className="space-y-3">
                {message.parts?.map((part, partIndex) => {
                  if (part.type === 'text' && part.text) {
                    return (
                      <div key={partIndex} className="max-w-[85%]">
                        <div className="bg-muted/50 rounded-2xl rounded-bl-md px-4 py-2">
                          <p className="text-sm whitespace-pre-wrap">{part.text}</p>
                        </div>
                      </div>
                    );
                  }
                  
                  if (part.type === 'tool-invocation') {
                    const { toolName, toolInvocation } = part;
                    const args = toolInvocation.input as Record<string, unknown>;
                    const isRecent = messageIndex === recentRatingIndex;
                    const isLastMessage = messageIndex === messages.length - 1;
                    
                    switch (toolName) {
                      case 'requestPhoto':
                        return (
                          <div key={partIndex} className="max-w-full">
                            <PhotoRequest
                              area={args.area as string}
                              guidance={args.guidance as string}
                              onPhotoTaken={(dataUrl) => handlePhotoCapture(dataUrl, args.itemId as string | null)}
                              disabled={!isLastMessage}
                            />
                          </div>
                        );
                      
                      case 'rateStep':
                        return (
                          <div key={partIndex} className="max-w-full">
                            <RatingRequest
                              itemId={args.itemId as string}
                              itemTitle={args.itemTitle as string}
                              question={args.question as string}
                              context={args.context as string | null}
                              onRate={(rating) => handleRating(args.itemId as string, rating, messageIndex)}
                              isRecent={isRecent}
                              disabled={!isLastMessage && !isRecent}
                            />
                          </div>
                        );
                      
                      case 'requestExplanation':
                        return (
                          <div key={partIndex} className="max-w-full">
                            <ExplanationRequest
                              prompt={args.prompt as string}
                              rating={args.rating as 'concern' | 'fail'}
                              onSubmit={handleExplanation}
                              disabled={!isLastMessage}
                            />
                          </div>
                        );
                      
                      case 'suggestNextArea':
                        return (
                          <div key={partIndex} className="max-w-full">
                            <SuggestNextArea
                              suggestions={args.suggestions as Array<{
                                zoneId: string;
                                zoneName: string;
                                itemId?: string | null;
                                itemTitle?: string | null;
                                reason: string;
                              }>}
                              currentAreaComplete={args.currentAreaComplete as boolean}
                              onSelect={handleSuggestionSelect}
                              disabled={!isLastMessage}
                            />
                          </div>
                        );
                      
                      case 'showInspectionProgress':
                        return (
                          <div key={partIndex} className="max-w-full">
                            <ProgressDisplay
                              message={args.message as string}
                              progress={progress}
                            />
                          </div>
                        );
                      
                      default:
                        return null;
                    }
                  }
                  
                  return null;
                })}
              </div>
            )}
          </div>
        ))}
        
        {/* Streaming indicator */}
        {isStreaming && (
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
          setCurrentContext(itemId, null);
          sendMessage({ text: `Let's look at ${itemTitle} in the ${zoneId} area.` });
        }}
      />
    </div>
  );
}
