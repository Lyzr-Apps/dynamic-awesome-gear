'use client';

import { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Menu, MessageSquarePlus, Settings, Send, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
}

const SUGGESTED_PROMPTS = [
  'How can I learn something new today?',
  'Tell me about your capabilities',
  'What can you help me with?',
  'Help me brainstorm ideas'
];

export default function ChatApp() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [sessionId, setSessionId] = useState<string>('');

  // Initialize session ID
  useEffect(() => {
    const id = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setSessionId(id);
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [messages]);

  const currentConversation = conversations.find(c => c.id === currentConversationId);

  const generateConversationTitle = (firstMessage: string) => {
    const truncated = firstMessage.slice(0, 30);
    return truncated.length < firstMessage.length ? truncated + '...' : truncated;
  };

  const createNewChat = () => {
    const newId = `conv-${Date.now()}`;
    setConversations(prev => [...prev, {
      id: newId,
      title: 'New Conversation',
      messages: [],
      createdAt: new Date()
    }]);
    setCurrentConversationId(newId);
    setMessages([]);
    setInputValue('');
  };

  const deleteConversation = (id: string) => {
    setConversations(prev => prev.filter(c => c.id !== id));
    if (currentConversationId === id) {
      setCurrentConversationId(null);
      setMessages([]);
    }
  };

  const selectConversation = (id: string) => {
    setCurrentConversationId(id);
    const conv = conversations.find(c => c.id === id);
    if (conv) {
      setMessages(conv.messages);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading || !sessionId) return;

    // Ensure we have a current conversation
    if (!currentConversationId) {
      createNewChat();
      return;
    }

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: inputValue,
      timestamp: new Date()
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          agent_id: '6939661ca7a2106e9680cff8',
          session_id: sessionId
        })
      });

      const data = await response.json();

      const assistantMessage: Message = {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: data.response ?? data.raw_response ?? 'No response received',
        timestamp: new Date()
      };

      const finalMessages = [...updatedMessages, assistantMessage];
      setMessages(finalMessages);

      // Update conversation
      setConversations(prev => prev.map(conv => {
        if (conv.id === currentConversationId) {
          const updatedTitle = conv.title === 'New Conversation'
            ? generateConversationTitle(userMessage.content)
            : conv.title;
          return {
            ...conv,
            title: updatedTitle,
            messages: finalMessages
          };
        }
        return conv;
      }));
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: 'Sorry, there was an error processing your message. Please try again.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestedPrompt = async (prompt: string) => {
    if (!currentConversationId) {
      createNewChat();
    }
    setInputValue(prompt);
  };

  const clearHistory = () => {
    if (confirm('Are you sure you want to clear all conversations? This cannot be undone.')) {
      setConversations([]);
      setCurrentConversationId(null);
      setMessages([]);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-white">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors lg:hidden"
            aria-label="Toggle sidebar"
          >
            <Menu className="w-5 h-5 text-gray-700" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <MessageSquarePlus className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-semibold text-gray-900">ChatBot</h1>
          </div>
        </div>
        <button
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5 text-gray-700" />
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside
          className={cn(
            'bg-gray-50 border-r border-gray-200 flex flex-col w-64 transition-all duration-200 overflow-hidden',
            !sidebarOpen && 'hidden lg:flex'
          )}
        >
          <div className="p-4 border-b border-gray-200">
            <Button
              onClick={createNewChat}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
            >
              <MessageSquarePlus className="w-4 h-4 mr-2" />
              New Chat
            </Button>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-3 space-y-2">
              {conversations.map(conv => (
                <button
                  key={conv.id}
                  onClick={() => selectConversation(conv.id)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg transition-colors truncate text-sm',
                    currentConversationId === conv.id
                      ? 'bg-blue-100 text-blue-900 font-medium'
                      : 'text-gray-700 hover:bg-gray-200'
                  )}
                  title={conv.title}
                >
                  {conv.title}
                </button>
              ))}
            </div>
          </ScrollArea>

          <div className="p-4 border-t border-gray-200 space-y-2">
            <button
              onClick={clearHistory}
              className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              Clear History
            </button>
          </div>
        </aside>

        {/* Main Chat Area */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {!currentConversationId ? (
            // Welcome State
            <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-6">
                <MessageSquarePlus className="w-6 h-6 text-blue-600" />
              </div>
              <h2 className="text-3xl font-semibold text-gray-900 mb-2">How can I help you today?</h2>
              <p className="text-gray-600 text-center max-w-md mb-8">
                Start a conversation by selecting a topic below or typing your own question
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
                {SUGGESTED_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      const newId = `conv-${Date.now()}`;
                      setConversations(prev => [...prev, {
                        id: newId,
                        title: generateConversationTitle(prompt),
                        messages: [],
                        createdAt: new Date()
                      }]);
                      setCurrentConversationId(newId);
                      setMessages([]);
                      handleSuggestedPrompt(prompt);
                    }}
                    className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors text-left text-gray-700 hover:text-blue-600"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Messages Area */}
              <ScrollArea ref={scrollAreaRef} className="flex-1">
                <div className="p-6 space-y-4 max-w-4xl mx-auto w-full">
                  {messages.length === 0 && (
                    <div className="flex items-center justify-center h-32 text-gray-500">
                      <p>Start your conversation by typing a message below</p>
                    </div>
                  )}
                  {messages.map(msg => (
                    <div
                      key={msg.id}
                      className={cn(
                        'flex gap-3',
                        msg.role === 'user' ? 'justify-end' : 'justify-start'
                      )}
                    >
                      {msg.role === 'assistant' && (
                        <div className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                          <MessageSquarePlus className="w-4 h-4 text-gray-700" />
                        </div>
                      )}
                      <div
                        className={cn(
                          'max-w-xl px-4 py-3 rounded-lg whitespace-pre-wrap break-words',
                          msg.role === 'user'
                            ? 'bg-blue-600 text-white rounded-br-none'
                            : 'bg-gray-100 text-gray-900 rounded-bl-none'
                        )}
                      >
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex gap-3 justify-start">
                      <div className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center flex-shrink-0">
                        <MessageSquarePlus className="w-4 h-4 text-gray-700" />
                      </div>
                      <div className="bg-gray-100 rounded-lg rounded-bl-none px-4 py-3">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" />
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-100" />
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* Message Input Bar */}
              <div className="border-t border-gray-200 bg-white p-4">
                <form onSubmit={sendMessage} className="max-w-4xl mx-auto">
                  <div className="flex gap-3">
                    <div className="flex-1 relative">
                      <textarea
                        value={inputValue}
                        onChange={e => setInputValue(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            sendMessage(e as any);
                          }
                        }}
                        placeholder="Type your message... (Shift+Enter for new line)"
                        className="w-full px-4 py-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent max-h-32"
                        rows={1}
                      />
                      <div className="absolute bottom-2 right-2 text-xs text-gray-500">
                        {inputValue.length}/500
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={!inputValue.trim() || isLoading}
                      className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg p-3 transition-colors flex items-center justify-center"
                      aria-label="Send message"
                    >
                      {isLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Send className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
