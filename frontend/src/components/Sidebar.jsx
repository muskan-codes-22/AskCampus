import React, { useState } from 'react';
import {
  GraduationCap,
  MessageSquare,
  FileText,
  History,
  UploadCloud,
  Plus,
  PanelLeftClose,
  PanelLeft,
  RefreshCw,
  User,
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  onSelectTab,
  onNewChat,
  onBackToLanding,
  docCount = 0,
  chunkCount = 0,
  onReindex,
  isMobileOpen = false,
  onCloseMobile,
}) {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('askcampus_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('askcampus_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  return (
    <>
      {/* Mobile Backdrop overlay */}
      {isMobileOpen && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}
        aria-label="Application Navigation"
      >
        {/* Brand & Collapse Header */}
        <div className="brand-row">
          <div
            className="brand-title"
            onClick={onBackToLanding}
            style={{ cursor: onBackToLanding ? 'pointer' : 'default' }}
            title="Campus AI - Academic Knowledge Base"
          >
            <div className="brand-logo-wrap">
              <GraduationCap size={20} color="#ffffff" />
            </div>
            {!isCollapsed && <span className="brand-text">Campus AI</span>}
          </div>

          <button
            type="button"
            className="sidebar-toggle-btn"
            onClick={toggleCollapsed}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <PanelLeft size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        {/* New Chat Primary Action Button */}
        <div className="new-chat-wrapper">
          <button
            type="button"
            className="new-chat-btn"
            onClick={() => {
              if (onNewChat) onNewChat();
              onSelectTab('chat');
              if (onCloseMobile) onCloseMobile();
            }}
            title="Start new study thread"
          >
            <Plus size={16} />
            {!isCollapsed && <span>New chat</span>}
          </button>
        </div>

        {/* Main Nav Tabs */}
        <nav className="nav-menu" aria-label="Main Views">
          <button
            type="button"
            className={`nav-tab-item ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => {
              onSelectTab('chat');
              if (onCloseMobile) onCloseMobile();
            }}
            title="Active Chat"
          >
            <div className="nav-tab-icon">
              <MessageSquare size={17} />
            </div>
            {!isCollapsed && <span className="nav-tab-label">Chat</span>}
          </button>

          <button
            type="button"
            className={`nav-tab-item ${activeTab === 'documents' ? 'active' : ''}`}
            onClick={() => {
              onSelectTab('documents');
              if (onCloseMobile) onCloseMobile();
            }}
            title="Course Documents"
          >
            <div className="nav-tab-icon">
              <FileText size={17} />
            </div>
            {!isCollapsed && (
              <>
                <span className="nav-tab-label">Documents</span>
                <span className="nav-badge">{docCount}</span>
              </>
            )}
          </button>

          <button
            type="button"
            className={`nav-tab-item ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => {
              onSelectTab('upload');
              if (onCloseMobile) onCloseMobile();
            }}
            title="Upload Course PDFs"
          >
            <div className="nav-tab-icon">
              <UploadCloud size={17} />
            </div>
            {!isCollapsed && <span className="nav-tab-label">Upload</span>}
          </button>

          <button
            type="button"
            className={`nav-tab-item ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => {
              onSelectTab('history');
              if (onCloseMobile) onCloseMobile();
            }}
            title="Session History"
          >
            <div className="nav-tab-icon">
              <History size={17} />
            </div>
            {!isCollapsed && <span className="nav-tab-label">History</span>}
          </button>
        </nav>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Footer Area: Knowledge Base Index Status & Student Profile */}
        <div className="sidebar-foot">
          {/* Index Status Card */}
          <div className="status-pill-card" title={`Index is synchronized with ${docCount} documents and ${chunkCount} chunks`}>
            <div className="status-pill-indicator">
              <span className="status-dot-pulse" />
            </div>
            {!isCollapsed && (
              <div className="status-pill-details">
                <div className="status-pill-title">Index Ready</div>
                <div className="status-pill-sub">
                  {docCount} docs &middot; {chunkCount.toLocaleString()} chunks
                </div>
              </div>
            )}
            {!isCollapsed && onReindex && (
              <button
                type="button"
                className="reindex-btn"
                onClick={onReindex}
                title="Synchronize and re-index vector store"
                aria-label="Re-index vector store"
              >
                <RefreshCw size={13} />
              </button>
            )}
          </div>

          {/* User Profile Mini Footer */}
          {!isCollapsed && (
            <div className="user-profile-mini">
              <div className="user-avatar-mini">
                <User size={14} />
              </div>
              <div className="user-info-mini">
                <span className="user-name-mini">Student Workspace</span>
                <span className="user-role-mini">PDF Knowledge Base</span>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
