import React, { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatView from './components/ChatView';
import UploadView from './components/UploadView';
import LandingPage from './LandingPage';
import AuthPage from './components/AuthPage';
import AdminPage from './components/AdminPage';
import { AuthProvider, useAuth } from './AuthContext';
import { askQuestionStream, uploadFiles, fetchDocuments, deleteDocument } from './api';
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

  useEffect(() => {
    if (session) {
      loadDocuments();
    } else {
      setDocuments([]);
    }
  }, [session, loadDocuments]);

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
        'default',
        controller.signal
      );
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

  const handleNewChat = () => {
    setMessages([]);
    setActiveTab('chat');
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
          />
        )}

        {(activeTab === 'upload' || activeTab === 'documents') && (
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
                <h1 className="topbar-title">Chat History</h1>
                <span className="collection-pill">Saved queries and past academic sessions</span>
              </div>
            </header>
            <div className="history-content">
              {messages.length === 0 ? (
                <div className="empty-history-placeholder">
                  <p>No chat history in this session yet. Start chatting from the Chat tab!</p>
                  <button
                    type="button"
                    className="btn primary sm"
                    onClick={() => setActiveTab('chat')}
                  >
                    Go to Chat
                  </button>
                </div>
              ) : (
                <div className="history-list">
                  {messages.map((m, idx) => (
                    <div key={idx} className={`history-card ${m.role}`}>
                      <strong>{m.role === 'user' ? 'You' : 'Campus AI'}:</strong>
                      <p>{m.content.slice(0, 180)}{m.content.length > 180 ? '...' : ''}</p>
                    </div>
                  ))}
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
