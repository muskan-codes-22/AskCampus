import React, { useState } from 'react';
import {
  GraduationCap,
  MessageSquare,
  FileText,
  History,
  UploadCloud,
  SquarePen,
  PanelLeftClose,
  PanelLeft,
  RefreshCw,
  User,
  LogOut,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../AuthContext';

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
  onNavigateAdmin,
  sessions = [],
  currentSessionId = null,
  onSelectSession,
  onDeleteSession,
  activeTag = 'All',
  onSelectTag,
}) {
  const { user, role, signOut } = useAuth();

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

  const handleLogout = async () => {
    try {
      await signOut();
      if (onBackToLanding) onBackToLanding();
    } catch (err) {
      console.warn('Error during logout:', err);
    }
  };

  const displayName =
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : 'Student');

  const filteredSessions = sessions.filter((s) => {
    if (!activeTag || activeTag === 'All') return true;
    return (s.tag || 'General').toLowerCase() === activeTag.toLowerCase();
  });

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

        {/* New Chat Primary Action Button (ChatGPT Style) */}
        <div className="new-chat-wrapper">
          <button
            type="button"
            className="new-chat-btn"
            onClick={() => {
              if (onNewChat) onNewChat();
              onSelectTab('chat');
              if (onCloseMobile) onCloseMobile();
            }}
            title="Start new study chat"
          >
            <SquarePen size={16} />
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

          {/* Only Admins can see the Documents tab, Upload tab, and Admin Panel */}
          {role === 'admin' && (
            <>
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
                className="nav-tab-item"
                onClick={() => {
                  if (onNavigateAdmin) onNavigateAdmin();
                  if (onCloseMobile) onCloseMobile();
                }}
                title="Open Dedicated Admin Dashboard (/admin)"
              >
                <div className="nav-tab-icon">
                  <ShieldCheck size={17} color="#0284C7" />
                </div>
                {!isCollapsed && (
                  <span className="nav-tab-label" style={{ color: 'var(--lp-primary, #0284C7)', fontWeight: 600 }}>
                    Admin Panel
                  </span>
                )}
              </button>
            </>
          )}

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

        {/* Recents Chat List with Tag Filter Chips (ChatGPT Style) */}
        {!isCollapsed && (
          <div className="recent-chats-section">
            <div className="recent-chats-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Recents</span>
              {sessions.length > 0 && (
                <span style={{ fontSize: '10.5px', color: 'var(--text-subtle)', fontWeight: 600 }}>
                  {filteredSessions.length}
                </span>
              )}
            </div>

            {/* Topic Tag Chips */}
            <div className="sidebar-tags-bar">
              {['All', 'DAA', 'Anatomy', 'Exams', 'General'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`sidebar-tag-chip ${activeTag === tag ? 'active' : ''}`}
                  onClick={() => onSelectTag && onSelectTag(tag)}
                  title={`Filter by ${tag}`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* List of Recent Sessions */}
            <div className="recent-chats-list">
              {filteredSessions.length === 0 ? (
                <div style={{ padding: '14px 8px', fontSize: '12px', color: 'var(--text-subtle)', textAlign: 'center' }}>
                  {activeTag === 'All' ? 'No recent chats yet.' : `No chats in #${activeTag}`}
                </div>
              ) : (
                filteredSessions.map((s) => {
                  const isActive = currentSessionId === s.id;
                  return (
                    <div
                      key={s.id}
                      className={`recent-chat-item ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        if (onSelectSession) onSelectSession(s.id);
                        onSelectTab('chat');
                        if (onCloseMobile) onCloseMobile();
                      }}
                      title={`${s.title} (${new Date(s.created_at).toLocaleDateString()})`}
                    >
                      <MessageSquare size={13} className="recent-chat-icon" />
                      <span className="recent-chat-title">{s.title || 'Untitled Session'}</span>
                      {s.tag && s.tag !== 'General' && (
                        <span className="recent-chat-tag">{s.tag}</span>
                      )}
                      <button
                        type="button"
                        className="recent-chat-delete"
                        title="Delete chat"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onDeleteSession) onDeleteSession(s.id);
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Footer Area: Knowledge Base Index Status & User Profile */}
        <div className="sidebar-foot">
          {/* Index Status Card (Admin Only) */}
          {role === 'admin' && (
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
          )}

          {/* User Profile Mini Footer with Logout Button */}
          <div
            className="user-profile-mini"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: isCollapsed ? 'center' : 'space-between',
              gap: '8px',
              padding: isCollapsed ? '8px 4px' : '8px 10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div className="user-avatar-mini" style={{ flexShrink: 0 }} title={user?.email || 'Logged in user'}>
                <User size={14} />
              </div>
              {!isCollapsed && (
                <div className="user-info-mini" style={{ overflow: 'hidden' }}>
                  <span
                    className="user-name-mini"
                    style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}
                    title={user?.email || displayName}
                  >
                    {displayName}
                  </span>
                  <span
                    className="user-role-mini"
                    style={{
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: 'block',
                      textTransform: 'capitalize',
                    }}
                  >
                    {role === 'admin' ? 'Administrator' : 'Student'} &middot; {user?.email ? user.email.split('@')[0] : 'KRMU'}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn ghost sm"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              style={{
                padding: '6px',
                minHeight: 'unset',
                color: '#94A3B8',
                borderRadius: '6px',
                flexShrink: 0,
                cursor: 'pointer',
              }}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
