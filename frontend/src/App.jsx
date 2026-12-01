import React, { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatView from './components/ChatView';
import UploadView from './components/UploadView';
import LandingPage from './LandingPage';
import AuthPage from './components/AuthPage';
import AdminPage from './components/AdminPage';
import { AuthProvider, useAuth } from './AuthContext';
import {
  askQuestionStream,
  uploadFiles,
  fetchDocuments,
  deleteDocument,
  fetchSessions,
  fetchSessionMessages,
  deleteSession,
} from './api';
import { Menu, Loader2 } from 'lucide-react';

function MainApp({ onNavigateAdmin }) {
  const { session, user, role, loading } = useAuth();

  const [currentView, setCurrentView] = useState('landing'); // 'landing' | 'auth' | 'app'
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [activeTab, setActiveTab] = useState('chat');
  const [isLoading, setIsLoading] = useState(false);
  const [isIndexing, setIsIndexing] = useState(false);
  const [answerMode, setAnswerMode] = useState('auto');
  const [messages, setMessages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [activeTag, setActiveTag] = useState('All');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const abortControllerRef = useRef(null);

  // Sync view when student session changes (e.g. login / logout)
  useEffect(() => {
    if (!loading) {
      if (!session) {
        // When logged out, never show AppShell
        if (currentView === 'app') {
          setCurrentView('landing');
        }
      } else {
        // When logged in as student, transition directly to the app
        setCurrentView('app');
      }
    }
  }, [session, loading, currentView]);

  // Ensure students never stay on admin-only tabs
  useEffect(() => {
    if (role !== 'admin' && (activeTab === 'documents' || activeTab === 'upload')) {
      setActiveTab('chat');
    }
  }, [role, activeTab]);

  // Load real documents from backend once authenticated as student
  const loadDocuments = useCallback(async () => {
    if (!session) return;
    try {
      const docs = await fetchDocuments();
      setDocuments(docs || []);
    } catch (err) {
      console.warn('Could not load documents from backend:', err.message);
    }
  }, [session]);

  // Load user sessions from SQLite backend
  const loadSessions = useCallback(async () => {
    if (!session) return;
    try {
      const list = await fetchSessions();
      setSessions(list || []);
    } catch (err) {
      console.warn('Could not load sessions from backend:', err.message);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      loadDocuments();
      loadSessions();
    } else {
      setDocuments([]);
      setSessions([]);
      setCurrentSessionId(null);
    }
  }, [session, loadDocuments, loadSessions]);

  const handleSelectSession = async (sessionId) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
    }
    setCurrentSessionId(sessionId);
    setActiveTab('chat');
    try {
      const msgs = await fetchSessionMessages(sessionId);
      setMessages(msgs || []);
    } catch (err) {
      console.warn('Could not load session messages:', err.message);
    }
  };

  const handleNewChat = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
    }
    const newId = `session_${Date.now()}`;
    setCurrentSessionId(newId);
    setMessages([]);
    setActiveTab('chat');
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      await deleteSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (currentSessionId === sessionId) {
        handleNewChat();
      }
    } catch (err) {
      console.warn('Could not delete session:', err.message);
    }
  };

  // Calculate live statistics from actual indexed documents
  const totalChunks = documents.reduce((sum, doc) => sum + (Number(doc.chunks) || 0), 0);
  const totalDocs = documents.length;

  const handleStopGenerating = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (text, modeOverride) => {
    const chosenMode = modeOverride || answerMode;
    const userMsg = { role: 'user', content: text };
    const historySnapshot = [...messages];

    // Ensure an active session exists
    let activeSessionId = currentSessionId;
    if (!activeSessionId) {
      activeSessionId = `session_${Date.now()}`;
      setCurrentSessionId(activeSessionId);
    }

    // Append user message and create an empty assistant message ready to receive streaming tokens
    setMessages((prev) => [...prev, userMsg, { role: 'assistant', content: '', sources: [] }]);
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await askQuestionStream(
        text,
        historySnapshot,
        chosenMode,
        (sources) => {
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last && last.role === 'assistant') {
              updated[updated.length - 1] = { ...last, sources };
            }
            return updated;
          });
        },
        (delta) => {
          setIsLoading(false);
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last && last.role === 'assistant') {
              updated[updated.length - 1] = { ...last, content: last.content + delta };
            }
            return updated;
          });
        },
        activeSessionId,
        controller.signal
      );
      // Reload sessions to reflect newly auto-titled conversation in Recents
      await loadSessions();
    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('Stream aborted by user');
      } else {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant') {
            updated[updated.length - 1] = {
              ...last,
              content: last.content || `Error communicating with backend: ${err.message}`,
            };
          }
          return updated;
        });
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  const handleIndexFiles = async (files) => {
    setIsIndexing(true);
    try {
      await uploadFiles(files);
      await loadDocuments();
    } catch (err) {
      console.error('Indexing failed:', err);
      alert(`Indexing failed: ${err.message}`);
    } finally {
      setIsIndexing(false);
    }
  };

  const handleRemoveDocument = async (fileName) => {
    try {
      await deleteDocument(fileName);
      setDocuments((prev) => prev.filter((d) => d.name !== fileName));
    } catch (err) {
      console.error('Failed to delete document:', err);
      alert(`Could not delete document: ${err.message}`);
    }
  };

  // 1. Initial auth loading state for student section
  if (loading) {
    return (
      <div
        style={{
          height: '100vh',
          width: '100vw',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          background: 'var(--lp-bg, #F8FAFC)',
          color: 'var(--lp-primary, #0284C7)',
        }}
      >
        <Loader2 size={36} className="spin-icon" />
        <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--lp-muted, #64748B)' }}>
          Loading CampusAI Student Portal...
        </span>
      </div>
    );
  }

  // 2. Unauthenticated student views: Landing Page or Student Auth Page
  if (!session) {
    if (currentView === 'auth') {
      return (
        <AuthPage
          initialMode={authMode}
          onBack={() => setCurrentView('landing')}
          onSuccess={() => setCurrentView('app')}
        />
      );
    }

    return (
      <LandingPage
        onStartStudying={(mode = 'signup') => {
          setAuthMode(mode);
          setCurrentView('auth');
        }}
      />
    );
  }

  // 3. Authenticated Student AppShell
  return (
    <div className="app-shell">
      {/* Mobile top bar toggle button */}
      <div className="mobile-nav-header">
        <button
          type="button"
          className="mobile-hamburger-btn"
          onClick={() => setIsMobileNavOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <span className="mobile-brand-title">Campus AI</span>
      </div>

      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewChat={handleNewChat}
        onBackToLanding={() => setCurrentView('landing')}
        docCount={totalDocs}
        chunkCount={totalChunks}
        onReindex={loadDocuments}
        isMobileOpen={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
        onNavigateAdmin={onNavigateAdmin}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        activeTag={activeTag}
        onSelectTag={setActiveTag}
      />

      <main className="main-content-area">
        {activeTab === 'chat' && (
          <ChatView
            messages={messages}
            onSendMessage={handleSendMessage}
            onClearChat={handleClearChat}
            isLoading={isLoading}
            onStopGenerating={handleStopGenerating}
            collectionName="PDF Knowledge Base"
            userName={user?.user_metadata?.full_name || (user?.email ? user.email.split('@')[0] : 'Student')}
            sessionTitle={sessions.find((s) => s.id === currentSessionId)?.title}
          />
        )}

        {role === 'admin' && (activeTab === 'upload' || activeTab === 'documents') && (
          <UploadView
            activeTab={activeTab}
            documents={documents}
            onIndexFiles={handleIndexFiles}
            onRemoveDocument={handleRemoveDocument}
            isIndexing={isIndexing}
          />
        )}

        {activeTab === 'history' && (
          <section className="view view-history">
            <header className="topbar">
              <div className="topbar-left">
                <h1 className="topbar-title">Saved Study Sessions</h1>
                <span className="collection-pill">Chronological record of your past academic conversations</span>
              </div>
            </header>
            <div className="history-content" style={{ padding: '24px 32px', overflowY: 'auto' }}>
              {sessions.length === 0 ? (
                <div className="empty-history-placeholder">
                  <p>No study sessions saved yet. Ask a question in the chat to create your first session!</p>
                  <button
                    type="button"
                    className="btn primary sm"
                    onClick={() => {
                      handleNewChat();
                      setActiveTab('chat');
                    }}
                  >
                    Start a New Chat
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                  {sessions.map((s) => {
                    const isActive = currentSessionId === s.id;
                    return (
                      <div
                        key={s.id}
                        className="session-card"
                        style={{
                          background: 'var(--bg-surface)',
                          border: isActive ? '1.5px solid var(--brand-indigo)' : '1px solid var(--border-subtle)',
                          borderRadius: '14px',
                          padding: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                          boxShadow: isActive ? '0 4px 14px rgba(2, 132, 199, 0.15)' : 'var(--shadow-card)',
                          transition: 'all 0.15s ease',
                          cursor: 'pointer',
                        }}
                        onClick={() => handleSelectSession(s.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: 'var(--brand-indigo-subtle)',
                              color: 'var(--brand-indigo)',
                              letterSpacing: '0.03em',
                            }}
                          >
                            {s.tag || 'General'}
                          </span>
                          <span style={{ fontSize: '12px', color: 'var(--text-subtle)' }}>
                            {new Date(s.created_at).toLocaleDateString()}
                          </span>
                        </div>

                        <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', lineHeight: 1.4 }}>
                          {s.title || 'Untitled Session'}
                        </div>

                        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
                          <span style={{ fontSize: '13px', color: 'var(--brand-indigo)', fontWeight: 600 }}>
                            {isActive ? '● Currently Active' : 'Resume Chat →'}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSession(s.id);
                            }}
                            title="Delete session"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--text-subtle)',
                              cursor: 'pointer',
                              padding: '4px',
                              borderRadius: '4px',
                              transition: 'color 0.15s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-rose)')}
                            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-subtle)')}
                          >
                            <Menu size={14} style={{ display: 'none' }} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path) => {
    window.history.pushState({}, '', path);
    setPathname(path);
  };

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin');

  // Completely separate Admin Portal and Student Portal
  if (isAdminRoute) {
    return <AdminPage onNavigateHome={() => navigateTo('/')} />;
  }

  return (
    <AuthProvider>
      <MainApp onNavigateAdmin={() => navigateTo('/admin')} />
    </AuthProvider>
  );
}
