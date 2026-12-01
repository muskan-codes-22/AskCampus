import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Trash2,
  ArrowDown,
  Languages,
  BookOpen,
  GraduationCap,
  AlertTriangle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import SourcesPanel from './SourcesPanel';
import Toast from './Toast';
import ThemeToggle from './ThemeToggle';
import { WELCOME_SUGGESTIONS } from '../constants/chatConstants';

export default function ChatView({
  messages,
  onSendMessage,
  onClearChat,
  isLoading,
  onStopGenerating,
  collectionName = 'PDF Knowledge Base',
  userName = 'Student',
  sessionTitle = null,
}) {
  const [selectedSource, setSelectedSource] = useState(null);
  const [isSourcesPanelOpen, setIsSourcesPanelOpen] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [languageMode, setLanguageMode] = useState('en'); // 'en' | 'hinglish'
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'info', show: false });

  const threadContainerRef = useRef(null);
  const threadEndRef = useRef(null);

  const showNotification = useCallback((message, type = 'info') => {
    setToast({ message, type, show: true });
  }, []);

  const hideNotification = useCallback(() => {
    setToast((prev) => ({ ...prev, show: false }));
  }, []);

  const scrollToBottom = (behavior = 'smooth') => {
    threadEndRef.current?.scrollIntoView({ behavior });
  };

  // Auto-scroll when messages update or streaming continues
  useEffect(() => {
    if (!showScrollBottom) {
      scrollToBottom('smooth');
    }
  }, [messages, isLoading, showScrollBottom]);

  // Handle scroll detection to show/hide "Scroll to bottom" button
  const handleScroll = () => {
    if (!threadContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = threadContainerRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 160;
    setShowScrollBottom(isUp);
  };

  const handleSelectSource = (source) => {
    setSelectedSource(source);
    setIsSourcesPanelOpen(true);
  };

  const handleCloseSourcesPanel = () => {
    setIsSourcesPanelOpen(false);
    setSelectedSource(null);
  };

  const handleToggleLanguage = () => {
    setLanguageMode((prev) => (prev === 'en' ? 'hinglish' : 'en'));
  };

  const handleQuickPrompt = (promptText) => {
    let finalPrompt = promptText;
    if (languageMode === 'hinglish') {
      finalPrompt = `${promptText} (Explain in easy Hinglish with examples)`;
    }
    onSendMessage(finalPrompt);
  };

  const handleRegenerate = () => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        onSendMessage(messages[i].content);
        break;
      }
    }
  };

  const confirmClearChat = () => {
    onClearChat();
    setShowClearModal(false);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const firstName = userName ? userName.trim().split(' ')[0] : 'there';
    return `${timeGreeting}, ${firstName}! 👋 What are we studying today?`;
  };

  return (
    <section className="view view-chat">
      {/* Toast alert banner */}
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.show}
        onClose={hideNotification}
      />

      {/* Slide-over Excerpt Drawer / Bottom Sheet */}
      <SourcesPanel
        isOpen={isSourcesPanelOpen}
        onClose={handleCloseSourcesPanel}
        selectedSource={selectedSource}
      />

      {/* Clear Chat Confirmation Modal */}
      {showClearModal && (
        <div className="modal-backdrop animate-fade-in" onClick={() => setShowClearModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-icon-wrap warning">
                <AlertTriangle size={20} className="text-amber-500" />
              </div>
              <h3 className="modal-title">Clear conversation?</h3>
            </div>
            <p className="modal-desc">
              This will remove all current messages and citations from your chat thread. Your indexed documents will remain untouched.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn secondary sm"
                onClick={() => setShowClearModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn danger sm"
                onClick={confirmClearChat}
              >
                Yes, Clear Chat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header Bar */}
      <header className="topbar">
        <div className="topbar-left">
          <div className="topbar-heading-group">
            <h1 className="topbar-title">Chat</h1>
            {sessionTitle && sessionTitle !== 'New Study Session' && sessionTitle !== 'General Study Session' && (
              <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 500, maxWidth: '260px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={sessionTitle}>
                • {sessionTitle}
              </span>
            )}
            <span className="collection-pill" title={`Active index: ${collectionName}`}>
              <BookOpen size={12} />
              <span>{collectionName}</span>
            </span>
          </div>
        </div>

        <div className="topbar-actions">
          {/* Language Toggle: English / Hinglish */}
          <button
            type="button"
            className={`header-toggle-pill ${languageMode === 'hinglish' ? 'active' : ''}`}
            onClick={handleToggleLanguage}
            title="Toggle between English and Hinglish explanations"
          >
            <Languages size={14} />
            <span>{languageMode === 'hinglish' ? 'Hinglish' : 'English'}</span>
          </button>

          {/* Theme Toggle (Light / Dark) */}
          <ThemeToggle />

          {/* Clear Button */}
          {messages.length > 0 && (
            <button
              type="button"
              className="topbar-icon-action"
              onClick={() => setShowClearModal(true)}
              title="Clear chat thread"
              aria-label="Clear chat thread"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </header>

      {/* Chat Thread Area */}
      <div
        className="thread chat-scroll-area"
        ref={threadContainerRef}
        onScroll={handleScroll}
      >
        <div className="thread-inner-content">
          {/* Empty / Welcome State */}
          {messages.length === 0 && !isLoading && (
            <div className="welcome-hero-card animate-fade-in">
              <div className="welcome-hero-badge">
                <GraduationCap size={16} />
                <span>Academic AI Assistant</span>
              </div>
              <h2 className="welcome-hero-title">{getGreeting()}</h2>
              <p className="welcome-hero-desc">
                Ask any question grounded directly in your uploaded course materials, lecture PDFs, and notes with page-verified citations.
              </p>

              {/* Clickable Suggestion Cards Grid */}
              <div className="welcome-cards-grid">
                {WELCOME_SUGGESTIONS.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    className="welcome-card-btn"
                    onClick={() => handleQuickPrompt(card.prompt)}
                  >
                    <div className="welcome-card-top">
                      <span className="welcome-card-tag">{card.tag}</span>
                    </div>
                    <div className="welcome-card-title">{card.title}</div>
                    <div className="welcome-card-subtitle">{card.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message List */}
          {messages.map((msg, index) => {
            const isLatest = index === messages.length - 1;
            return (
              <ChatMessage
                key={index}
                message={msg}
                index={index}
                isLatest={isLatest}
                isLoading={isLoading}
                onSelectSource={handleSelectSource}
                onRegenerate={handleRegenerate}
                onFollowUpClick={handleQuickPrompt}
                onNotify={showNotification}
              />
            );
          })}

          {/* Typing Indicator / Skeleton loader during initial retrieval */}
          {isLoading && messages.length > 0 && (!messages[messages.length - 1].content || messages[messages.length - 1].role === 'user') && (
            <div className="msg-row assistant-row animate-fade-in">
              <div className="msg-avatar bot-avatar">
                <Sparkles size={16} className="animate-spin-slow text-indigo" />
              </div>
              <div className="msg-card assistant-card loading-card">
                <div className="loading-status-line">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="loading-text">Retrieving matching course excerpts...</span>
                </div>
                <div className="skeleton-lines">
                  <div className="skeleton-line full" />
                  <div className="skeleton-line medium" />
                  <div className="skeleton-line short" />
                </div>
              </div>
            </div>
          )}

          <div ref={threadEndRef} />
        </div>
      </div>

      {/* Floating Scroll to Bottom Button */}
      {showScrollBottom && (
        <button
          type="button"
          className="scroll-to-bottom-pill animate-bounce-short"
          onClick={() => scrollToBottom('smooth')}
          aria-label="Scroll to newest messages"
          title="Scroll to bottom"
        >
          <ArrowDown size={14} />
          <span>New messages</span>
        </button>
      )}

      {/* Bottom Composer Area */}
      <footer className="chat-bottom-dock">
        <div className="chat-bottom-inner">
          {/* Modern Chat Input Card */}
          <ChatInput
            onSendMessage={onSendMessage}
            isLoading={isLoading}
            onStopGenerating={onStopGenerating}
            onNotify={showNotification}
          />
        </div>
      </footer>
    </section>
  );
}
