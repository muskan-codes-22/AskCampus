import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  GraduationCap,
  ShieldCheck,
  ShieldAlert,
  UploadCloud,
  FileText,
  Search,
  Trash2,
  Plus,
  RefreshCw,
  LogOut,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileCheck2,
  Layers,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import { adminSupabase } from '../lib/supabaseClient';
import { fetchStats, fetchDocuments, uploadFiles, deleteDocument, fetchMe } from '../api';

function getFileBadge(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  switch (ext) {
    case 'pdf':
      return { label: 'PDF', bg: '#FEE2E2', color: '#DC2626' };
    case 'docx':
    case 'doc':
      return { label: 'DOCX', bg: '#DBEAFE', color: '#2563EB' };
    case 'pptx':
    case 'ppt':
      return { label: 'PPTX', bg: '#FFEDD5', color: '#EA580C' };
    case 'xlsx':
    case 'xls':
      return { label: 'XLSX', bg: '#DCFCE7', color: '#16A34A' };
    case 'csv':
      return { label: 'CSV', bg: '#D1FAE5', color: '#059669' };
    default:
      return { label: ext.toUpperCase() || 'TXT', bg: '#F1F5F9', color: '#475569' };
  }
}

export default function AdminPage({ onNavigateHome }) {
  // Dedicated Admin Auth State (isolated in campusai_admin_session)
  const [adminSession, setAdminSession] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const [isAdminRole, setIsAdminRole] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Admin Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Admin Dashboard data state
  const [stats, setStats] = useState({ doc_count: 0, chunk_count: 0, collection_name: 'pdf_knowledge_base' });
  const [documents, setDocuments] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Upload & Indexing state
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isIndexing, setIsIndexing] = useState(false);
  const [indexingElapsed, setIndexingElapsed] = useState(0);
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const fileInputRef = useRef(null);

  // Delete modal state
  const [docToDelete, setDocToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Theme toggle
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('campusai_theme');
      if (saved) return saved === 'dark';
      return document.documentElement.classList.contains('dark');
    } catch {
      return false;
    }
  });

  const toggleTheme = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    try {
      if (nextDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('campusai_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('campusai_theme', 'light');
      }
    } catch (_) {}
  };

  // Verify role using the token
  const verifyAdminRole = useCallback(async (token) => {
    if (!token) {
      setIsAdminRole(false);
      return false;
    }
    try {
      const meData = await fetchMe(token);
      const isAdm = meData?.role === 'admin';
      setIsAdminRole(isAdm);
      return isAdm;
    } catch (err) {
      console.warn('Could not verify admin role:', err);
      setIsAdminRole(false);
      return false;
    }
  }, []);

  // Initialize and subscribe to dedicated admin session
  useEffect(() => {
    let mounted = true;

    adminSupabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      setAdminSession(session);
      setAdminUser(session?.user ?? null);

      if (session?.access_token) {
        await verifyAdminRole(session.access_token);
      }
      setAuthLoading(false);
    }).catch((err) => {
      console.warn('Error reading admin session:', err);
      if (mounted) setAuthLoading(false);
    });

    const { data: { subscription } } = adminSupabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      setAdminSession(session);
      setAdminUser(session?.user ?? null);

      if (session?.access_token) {
        await verifyAdminRole(session.access_token);
      } else {
        setIsAdminRole(false);
      }
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [verifyAdminRole]);

  // Indexing progress timer
  useEffect(() => {
    let interval;
    if (isIndexing) {
      setIndexingElapsed(0);
      interval = setInterval(() => {
        setIndexingElapsed((prev) => prev + 1);
      }, 1000);
    } else {
      setIndexingElapsed(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isIndexing]);

  // Load dashboard stats and documents
  const loadDashboardData = useCallback(async () => {
    if (!adminSession || !isAdminRole) return;
    setIsLoadingData(true);
    try {
      const [statsData, docsData] = await Promise.all([
        fetchStats().catch((e) => {
          console.warn('Could not fetch stats:', e);
          return { doc_count: 0, chunk_count: 0, collection_name: 'pdf_knowledge_base' };
        }),
        fetchDocuments().catch((e) => {
          console.warn('Could not fetch documents:', e);
          return [];
        }),
      ]);
      setStats(statsData || { doc_count: 0, chunk_count: 0, collection_name: 'pdf_knowledge_base' });
      setDocuments(docsData || []);
    } finally {
      setIsLoadingData(false);
    }
  }, [adminSession, isAdminRole]);

  useEffect(() => {
    if (adminSession && isAdminRole) {
      loadDashboardData();
    }
  }, [adminSession, isAdminRole, loadDashboardData]);

  // Handle Admin Sign In
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');

    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !loginPassword) {
      setLoginError('Please enter both email and password.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const { data, error } = await adminSupabase.auth.signInWithPassword({
        email: cleanEmail,
        password: loginPassword,
      });

      if (error) throw error;

      if (!data?.session) {
        throw new Error('No session returned. Please check your credentials.');
      }

      const isAdm = await verifyAdminRole(data.session.access_token);
      if (!isAdm) {
        await adminSupabase.auth.signOut();
        setAdminSession(null);
        setAdminUser(null);
        setIsAdminRole(false);
        setLoginError('Access denied: This account does not have administrator privileges. Please sign in with an authorized admin account.');
      }
    } catch (err) {
      console.warn('Admin sign-in failed:', err);
      const msg = err.message || '';
      if (msg.includes('Invalid login credentials') || msg.includes('invalid_grant')) {
        setLoginError('Invalid email or password. Please verify your admin credentials.');
      } else {
        setLoginError(msg || 'Authentication failed. Please try again.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Handle Admin Sign Out (isolated: does not log out student)
  const handleAdminLogout = async () => {
    try {
      await adminSupabase.auth.signOut();
    } catch (err) {
      console.warn('Error signing out admin:', err);
    } finally {
      setAdminSession(null);
      setAdminUser(null);
      setIsAdminRole(false);
      setLoginEmail('');
      setLoginPassword('');
    }
  };

  // Drag and drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(Array.from(e.target.files));
    }
  };

  const addFiles = (newFiles) => {
    setSelectedFiles((prev) => {
      const existingNames = new Set(prev.map((f) => f.name));
      const filtered = newFiles.filter((f) => !existingNames.has(f.name));
      return [...prev, ...filtered];
    });
  };

  const removeSelectedFile = (fileName) => {
    setSelectedFiles((prev) => prev.filter((f) => f.name !== fileName));
  };

  // Start indexing files
  const handleStartIndexing = async () => {
    if (selectedFiles.length === 0 || isIndexing) return;
    setIsIndexing(true);
    setFeedbackMessage(null);

    try {
      const uploadResults = await uploadFiles(selectedFiles);
      setSelectedFiles([]);
      await loadDashboardData();

      const failedCount = (uploadResults || []).filter((r) => r.status === 'Failed').length;
      if (failedCount > 0) {
        setFeedbackMessage({
          type: 'error',
          text: `Processed with ${failedCount} issue(s). Check document table below.`,
        });
      } else {
        setFeedbackMessage({
          type: 'success',
          text: `Successfully ingested and embedded ${uploadResults.length} file(s) into ChromaDB!`,
        });
      }
    } catch (err) {
      console.error('Indexing failed:', err);
      setFeedbackMessage({
        type: 'error',
        text: `Indexing failed: ${err.message}`,
      });
    } finally {
      setIsIndexing(false);
    }
  };

  // Document deletion
  const handleDeleteDocument = async () => {
    if (!docToDelete) return;
    setIsDeleting(true);
    try {
      await deleteDocument(docToDelete);
      setDocToDelete(null);
      await loadDashboardData();
      setFeedbackMessage({
        type: 'success',
        text: `"${docToDelete}" removed from vector index and disk.`,
      });
    } catch (err) {
      console.error('Failed to delete document:', err);
      alert(`Could not delete document: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const filteredDocs = documents.filter((doc) =>
    (doc.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ---------------------------------------------------------------------------
  // 1. Loading State
  // ---------------------------------------------------------------------------
  if (authLoading) {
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
          Checking admin session...
        </span>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 2. Not Logged In as Admin -> Dedicated Admin Sign-In Form (No Signup)
  // ---------------------------------------------------------------------------
  if (!adminSession || !isAdminRole) {
    return (
      <div className="auth-page-root">
        <header className="auth-header">
          <div className="auth-header-container">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                if (onNavigateHome) onNavigateHome();
              }}
              className="auth-back-btn"
              style={{ textDecoration: 'none' }}
            >
              <ArrowLeft size={16} />
              <span>Back to Student App</span>
            </a>

            <div
              className="auth-brand"
              onClick={() => { if (onNavigateHome) onNavigateHome(); }}
              style={{ cursor: 'pointer' }}
            >
              <div className="auth-brand-icon">
                <GraduationCap size={20} color="#ffffff" />
              </div>
              <span className="auth-brand-name">CampusAI</span>
            </div>

            <button
              type="button"
              className="auth-theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle visual theme"
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>

        <main className="auth-main">
          <div className="auth-card-container">
            <div className="auth-card">
              <div className="auth-card-head">
                <div
                  className="auth-badge"
                  style={{
                    background: 'rgba(2, 132, 199, 0.12)',
                    color: 'var(--lp-primary, #0284C7)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <ShieldCheck size={14} />
                  <span>Admin Authentication</span>
                </div>
                <h1 className="auth-title">Admin Portal</h1>
                <p className="auth-subtitle">
                  Sign in with authorized administrator credentials to manage course documents, chunking, and neural vector storage.
                </p>
              </div>

              {loginError && (
                <div className="auth-alert error" role="alert">
                  <AlertCircle size={17} className="auth-alert-icon" />
                  <span className="auth-alert-text">{loginError}</span>
                </div>
              )}

              <form onSubmit={handleAdminLogin} className="auth-form" noValidate>
                <div className="auth-field">
                  <label htmlFor="admin-email">Admin Email</label>
                  <div className="auth-input-wrapper">
                    <Mail size={16} className="auth-field-icon" />
                    <input
                      id="admin-email"
                      type="email"
                      placeholder="admin@krmu.edu.in"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="admin-password">Password</label>
                  <div className="auth-input-wrapper">
                    <Lock size={16} className="auth-field-icon" />
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter admin password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="auth-submit-btn"
                  disabled={isLoggingIn}
                >
                  {isLoggingIn ? (
                    <>
                      <Loader2 size={16} className="spin-icon" />
                      <span>Verifying administrator...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} />
                      <span>Sign In to Admin Panel</span>
                    </>
                  )}
                </button>
              </form>

              <div className="auth-card-footer" style={{ textAlign: 'center' }}>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    if (onNavigateHome) onNavigateHome();
                  }}
                  className="auth-link-btn"
                  style={{ textDecoration: 'none' }}
                >
                  ← Go to Student Section
                </a>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 3. Logged In as Admin -> Dedicated Admin Dashboard
  // ---------------------------------------------------------------------------
  return (
    <div
      className="admin-page-root"
      style={{
        height: '100vh',
        width: '100%',
        overflowY: 'auto',
        overflowX: 'hidden',
        background: 'var(--lp-bg, #F8FAFC)',
        color: 'var(--lp-text, #0F172A)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Header Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          flexShrink: 0,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          background: darkMode ? 'rgba(8, 14, 26, 0.9)' : 'rgba(248, 250, 252, 0.9)',
          borderBottom: '1px solid var(--lp-border, #E2E8F0)',
        }}
      >
        <div
          style={{
            maxWidth: '1240px',
            margin: '0 auto',
            padding: '14px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          {/* Brand & Panel Label */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
              onClick={() => { if (onNavigateHome) onNavigateHome(); }}
              title="Return to Student Portal"
            >
              <div
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, var(--lp-primary, #0284C7), var(--lp-primary-dark, #0369A1))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 10px rgba(2, 132, 199, 0.3)',
                }}
              >
                <GraduationCap size={20} color="#ffffff" />
              </div>
              <span style={{ fontSize: '18px', fontWeight: 800, fontFamily: 'var(--lp-font-heading)' }}>
                CampusAI
              </span>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '8px',
                background: 'rgba(2, 132, 199, 0.12)',
                color: 'var(--lp-primary, #0284C7)',
                fontSize: '12.5px',
                fontWeight: 700,
                letterSpacing: '0.03em',
                textTransform: 'uppercase',
              }}
            >
              <ShieldCheck size={14} />
              <span>Admin Panel</span>
            </div>
          </div>

          {/* Right actions: Back to chat link, admin email, theme toggle, logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                if (onNavigateHome) onNavigateHome();
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                fontSize: '13.5px',
                fontWeight: 600,
                borderRadius: '8px',
                background: 'var(--lp-surface, #FFFFFF)',
                border: '1px solid var(--lp-border, #E2E8F0)',
                color: 'var(--lp-text, #0F172A)',
                cursor: 'pointer',
                textDecoration: 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <ArrowLeft size={14} />
              <span>Back to chat</span>
            </a>

            <button
              type="button"
              className="auth-theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 12px',
                borderRadius: '8px',
                background: 'var(--lp-surface, #FFFFFF)',
                border: '1px solid var(--lp-border, #E2E8F0)',
                fontSize: '13px',
              }}
            >
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#10B981',
                }}
              />
              <span style={{ fontWeight: 600, color: 'var(--lp-text)' }}>
                {adminUser?.email}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAdminLogout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                fontSize: '13.5px',
                fontWeight: 600,
                borderRadius: '8px',
                background: 'transparent',
                border: '1px solid var(--lp-border, #E2E8F0)',
                color: '#EF4444',
                cursor: 'pointer',
              }}
              title="Sign out of admin session"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main style={{ maxWidth: '1240px', width: '100%', margin: '0 auto', padding: '32px 24px 80px', display: 'flex', flexDirection: 'column', gap: '28px', flex: 1 }}>
        {feedbackMessage && (
          <div
            className={`auth-alert ${feedbackMessage.type}`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {feedbackMessage.type === 'success' ? (
                <CheckCircle2 size={18} />
              ) : (
                <AlertCircle size={18} />
              )}
              <span>{feedbackMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMessage(null)}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit' }}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* 1. Statistics Cards */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '16px',
          }}
        >
          <div
            style={{
              background: 'var(--lp-surface, #FFFFFF)',
              border: '1px solid var(--lp-border, #E2E8F0)',
              borderRadius: '16px',
              padding: '22px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: 'var(--lp-shadow, 0 1px 3px rgba(0,0,0,0.08))',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--lp-muted, #64748B)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Course Documents
              </div>
              <div style={{ fontSize: '28px', fontWeight: 800, fontFamily: 'var(--lp-font-heading)', marginTop: '4px' }}>
                {stats.doc_count}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--lp-muted)', marginTop: '2px' }}>
                Stored in ChromaDB
              </div>
            </div>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                background: 'rgba(2, 132, 199, 0.1)',
                color: 'var(--lp-primary, #0284C7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileCheck2 size={24} />
            </div>
          </div>

          <div
            style={{
              background: 'var(--lp-surface, #FFFFFF)',
              border: '1px solid var(--lp-border, #E2E8F0)',
              borderRadius: '16px',
              padding: '22px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: 'var(--lp-shadow, 0 1px 3px rgba(0,0,0,0.08))',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--lp-muted, #64748B)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Vector Chunks
              </div>
              <div style={{ fontSize: '28px', fontWeight: 800, fontFamily: 'var(--lp-font-heading)', marginTop: '4px' }}>
                {stats.chunk_count.toLocaleString()}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--lp-muted)', marginTop: '2px' }}>
                Dense neural embeddings
              </div>
            </div>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                background: 'rgba(16, 185, 129, 0.1)',
                color: '#10B981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Layers size={24} />
            </div>
          </div>

          <div
            style={{
              background: 'var(--lp-surface, #FFFFFF)',
              border: '1px solid var(--lp-border, #E2E8F0)',
              borderRadius: '16px',
              padding: '22px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: 'var(--lp-shadow, 0 1px 3px rgba(0,0,0,0.08))',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--lp-muted, #64748B)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Index Collection
              </div>
              <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '8px', wordBreak: 'break-all' }}>
                {stats.collection_name || 'pdf_knowledge_base'}
              </div>
              <div style={{ fontSize: '12px', color: '#10B981', marginTop: '2px', fontWeight: 600 }}>
                ● Hybrid (Dense + BM25)
              </div>
            </div>
            <button
              type="button"
              onClick={loadDashboardData}
              disabled={isLoadingData}
              title="Refresh statistics and documents"
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                border: '1px solid var(--lp-border)',
                background: 'var(--lp-bg-subtle, #F0F9FF)',
                color: 'var(--lp-primary, #0284C7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={18} className={isLoadingData ? 'spin-icon' : ''} />
            </button>
          </div>
        </section>

        {/* 2. Upload & Ingestion Area */}
        <section
          style={{
            background: 'var(--lp-surface, #FFFFFF)',
            border: '1px solid var(--lp-border, #E2E8F0)',
            borderRadius: '20px',
            padding: '28px',
            boxShadow: 'var(--lp-shadow, 0 1px 3px rgba(0,0,0,0.08))',
          }}
        >
          <div style={{ marginBottom: '18px' }}>
            <h2 style={{ fontSize: '19px', fontWeight: 800, fontFamily: 'var(--lp-font-heading)' }}>
              Ingest Course Materials
            </h2>
            <p style={{ fontSize: '13.5px', color: 'var(--lp-muted)', marginTop: '4px' }}>
              Upload syllabus PDFs, lecture slides (.pptx), study notes (.docx, .txt), or spreadsheets. Files are parsed, chunked, and embedded into ChromaDB.
            </p>
          </div>

          <div
            className={`dropzone-card ${dragActive ? 'drag-active' : ''} ${isIndexing ? 'indexing' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragActive ? 'var(--lp-primary)' : 'var(--lp-border)'}`,
              borderRadius: '16px',
              padding: '36px 20px',
              textAlign: 'center',
              background: dragActive ? 'rgba(2, 132, 199, 0.05)' : 'var(--lp-bg-subtle)',
              transition: 'all 0.2s ease',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
              {isIndexing ? (
                <Loader2 size={36} className="spin-icon" color="#0284C7" />
              ) : (
                <UploadCloud size={36} color="#0284C7" />
              )}
            </div>

            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700 }}>
                Drag & drop course files here
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--lp-muted)', marginTop: '4px' }}>
                Supports PDF, DOCX, PPTX, XLSX, CSV, TXT, MD
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.doc,.pptx,.ppt,.xlsx,.xls,.csv,.txt,.md"
              onChange={handleFileInputChange}
              style={{ display: 'none' }}
              id="admin-file-picker"
              disabled={isIndexing}
            />

            <label
              htmlFor="admin-file-picker"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '8px',
                background: 'var(--lp-surface, #FFFFFF)',
                border: '1px solid var(--lp-border, #E2E8F0)',
                color: 'var(--lp-primary, #0284C7)',
                fontSize: '14px',
                fontWeight: 600,
                cursor: isIndexing ? 'not-allowed' : 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
              }}
            >
              <Plus size={16} />
              <span>Browse files</span>
            </label>

            {isIndexing && (
              <div
                style={{
                  marginTop: '24px',
                  padding: '16px',
                  borderRadius: '12px',
                  background: 'rgba(2, 132, 199, 0.08)',
                  border: '1px solid rgba(2, 132, 199, 0.2)',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 600, color: 'var(--lp-primary)' }}>
                    <Loader2 size={16} className="spin-icon" />
                    <span>Parsing text, splitting chunks & generating neural embeddings...</span>
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--lp-primary)' }}>
                    {indexingElapsed}s
                  </span>
                </div>
                <div style={{ height: '6px', width: '100%', borderRadius: '4px', background: 'rgba(2, 132, 199, 0.15)', overflow: 'hidden' }}>
                  <div className="indexing-progress-fill" style={{ height: '100%', background: 'var(--lp-primary)' }} />
                </div>
                <p style={{ fontSize: '12px', color: 'var(--lp-muted)', marginTop: '8px' }}>
                  Large multi-page materials produce hundreds of vector chunks. Please keep this window open while processing.
                </p>
              </div>
            )}

            {selectedFiles.length > 0 && (
              <div style={{ marginTop: '20px', textAlign: 'left' }}>
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--lp-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                  Staged Files ({selectedFiles.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
                  {selectedFiles.map((file) => (
                    <div
                      key={file.name}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        background: 'var(--lp-surface)',
                        border: '1px solid var(--lp-border)',
                        fontSize: '13px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                        <FileText size={15} color="#0284C7" />
                        <span style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {file.name}
                        </span>
                        <span style={{ color: 'var(--lp-muted)', fontSize: '12px' }}>
                          ({formatFileSize(file.size)})
                        </span>
                      </div>
                      {!isIndexing && (
                        <button
                          type="button"
                          onClick={() => removeSelectedFile(file.name)}
                          style={{ background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
                          title="Remove file"
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                  <button
                    type="button"
                    onClick={handleStartIndexing}
                    disabled={isIndexing}
                    className="auth-submit-btn"
                    style={{ width: 'auto', padding: '10px 24px', margin: 0 }}
                  >
                    {isIndexing ? (
                      <>
                        <Loader2 size={16} className="spin-icon" />
                        <span>Embedding into ChromaDB ({indexingElapsed}s)...</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud size={16} />
                        <span>Upload & Ingest {selectedFiles.length} file(s)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Documents Table */}
        <section
          style={{
            background: 'var(--lp-surface, #FFFFFF)',
            border: '1px solid var(--lp-border, #E2E8F0)',
            borderRadius: '20px',
            padding: '28px',
            boxShadow: 'var(--lp-shadow, 0 1px 3px rgba(0,0,0,0.08))',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '14px',
              marginBottom: '20px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '19px', fontWeight: 800, fontFamily: 'var(--lp-font-heading)' }}>
                Indexed Course Documents{' '}
                <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--lp-muted)' }}>
                  ({documents.length} files)
                </span>
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--lp-muted)', marginTop: '2px' }}>
                All indexed files available for student syllabus queries.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Search size={15} style={{ position: 'absolute', left: '12px', color: 'var(--lp-muted)' }} />
                <input
                  type="text"
                  placeholder="Filter documents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    padding: '8px 12px 8px 36px',
                    borderRadius: '8px',
                    border: '1px solid var(--lp-border)',
                    background: 'var(--lp-surface)',
                    color: 'var(--lp-text)',
                    fontSize: '13.5px',
                    outline: 'none',
                    width: '240px',
                  }}
                />
              </div>

              <button
                type="button"
                onClick={loadDashboardData}
                disabled={isLoadingData}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--lp-border)',
                  background: 'var(--lp-surface)',
                  color: 'var(--lp-text)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <RefreshCw size={14} className={isLoadingData ? 'spin-icon' : ''} />
                <span>Sync</span>
              </button>
            </div>
          </div>

          <div className="table-wrap" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--lp-border)', textAlign: 'left', color: 'var(--lp-muted)', fontSize: '12.5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 14px', width: '45%' }}>Document Name</th>
                  <th style={{ padding: '12px 14px', width: '20%' }}>Uploaded Date</th>
                  <th style={{ padding: '12px 14px', width: '15%', textAlign: 'right' }}>Chunks</th>
                  <th style={{ padding: '12px 14px', width: '12%' }}>Status</th>
                  <th style={{ padding: '12px 14px', width: '8%', textAlign: 'center' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocs.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '36px', textAlign: 'center', color: 'var(--lp-muted)' }}>
                      {searchQuery ? 'No documents match your filter query.' : 'No course materials indexed yet. Use the upload box above to ingest files.'}
                    </td>
                  </tr>
                ) : (
                  filteredDocs.map((doc) => {
                    const badge = getFileBadge(doc.name);
                    let statusClass = 'ok';
                    let statusLabel = doc.status || 'Indexed';

                    if (doc.status === 'Failed' || doc.status === 'Unsupported') {
                      statusClass = 'failed';
                    }

                    return (
                      <tr
                        key={doc.name}
                        style={{ borderBottom: '1px solid var(--lp-border)', transition: 'background 0.15s ease' }}
                      >
                        <td style={{ padding: '14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 700,
                                padding: '2px 6px',
                                borderRadius: '4px',
                                background: badge.bg,
                                color: badge.color,
                                letterSpacing: '0.04em',
                                flexShrink: 0,
                              }}
                            >
                              {badge.label}
                            </span>
                            <span style={{ fontWeight: 600, color: 'var(--lp-text)', wordBreak: 'break-all' }}>
                              {doc.name}
                            </span>
                          </div>
                        </td>
                        <td style={{ padding: '14px', color: 'var(--lp-muted)', fontSize: '13.5px' }}>
                          {doc.uploaded}
                        </td>
                        <td style={{ padding: '14px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                          {doc.chunks !== null && doc.chunks !== undefined ? doc.chunks : '—'}
                        </td>
                        <td style={{ padding: '14px' }}>
                          <span
                            className={`status ${statusClass}`}
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: '9999px',
                              background: statusClass === 'ok' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                              color: statusClass === 'ok' ? '#10B981' : '#EF4444',
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                            }}
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td style={{ padding: '14px', textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => setDocToDelete(doc.name)}
                            title={`Delete ${doc.name}`}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#94A3B8',
                              cursor: 'pointer',
                              padding: '6px',
                              borderRadius: '6px',
                              transition: 'all 0.15s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = '#EF4444')}
                            onMouseLeave={(e) => (e.currentTarget.style.color = '#94A3B8')}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Confirmation Modal for Document Deletion */}
      {docToDelete && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              background: 'var(--lp-surface, #FFFFFF)',
              border: '1px solid var(--lp-border, #E2E8F0)',
              borderRadius: '20px',
              padding: '28px',
              maxWidth: '460px',
              width: '100%',
              boxShadow: 'var(--lp-shadow-lg)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '12px',
                  background: 'rgba(239, 68, 68, 0.12)',
                  color: '#EF4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Trash2 size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 800, fontFamily: 'var(--lp-font-heading)' }}>
                  Delete Document
                </h3>
                <span style={{ fontSize: '13px', color: 'var(--lp-muted)' }}>
                  Permanently remove from vector index and disk
                </span>
              </div>
            </div>

            <p style={{ fontSize: '14px', color: 'var(--lp-text)', lineHeight: 1.5 }}>
              Are you sure you want to permanently delete{' '}
              <strong style={{ color: 'var(--lp-primary)' }}>"{docToDelete}"</strong> and all its associated neural vector chunks from ChromaDB?
            </p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button
                type="button"
                onClick={() => setDocToDelete(null)}
                disabled={isDeleting}
                style={{
                  padding: '9px 18px',
                  borderRadius: '8px',
                  border: '1px solid var(--lp-border)',
                  background: 'var(--lp-surface)',
                  color: 'var(--lp-text)',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteDocument}
                disabled={isDeleting}
                style={{
                  padding: '9px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#EF4444',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={15} className="spin-icon" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    <span>Confirm Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
