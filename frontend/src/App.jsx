import React, { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatView from './components/ChatView';
import UploadView from './components/UploadView';
import LandingPage from './LandingPage';
import { askQuestionStream, uploadFiles, fetchDocuments, deleteDocument } from './api';
import { Menu } from 'lucide-react';

export default function App() {
  const [currentView, setCurrentView] = useState('landing');
  const [activeTab, setActiveTab] = useState('chat');
  const [isLoading, setIsLoading] = useState(false);
  const [isIndexing, setIsIndexing] = useState(false);
  const [answerMode, setAnswerMode] = useState('auto');
  const [messages, setMessages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const abortControllerRef = useRef(null);

  // Load real documents from backend
  const loadDocuments = useCallback(async () => {
    try {
      const docs = await fetchDocuments();
      setDocuments(docs || []);
    } catch (err) {
      console.warn('Could not load documents from backend:', err.message);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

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

  if (currentView === 'landing') {
    return (
      <LandingPage
        onStartStudying={() => {
          setCurrentView('app');
          setActiveTab('chat');
        }}
      />
    );
  }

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
