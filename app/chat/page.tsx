'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Menu, Send, Mic, MicOff, ArrowLeft, RefreshCw, AlertCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useChatInspectionStore } from '@/lib/chat-inspection-store';
import { ZONES } from '@/lib/inspection-data';
import { ProgressSidebar } from '@/components/chat/progress-sidebar';

// Constants
const REQUEST_TIMEOUT = 30000; // 30 seconds
const MAX_MESSAGE_LENGTH = 2000;
const MAX_RETRIES = 2;

// SpeechRecognition types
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
  onerror: ((event: Event) => void) | null;
  start: () => void;
  stop: () => void;
}

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  status?: 'sending' | 'streaming' | 'complete' | 'error';
  error?: string;
  retryCount?: number;
}

// Sanitize user input to prevent prompt injection
function sanitizeInput(input: string): string {
  // Remove potential injection patterns
  let sanitized = input
    // Remove system prompt override attempts
    .replace(/system\s*:/gi, '')
    .replace(/assistant\s*:/gi, '')
    .replace(/\[INST\]/gi, '')
    .replace(/\[\/INST\]/gi, '')
    .replace(/<<SYS>>/gi, '')
    .replace(/<<\/SYS>>/gi, '')
    // Remove markdown code fence attempts to inject JSON
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    // Limit consecutive special characters
    .replace(/([!@#$%^&*()_+=\[\]{}|\\:";'<>?,./~`-])\1{4,}/g, '$1$1$1');
  
  // Truncate to max length
  if (sanitized.length > MAX_MESSAGE_LENGTH) {
    sanitized = sanitized.substring(0, MAX_MESSAGE_LENGTH);
  }
  
  return sanitized.trim();
}

// Validate that message is appropriate
function validateMessage(message: string): { valid: boolean; error?: string } {
  if (!message || message.trim().length === 0) {
    return { valid: false, error: 'Message cannot be empty' };
  }
  
  if (message.trim().length < 2) {
    return { valid: false, error: 'Message too short' };
  }
  
  if (message.length > MAX_MESSAGE_LENGTH) {
    return { valid: false, error: `Message exceeds ${MAX_MESSAGE_LENGTH} characters` };
  }
  
  return { valid: true };
}

export default function InspectionChatPage() {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  
  const { 
    sessionId,
    startSession, 
    getOverallProgress,
    setCurrentContext,
  } = useChatInspectionStore();
  
  // Build items for progress calculation
  const allItems = ZONES.flatMap(z => z.items.map(item => ({ id: item.id, steps: item.steps })));
  const progress = getOverallProgress(allItems);
  
  // Generate unique message ID
  const generateId = () => `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  
  // Start session if needed
  useEffect(() => {
    if (!sessionId) {
      startSession();
    }
  }, [sessionId, startSession]);
  
  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      recognitionRef.current?.stop();
    };
  }, []);
  
  // Send message to API with timeout and retry logic
  const sendToAPI = useCallback(async (
    userMessage: string, 
    conversationHistory: Message[],
    retryCount = 0
  ): Promise<void> => {
    // Abort any existing request
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();
    
    const timeoutId = setTimeout(() => {
      abortControllerRef.current?.abort();
    }, REQUEST_TIMEOUT);
    
    try {
      setIsStreaming(true);
      setStreamingContent('');
      setConnectionError(null);
      
      const response = await fetch('/api/inspection-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            ...conversationHistory
              .filter(m => m.status === 'complete')
              .map(m => ({ role: m.role, content: m.content })),
            { role: 'user', content: userMessage }
          ]
        }),
        signal: abortControllerRef.current.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }
      
      if (!response.body) {
        throw new Error('No response body');
      }
      
      // Stream the response
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        fullContent += chunk;
        setStreamingContent(fullContent);
      }
      
      // Add completed assistant message
      const assistantMessage: Message = {
        id: generateId(),
        role: 'assistant',
        content: fullContent,
        timestamp: Date.now(),
        status: 'complete',
      };
      
      setMessages(prev => [...prev, assistantMessage]);
      setStreamingContent('');
      
    } catch (error) {
      clearTimeout(timeoutId);
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const isAborted = error instanceof Error && error.name === 'AbortError';
      const isTimeout = isAborted && !abortControllerRef.current?.signal.aborted;
      
      if (isTimeout && retryCount < MAX_RETRIES) {
        // Auto-retry on timeout
        setConnectionError(`Request timed out. Retrying... (${retryCount + 1}/${MAX_RETRIES})`);
        await sendToAPI(userMessage, conversationHistory, retryCount + 1);
        return;
      }
      
      // Update the last user message to show error state
      setMessages(prev => {
        const updated = [...prev];
        const lastUserIdx = updated.findLastIndex(m => m.role === 'user');
        if (lastUserIdx !== -1) {
          updated[lastUserIdx] = {
            ...updated[lastUserIdx],
            status: 'error',
            error: isTimeout ? 'Request timed out' : errorMessage,
            retryCount,
          };
        }
        return updated;
      });
      
      setConnectionError(
        isTimeout 
          ? 'Connection timed out. Please check your internet and try again.'
          : `Failed to get response: ${errorMessage}`
      );
      
    } finally {
      setIsStreaming(false);
    }
  }, []);
  
  // Handle sending a message
  const handleSend = useCallback(() => {
    setInputError(null);
    
    // Validate input
    const sanitized = sanitizeInput(inputValue);
    const validation = validateMessage(sanitized);
    
    if (!validation.valid) {
      setInputError(validation.error || 'Invalid message');
      return;
    }
    
    if (isStreaming) {
      setInputError('Please wait for the current response');
      return;
    }
    
    // Add user message
    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: sanitized,
      timestamp: Date.now(),
      status: 'sending',
    };
    
    setMessages(prev => {
      const updated = [...prev, userMessage];
      // Mark as complete immediately for history purposes
      updated[updated.length - 1].status = 'complete';
      return updated;
    });
    
    setInputValue('');
    
    // Send to API
    sendToAPI(sanitized, messages);
  }, [inputValue, isStreaming, messages, sendToAPI]);
  
  // Retry failed message
  const handleRetry = useCallback((messageId: string) => {
    const messageToRetry = messages.find(m => m.id === messageId);
    if (!messageToRetry || messageToRetry.role !== 'user') return;
    
    // Remove the failed message and re-add it
    setMessages(prev => prev.filter(m => m.id !== messageId));
    
    const retryMessage: Message = {
      ...messageToRetry,
      id: generateId(),
      timestamp: Date.now(),
      status: 'complete',
      error: undefined,
      retryCount: undefined,
    };
    
    setMessages(prev => [...prev, retryMessage]);
    sendToAPI(retryMessage.content, messages.filter(m => m.id !== messageId));
  }, [messages, sendToAPI]);
  
  // Cancel current request
  const handleCancel = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setStreamingContent('');
  }, []);
  
  // Send initial greeting
  useEffect(() => {
    if (sessionId && messages.length === 0) {
      const initialMessage = "I'm ready to start the pre-delivery inspection of my 2026 Brinkley G3970. Where should we begin?";
      
      const userMsg: Message = {
        id: generateId(),
        role: 'user',
        content: initialMessage,
        timestamp: Date.now(),
        status: 'complete',
      };
      
      setMessages([userMsg]);
      sendToAPI(initialMessage, []);
    }
  }, [sessionId, messages.length, sendToAPI]);
  
  // Voice input
  const startListening = () => {
    const SpeechRecognitionConstructor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionConstructor) {
      setInputError('Voice input not supported in this browser');
      return;
    }
    
    recognitionRef.current = new SpeechRecognitionConstructor();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    
    recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInputValue(transcript);
      setInputError(null);
    };
    
    recognitionRef.current.onerror = () => {
      setIsListening(false);
      setInputError('Voice recognition error. Please try again.');
    };
    
    recognitionRef.current.start();
    setIsListening(true);
  };
  
  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };
  
  // Render message content (parse SpecStream JSONL or show as text)
  const renderAssistantContent = (content: string) => {
    // For now, show as formatted text since JSON Render streaming needs more work
    // The API returns SpecStream JSONL which we need to parse
    try {
      const lines = content.trim().split('\n').filter(l => l.trim());
      const elements: Record<string, { type: string; props: Record<string, unknown>; children?: string[] }> = {};
      let rootId = '';
      
      for (const line of lines) {
        const patch = JSON.parse(line);
        if (patch.path === '/root') {
          rootId = patch.value;
        } else if (patch.path.startsWith('/elements/')) {
          const elementId = patch.path.replace('/elements/', '');
          elements[elementId] = patch.value;
        }
      }
      
      // Simple recursive renderer
      const renderElement = (id: string): React.ReactNode => {
        const el = elements[id];
        if (!el) return null;
        
        const children = el.children?.map(childId => renderElement(childId));
        
        switch (el.type) {
          case 'Stack':
            return (
              <div key={id} className={cn(
                "flex",
                el.props.direction === 'row' ? 'flex-row' : 'flex-col',
                el.props.gap === 'sm' && 'gap-2',
                el.props.gap === 'md' && 'gap-4',
                el.props.gap === 'lg' && 'gap-6',
              )}>
                {children}
              </div>
            );
          case 'Heading':
            const HeadingTag = (el.props.level as 'h1' | 'h2' | 'h3' | 'h4') || 'h2';
            return (
              <HeadingTag key={id} className={cn(
                "font-semibold",
                HeadingTag === 'h1' && 'text-2xl',
                HeadingTag === 'h2' && 'text-xl',
                HeadingTag === 'h3' && 'text-lg',
              )}>
                {el.props.text as string}
              </HeadingTag>
            );
          case 'Text':
            return <p key={id} className="text-sm">{el.props.text as string}</p>;
          case 'PhotoRequest':
            return (
              <div key={id} className="rounded-lg border p-4 bg-muted/30">
                <p className="font-medium mb-2">{el.props.prompt as string}</p>
                {el.props.tips && (
                  <ul className="text-xs text-muted-foreground space-y-1 mb-3">
                    {(el.props.tips as string[]).map((tip, i) => (
                      <li key={i}>- {tip}</li>
                    ))}
                  </ul>
                )}
                <button className="h-11 px-4 rounded-lg bg-foreground text-background text-sm font-medium">
                  Take Photo
                </button>
              </div>
            );
          case 'RatingButtons':
            return (
              <div key={id} className="flex gap-2">
                <button className="flex-1 h-12 rounded-lg border bg-green-500/10 text-green-700 font-medium">Good</button>
                <button className="flex-1 h-12 rounded-lg border bg-amber-500/10 text-amber-700 font-medium">Concern</button>
                <button className="flex-1 h-12 rounded-lg border bg-red-500/10 text-red-700 font-medium">Fail</button>
              </div>
            );
          case 'NavigationSuggestion':
            return (
              <div key={id} className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground mb-3">{el.props.message as string}</p>
                <div className="flex flex-wrap gap-2">
                  {(el.props.options as Array<{ title: string }>)?.map((opt, i) => (
                    <button key={i} className="h-10 px-4 rounded-full border text-sm font-medium active:bg-muted">
                      {opt.title}
                    </button>
                  ))}
                </div>
              </div>
            );
          default:
            return <div key={id}>{children}</div>;
        }
      };
      
      if (rootId && elements[rootId]) {
        return renderElement(rootId);
      }
    } catch {
      // If parsing fails, show as plain text
    }
    
    // Fallback to plain text display
    return <p className="text-sm whitespace-pre-wrap">{content}</p>;
  };
  
  return (
    <div className="flex flex-col h-[100dvh] bg-background">
      {/* Header */}
      <header className="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex items-center justify-between h-14 px-4">
          <button 
            onClick={() => router.push('/')}
            className="h-11 w-11 -ml-2 flex items-center justify-center rounded-lg active:bg-muted"
            aria-label="Go back"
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
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>
      
      {/* Connection Error Banner */}
      {connectionError && (
        <div className="flex-shrink-0 bg-destructive/10 border-b border-destructive/20 px-4 py-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-destructive">{connectionError}</p>
            </div>
            <button 
              onClick={() => setConnectionError(null)}
              className="text-xs text-destructive underline flex-shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id}>
            {msg.role === 'user' ? (
              <div className="flex justify-end">
                <div className={cn(
                  "max-w-[85%] rounded-2xl rounded-br-md px-4 py-2",
                  msg.status === 'error' 
                    ? "bg-destructive/10 border border-destructive/20" 
                    : "bg-foreground text-background"
                )}>
                  <p className={cn("text-sm", msg.status === 'error' && "text-foreground")}>{msg.content}</p>
                  {msg.status === 'error' && (
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-destructive/20">
                      <p className="text-xs text-destructive flex-1">{msg.error}</p>
                      <button 
                        onClick={() => handleRetry(msg.id)}
                        className="text-xs text-destructive underline flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Retry
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : msg.role === 'assistant' ? (
              <div className="max-w-full">
                {renderAssistantContent(msg.content)}
              </div>
            ) : null}
          </div>
        ))}
        
        {/* Streaming content */}
        {isStreaming && streamingContent && (
          <div className="max-w-full">
            {renderAssistantContent(streamingContent)}
          </div>
        )}
        
        {/* Loading indicator */}
        {isStreaming && !streamingContent && (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/30">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Thinking...</p>
            </div>
            <button 
              onClick={handleCancel}
              className="text-xs text-muted-foreground underline"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
      
      {/* Input Area */}
      <div className="flex-shrink-0 border-t bg-background p-4 pb-safe">
        {/* Input Error */}
        {inputError && (
          <div className="mb-2 px-3 py-2 rounded-lg bg-destructive/10 text-destructive text-xs">
            {inputError}
          </div>
        )}
        
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                setInputError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={isStreaming ? "Waiting for response..." : "Type a message..."}
              disabled={isStreaming}
              rows={1}
              maxLength={MAX_MESSAGE_LENGTH}
              className={cn(
                "w-full min-h-[44px] max-h-32 px-4 py-3 pr-12 rounded-2xl border bg-muted/30 resize-none text-base focus:outline-none focus:ring-2 focus:ring-ring",
                isStreaming && "opacity-50 cursor-not-allowed"
              )}
            />
            <button
              onClick={isListening ? stopListening : startListening}
              disabled={isStreaming}
              className={cn(
                "absolute right-2 bottom-2 h-8 w-8 rounded-full flex items-center justify-center",
                isListening ? "bg-red-500 text-white" : "text-muted-foreground active:bg-muted",
                isStreaming && "opacity-50 cursor-not-allowed"
              )}
              aria-label={isListening ? "Stop listening" : "Start voice input"}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>
          
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || isStreaming}
            className="h-11 w-11 rounded-full bg-foreground text-background flex items-center justify-center disabled:opacity-50"
            aria-label="Send message"
          >
            {isStreaming ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
        
        {/* Character count when near limit */}
        {inputValue.length > MAX_MESSAGE_LENGTH * 0.8 && (
          <p className={cn(
            "text-xs mt-1 text-right",
            inputValue.length > MAX_MESSAGE_LENGTH ? "text-destructive" : "text-muted-foreground"
          )}>
            {inputValue.length}/{MAX_MESSAGE_LENGTH}
          </p>
        )}
      </div>
      
      {/* Progress Sidebar */}
      <ProgressSidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        onJumpToItem={(zoneId, itemId, itemTitle) => {
          setShowSidebar(false);
          setCurrentContext(itemId, null);
          const message = `Let's look at ${itemTitle}.`;
          
          const userMsg: Message = {
            id: generateId(),
            role: 'user',
            content: message,
            timestamp: Date.now(),
            status: 'complete',
          };
          
          setMessages(prev => [...prev, userMsg]);
          sendToAPI(message, messages);
        }}
      />
    </div>
  );
}
