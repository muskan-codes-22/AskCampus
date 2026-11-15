import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Award,
  FileCheck2,
  BookOpen,
  Search,
  FileText,
  ChevronDown,
  Menu,
  X,
  Sun,
  Moon,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Layers,
  Zap,
  Languages,
} from 'lucide-react';

/* ==========================================================================
   CONFIG & CONTENT DATA
   ========================================================================== */
const CONFIG = {
  productName: 'CampusAI',
  tagline: 'Syllabus-Grounded AI Study Assistant',
  currentYear: 2026,
};

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Comparison', href: '#comparison' },
  { label: 'FAQ', href: '#faq' },
];

const STATS = [
  {
    number: '2 / 5 / 10',
    unit: 'Mark Formats',
    label: 'Adaptive answer depth formatted for university exams',
    icon: Award,
  },
  {
    number: '100%',
    unit: 'Answers Cited',
    label: 'Every point traced to source PDF filename and page',
    icon: FileCheck2,
  },
  {
    number: 'Bilingual',
    unit: 'Hinglish + English',
    label: 'Ask in natural conversational terms or technical terms',
    icon: Languages,
  },
  {
    number: 'Zero',
    unit: 'Hallucinations',
    label: 'Strictly restricted to your uploaded syllabus materials',
    icon: ShieldCheck,
  },
];

const BENEFITS = [
  {
    icon: ShieldCheck,
    colorScheme: 'indigo',
    title: 'Syllabus-grounded answers',
    description:
      'Every response is drawn exclusively from your uploaded lecture slides, notes, and past papers — not the open internet.',
    tag: 'Strict Grounding',
  },
  {
    icon: Award,
    colorScheme: 'amber',
    title: 'Exam-ready formatting',
    description:
      'Ask for 2, 5, or 10-mark answers. CampusAI adapts depth, structure, and citations to match your university’s rubric.',
    tag: 'Marks Rubric',
  },
  {
    icon: FileCheck2,
    colorScheme: 'emerald',
    title: 'Cited to the page',
    description:
      'Every claim links back to the exact source document and slide number, so you can verify before your exam.',
    tag: 'Page-Level Citations',
  },
];

const STEPS = [
  {
    number: '01',
    icon: BookOpen,
    title: 'Upload your course PDFs',
    description:
      'Drop your lecture slides, syllabus PDFs, textbook chapters, and past exam papers into the knowledge base.',
    previewTitle: 'Knowledge Base Indexing',
    previewBadge: '15 Chunks Indexed',
    previewSnippet: 'DAA_Simple_Notes.pdf • 8 pages indexed',
  },
  {
    number: '02',
    icon: Search,
    title: 'Ask in plain language',
    description:
      'Type your question in natural English or colloquial Hinglish. Request specific exam depths, pseudocode, or comparison tables.',
    previewTitle: 'Natural Language Query',
    previewBadge: 'Hinglish + English',
    previewSnippet: '“Explain Dijkstra’s algorithm with time complexity”',
  },
  {
    number: '03',
    icon: FileText,
    title: 'Get cited, exam-ready answers',
    description:
      'Receive structured answers with bold headings, clean bullet points, and clickable page chips linking directly to source excerpts.',
    previewTitle: 'Cited Answer Preview',
    previewBadge: 'Grounded RAG',
    previewSnippet: '“DAA_Simple_Notes.pdf: p.3 • p.6 • p.7”',
  },
];

const COMPARISONS = [
  {
    feature: 'Knowledge Source',
    generic: 'Generic public internet data (often outdated or irrelevant)',
    campusAi: 'Strictly your uploaded course slides, notes, and textbook PDFs',
  },
  {
    feature: 'Accuracy & Trust',
    generic: 'Prone to hallucinations, invented equations, and fake citations',
    campusAi: 'Zero hallucinations — replies "Not found" if missing from notes',
  },
  {
    feature: 'Page-Level Citations',
    generic: 'None, or links to random blog posts and generic websites',
    campusAi: 'Verifiable chips linking to exact PDF filenames and page numbers',
  },
  {
    feature: 'Exam Structuring',
    generic: 'Generic paragraphs with no concept of marks rubrics',
    campusAi: 'Structured for university scoring with definitions, steps, and tables',
  },
  {
    feature: 'Language Understanding',
    generic: 'Translates awkwardly or loses technical college context',
    campusAi: 'Natural Hinglish & English while retaining technical pseudocode',
  },
];

const FAQS = [
  {
    q: 'Where do the answers come from?',
    a: 'Every answer is retrieved strictly from the course PDFs and lecture notes you or your faculty upload to the PDF Knowledge Base. CampusAI uses hybrid BM25 lexical keyword search and dense semantic embeddings to locate the exact chunk.',
  },
  {
    q: "What if my question isn't in the uploaded course notes?",
    a: 'CampusAI will clearly state that the topic could not be found in the indexed material. It is strictly constrained never to invent facts, make assumptions, or hallucinate outside your syllabus.',
  },
  {
    q: 'Can I ask questions in Hindi or Hinglish?',
    a: 'Yes! You can ask in conversational Hinglish (e.g. "Dijkstra algorithm ka simple example do") and CampusAI will respond naturally with clear intuition while maintaining precise academic terminology and pseudocode.',
  },
  {
    q: 'Does CampusAI show the exact page and slide numbers?',
    a: 'Yes. Below every response, CampusAI displays a grouped citation row showing the source document name and clickable page chips (e.g. DAA_Simple_Notes.pdf: p.3 · p.6) with the extracted lecture excerpt.',
  },
  {
    q: 'Can I upload multiple subjects and textbooks?',
    a: 'Yes. You can upload multiple PDFs across all your university subjects. The hybrid retrieval engine automatically filters and pulls relevant context from the appropriate documents.',
  },
  {
    q: 'Is my data kept private to my workspace?',
    a: 'All documents, vector indexes, and chat sessions are processed locally within your instance. Your documents are never shared or used to train public foundation models.',
  },
];

/* ==========================================================================
   COMPONENT: NAVBAR
   ========================================================================== */
function Navbar({ darkMode, setDarkMode, onStartStudying }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`lp-navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="lp-container lp-nav-inner">
        {/* Brand */}
        <a href="#" className="lp-brand" aria-label="CampusAI Home">
          <div className="lp-brand-icon">
            <GraduationCap size={20} strokeWidth={2} />
          </div>
          <span className="lp-brand-name">CampusAI</span>
        </a>

        {/* Desktop Links */}
        <nav className="lp-desktop-links" aria-label="Landing Navigation">
          {NAV_LINKS.map((link) => (
            <a key={link.label} href={link.href} className="lp-nav-link">
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop Action Buttons */}
        <div className="lp-nav-actions">
          <button
            type="button"
            className="lp-theme-toggle"
            onClick={() => setDarkMode(!darkMode)}
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            type="button"
            className="lp-btn-ghost"
            onClick={() => onStartStudying && onStartStudying('login')}
          >
            Log in
          </button>

          <button
            type="button"
            className="lp-btn-primary lp-nav-cta"
            onClick={() => onStartStudying && onStartStudying('signup')}
          >
            <span>Get Started</span>
            <ArrowRight size={15} />
          </button>
        </div>

        {/* Mobile Hamburger & Theme Toggle */}
        <div className="lp-mobile-triggers">
          <button
            type="button"
            className="lp-theme-toggle"
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle theme"
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <button
            type="button"
            className="lp-hamburger-btn"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close Menu' : 'Open Menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="lp-mobile-drawer animate-fade-in">
          <div className="lp-container lp-mobile-drawer-inner">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="lp-mobile-link"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <div className="lp-mobile-drawer-btns">
              <button
                type="button"
                className="lp-btn-secondary w-full"
                onClick={() => {
                  setMenuOpen(false);
                  onStartStudying && onStartStudying('login');
                }}
              >
                Log in
              </button>
              <button
                type="button"
                className="lp-btn-primary w-full"
                onClick={() => {
                  setMenuOpen(false);
                  onStartStudying && onStartStudying('signup');
                }}
              >
                <span>Get Started Free</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

/* ==========================================================================
   COMPONENT: HERO & BROWSER MOCKUP
   ========================================================================== */
function Hero({ onStartStudying }) {
  return (
    <section className="lp-hero-section">
      {/* Background radial ambient glow */}
      <div className="lp-hero-ambient-glow" aria-hidden="true" />

      <div className="lp-container lp-hero-container">
        {/* Eyebrow Badge */}
        <div className="lp-hero-eyebrow-wrap">
          <div className="lp-eyebrow-badge">
            <Sparkles size={14} className="lp-eyebrow-icon" />
            <span>Built for university exams</span>
          </div>
        </div>

        {/* Main Headline */}
        <h1 className="lp-hero-headline">
          Ask your notes.{' '}
          <span className="lp-gradient-headline">Get exam-ready answers.</span>
        </h1>

        {/* Subtitle */}
        <p className="lp-hero-subtitle">
          CampusAI answers questions directly from your uploaded course slides, notes, and past papers — with exact page citations and syllabus-grounded depth.
        </p>

        {/* Action Buttons */}
        <div className="lp-hero-cta-group">
          <button
            type="button"
            className="lp-btn-primary lp-hero-btn-main"
            onClick={onStartStudying}
          >
            <span>Get Started Free</span>
            <ArrowRight size={17} />
          </button>

          <a href="#how-it-works" className="lp-btn-secondary lp-hero-btn-sub">
            <span>See how it works</span>
          </a>
        </div>

        {/* Trust Line */}
        <div className="lp-hero-trust-line">
          <ShieldCheck size={16} className="lp-trust-icon" />
          <span>Grounded in your syllabus &middot; Cited to the page &middot; Zero hallucinations</span>
        </div>

        {/* Browser Mockup of the Chat UI */}
        <div className="lp-mockup-wrapper">
          <div className="lp-mockup-glow" aria-hidden="true" />

          <div className="lp-browser-frame">
            {/* Window Chrome Header */}
            <div className="lp-browser-chrome">
              <div className="lp-window-dots">
                <span className="dot red" />
                <span className="dot yellow" />
                <span className="dot green" />
              </div>

              <div className="lp-browser-title-pill">
                <GraduationCap size={13} className="text-indigo" />
                <span>CampusAI Workspace &middot; PDF Knowledge Base</span>
              </div>

              <div className="lp-browser-status">
                <span className="status-dot" />
                <span>Index Ready (2 Docs)</span>
              </div>
            </div>

            {/* Chat Canvas */}
            <div className="lp-mockup-canvas">
              {/* User Message Bubble */}
              <div className="lp-mockup-msg user">
                <div className="lp-mockup-bubble user">
                  Explain Dijkstra's Algorithm with time complexity and a step-by-step example.
                </div>
              </div>

              {/* AI Assistant Message Card */}
              <div className="lp-mockup-msg assistant">
                <div className="lp-mockup-bot-header">
                  <div className="lp-mockup-avatar">
                    <GraduationCap size={14} />
                  </div>
                  <span className="lp-mockup-bot-name">CampusAI</span>
                  <span className="lp-mockup-badge">Grounded RAG</span>
                </div>

                <div className="lp-mockup-answer-card">
                  <div className="lp-mockup-heading">
                    ## Dijkstra's Single-Source Shortest Path Algorithm
                  </div>

                  <p className="lp-mockup-text">
                    Dijkstra's algorithm finds the shortest path from a starting source node to all other vertices in a weighted graph with <strong>non-negative edge weights</strong>.
                  </p>

                  <div className="lp-mockup-bullet-list">
                    <div className="lp-bullet-item">
                      <span className="bullet-dot" />
                      <div>
                        <strong>Greedy Choice Strategy:</strong> Always extracts the vertex with minimum tentative distance from a Priority Queue / Min-Heap.
                      </div>
                    </div>
                    <div className="lp-bullet-item">
                      <span className="bullet-dot" />
                      <div>
                        <strong>Edge Relaxation:</strong> If <code>dist[u] + weight(u, v) &lt; dist[v]</code>, update <code>dist[v]</code> and re-insert into the queue.
                      </div>
                    </div>
                    <div className="lp-bullet-item">
                      <span className="bullet-dot" />
                      <div>
                        <strong>Time Complexity:</strong> <code>O((V + E) log V)</code> using binary min-heap representation.
                      </div>
                    </div>
                  </div>

                  {/* Grouped Source Citation Pill in Mockup */}
                  <div className="lp-mockup-sources">
                    <div className="lp-mockup-source-title">
                      <BookOpen size={12} className="text-indigo" />
                      <span>Sources &middot; 1 document &middot; 3 pages verified</span>
                    </div>
                    <div className="lp-mockup-chips-row">
                      <span className="lp-mockup-chip-name">DAA_Simple_Notes.pdf:</span>
                      <span className="lp-mockup-chip">p.2</span>
                      <span className="lp-mockup-chip">p.3</span>
                      <span className="lp-mockup-chip active">p.6</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   COMPONENT: STATS STRIP
   ========================================================================== */
function StatsStrip() {
  return (
    <section className="lp-stats-section">
      <div className="lp-container">
        <div className="lp-stats-grid">
          {STATS.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div key={idx} className="lp-stat-card">
                <div className="lp-stat-icon-wrap">
                  <Icon size={20} />
                </div>
                <div className="lp-stat-numbers">
                  <span className="lp-stat-val">{stat.number}</span>
                  <span className="lp-stat-unit">{stat.unit}</span>
                </div>
                <p className="lp-stat-label">{stat.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   COMPONENT: WHY CAMPUS AI (FEATURES BENTO)
   ========================================================================== */
function Features({ onStartStudying }) {
  return (
    <section id="features" className="lp-features-section">
      <div className="lp-container">
        <div className="lp-section-header">
          <span className="lp-section-eyebrow">Why CampusAI</span>
          <h2 className="lp-section-title">Built for how university exams actually work</h2>
          <p className="lp-section-subtitle">
            Not a general chatbot. An academic RAG system engineered around your department's specific syllabus, marking schemes, and lecture materials.
          </p>
        </div>

        <div className="lp-features-grid">
          {BENEFITS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className={`lp-feature-card theme-${item.colorScheme}`}>
                <div className="lp-feature-top">
                  <div className={`lp-feature-icon-box ${item.colorScheme}`}>
                    <Icon size={24} />
                  </div>
                  <span className="lp-feature-tag">{item.tag}</span>
                </div>
                <h3 className="lp-feature-title">{item.title}</h3>
                <p className="lp-feature-desc">{item.description}</p>
                <div className="lp-feature-bottom">
                  <button
                    type="button"
                    className="lp-feature-learn-link"
                    onClick={onStartStudying}
                  >
                    <span>Try in Workspace</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   COMPONENT: HOW IT WORKS
   ========================================================================== */
function HowItWorks({ onStartStudying }) {
  return (
    <section id="how-it-works" className="lp-how-section">
      <div className="lp-container">
        <div className="lp-section-header">
          <span className="lp-section-eyebrow">How It Works</span>
          <h2 className="lp-section-title">From course PDF to verified answer in 3 steps</h2>
          <p className="lp-section-subtitle">
            Zero complicated configuration. Upload your syllabus materials and start querying within seconds.
          </p>
        </div>

        <div className="lp-steps-timeline">
          <div className="lp-steps-line" aria-hidden="true" />

          <div className="lp-steps-grid">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={idx} className="lp-step-item">
                  <div className="lp-step-number-wrap">
                    <span className="lp-step-num-badge">{step.number}</span>
                    <div className="lp-step-icon-bubble">
                      <Icon size={20} />
                    </div>
                  </div>

                  <h3 className="lp-step-title">{step.title}</h3>
                  <p className="lp-step-desc">{step.description}</p>

                  <div className="lp-step-preview-card">
                    <div className="lp-step-preview-top">
                      <span className="preview-label">{step.previewTitle}</span>
                      <span className="preview-badge">{step.previewBadge}</span>
                    </div>
                    <div className="lp-step-preview-snippet">
                      {step.previewSnippet}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   COMPONENT: COMPARISON BLOCK
   ========================================================================== */
function ComparisonBlock({ onStartStudying }) {
  return (
    <section id="comparison" className="lp-comparison-section">
      <div className="lp-container">
        <div className="lp-section-header">
          <span className="lp-section-eyebrow">The Difference</span>
          <h2 className="lp-section-title">Generic AI vs. CampusAI</h2>
          <p className="lp-section-subtitle">
            See why standard chatbots fall short on college exams compared to syllabus-grounded academic retrieval.
          </p>
        </div>

        <div className="lp-comparison-card">
          <div className="lp-comparison-table-wrap">
            <table className="lp-comparison-table">
              <thead>
                <tr>
                  <th style={{ width: '25%' }}>Feature</th>
                  <th style={{ width: '37.5%' }} className="generic-col-head">
                    <div className="th-title-row">
                      <XCircle size={16} className="text-rose" />
                      <span>Generic Chatbot</span>
                    </div>
                  </th>
                  <th style={{ width: '37.5%' }} className="campus-col-head">
                    <div className="th-title-row">
                      <CheckCircle2 size={16} className="text-emerald" />
                      <span>CampusAI</span>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISONS.map((row, idx) => (
                  <tr key={idx}>
                    <td className="feature-label-cell">{row.feature}</td>
                    <td className="generic-cell">
                      <div className="cell-content">
                        <XCircle size={15} className="cell-icon-neg" />
                        <span>{row.generic}</span>
                      </div>
                    </td>
                    <td className="campus-cell">
                      <div className="cell-content">
                        <CheckCircle2 size={15} className="cell-icon-pos" />
                        <strong>{row.campusAi}</strong>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="lp-comparison-foot">
            <span className="comparison-note">
              *Illustrative comparison based on typical general-purpose LLM responses vs. syllabus-grounded dense vector RAG.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   COMPONENT: FAQ ACCORDION
   ========================================================================== */
function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState(0);

  const toggleAccordion = (idx) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <section id="faq" className="lp-faq-section">
      <div className="lp-container lp-faq-container">
        <div className="lp-section-header">
          <span className="lp-section-eyebrow">FAQ</span>
          <h2 className="lp-section-title">Frequently Asked Questions</h2>
          <p className="lp-section-subtitle">
            Everything you need to know about indexing your course PDFs and studying with CampusAI.
          </p>
        </div>

        <div className="lp-accordion-list" role="region" aria-label="FAQ Accordion">
          {FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className={`lp-accordion-item ${isOpen ? 'open' : ''}`}
              >
                <button
                  type="button"
                  className="lp-accordion-trigger"
                  onClick={() => toggleAccordion(idx)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${idx}`}
                  id={`faq-question-${idx}`}
                >
                  <span className="lp-accordion-q-text">{faq.q}</span>
                  <div className={`lp-accordion-chevron ${isOpen ? 'rotate' : ''}`}>
                    <ChevronDown size={18} />
                  </div>
                </button>

                {isOpen && (
                  <div
                    id={`faq-answer-${idx}`}
                    className="lp-accordion-content animate-fade-in"
                    role="region"
                    aria-labelledby={`faq-question-${idx}`}
                  >
                    <p className="lp-accordion-a-text">{faq.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   COMPONENT: FINAL CTA BAND
   ========================================================================== */
function CtaBand({ onStartStudying }) {
  return (
    <section className="lp-cta-band-section">
      <div className="lp-container">
        <div className="lp-cta-band-card">
          <div className="lp-cta-band-glow" aria-hidden="true" />

          <h2 className="lp-cta-band-title">
            Stop searching through 500-page course PDFs.
          </h2>

          <p className="lp-cta-band-subtitle">
            Get syllabus-grounded, exam-ready answers with verified page citations in seconds.
          </p>

          <div className="lp-cta-band-action">
            <button
              type="button"
              className="lp-btn-cta-white"
              onClick={onStartStudying}
            >
              <span>Get Started Free</span>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   COMPONENT: FOOTER
   ========================================================================== */
function Footer() {
  return (
    <footer className="lp-footer">
      <div className="lp-container lp-footer-inner">
        {/* Brand Col */}
        <div className="lp-footer-col brand-col">
          <div className="lp-brand">
            <div className="lp-brand-icon">
              <GraduationCap size={18} />
            </div>
            <span className="lp-brand-name">CampusAI</span>
          </div>
          <p className="lp-footer-tagline">
            University syllabus-grounded AI study assistant. Citing lecture notes and course PDFs with zero hallucinations.
          </p>
        </div>

        {/* Links Col 1 */}
        <div className="lp-footer-col">
          <h4 className="lp-footer-heading">Platform</h4>
          <ul className="lp-footer-links">
            <li><a href="#features">Features</a></li>
            <li><a href="#how-it-works">How It Works</a></li>
            <li><a href="#comparison">Generic AI vs. CampusAI</a></li>
            <li><a href="#faq">FAQ</a></li>
          </ul>
        </div>

        {/* Links Col 2 */}
        <div className="lp-footer-col">
          <h4 className="lp-footer-heading">Capabilities</h4>
          <ul className="lp-footer-links">
            <li><span className="static-item">PDF Knowledge Base</span></li>
            <li><span className="static-item">Hybrid BM25 + Vector Search</span></li>
            <li><span className="static-item">Hinglish &amp; English Retrieval</span></li>
            <li><span className="static-item">Page-Level Verification</span></li>
          </ul>
        </div>

        {/* Links Col 3 */}
        <div className="lp-footer-col">
          <h4 className="lp-footer-heading">Architecture</h4>
          <ul className="lp-footer-links">
            <li><span className="static-item">Local Vector Store (Chroma)</span></li>
            <li><span className="static-item">CPU &amp; NVIDIA GPU (CUDA)</span></li>
            <li><span className="static-item">Waterfall Multi-Provider LLM</span></li>
          </ul>
        </div>
      </div>

      <div className="lp-container lp-footer-bottom">
        <p className="lp-copyright">
          &copy; {CONFIG.currentYear} {CONFIG.productName}. Built for university academics and exams.
        </p>
      </div>
    </footer>
  );
}

/* ==========================================================================
   MAIN LANDING PAGE EXPORT
   ========================================================================== */
export default function LandingPage({ onStartStudying }) {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('campusai_theme');
      if (saved) return saved === 'dark';
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      if (darkMode) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('campusai_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('campusai_theme', 'light');
      }
    } catch (e) {
      console.warn('Could not save theme:', e);
    }
  }, [darkMode]);

  const handleStart = (mode = 'signup') => {
    if (onStartStudying) onStartStudying(mode);
  };

  return (
    <div className="lp-root-wrapper">
      <Navbar
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onStartStudying={handleStart}
      />
      <main>
        <Hero onStartStudying={handleStart} />
        <StatsStrip />
        <Features onStartStudying={handleStart} />
        <HowItWorks onStartStudying={handleStart} />
        <ComparisonBlock onStartStudying={handleStart} />
        <FaqAccordion />
        <CtaBand onStartStudying={handleStart} />
      </main>
      <Footer />
    </div>
  );
}
