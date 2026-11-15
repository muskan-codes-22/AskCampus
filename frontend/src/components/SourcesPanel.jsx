import React, { useEffect } from 'react';
import { X, FileText, BookOpen, ExternalLink, Bookmark } from 'lucide-react';

export default function SourcesPanel({ isOpen, onClose, selectedSource }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !selectedSource) return null;

  const fileName = selectedSource.file || selectedSource.filename || selectedSource.source_filename || 'Course Document';
  const page = selectedSource.page || selectedSource.page_number;
  const excerpt = selectedSource.excerpt || selectedSource.content || 'No text excerpt available for this chunk.';
  const score = selectedSource.score || selectedSource.relevance;

  return (
    <div className="sources-slideover-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Source Document Preview">
      <aside
        className="sources-slideover-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="slideover-header">
          <div className="slideover-header-title">
            <div className="slideover-icon-box">
              <FileText size={18} />
            </div>
            <div>
              <h3 className="slideover-title" title={fileName}>{fileName}</h3>
              <div className="slideover-meta">
                {page && <span className="slideover-badge">Page {page}</span>}
                {score && <span className="slideover-badge score">Score: {(score * 100).toFixed(0)}%</span>}
                <span className="slideover-badge verified">Grounded Source</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="slideover-close-btn"
            onClick={onClose}
            aria-label="Close source preview panel"
          >
            <X size={18} />
          </button>
        </header>

        <div className="slideover-body">
          <section className="slideover-section">
            <div className="slideover-section-label">
              <BookOpen size={14} />
              <span>Extracted Lecture Context</span>
            </div>
            <div className="slideover-excerpt-card">
              <blockquote className="slideover-quote">
                &ldquo;{excerpt}&rdquo;
              </blockquote>
            </div>
          </section>

          <section className="slideover-section">
            <div className="slideover-hint-box">
              <Bookmark size={14} />
              <span>
                This excerpt was retrieved from your course notes using hybrid BM25 + dense semantic search and grounded directly in the model answer.
              </span>
            </div>
          </section>
        </div>

        <footer className="slideover-footer">
          <button
            type="button"
            className="btn secondary sm w-full"
            onClick={() => {
              navigator.clipboard.writeText(`[Source: ${fileName}, Page ${page || 'N/A'}]\n"${excerpt}"`);
              onClose();
            }}
          >
            Copy Citation
          </button>
        </footer>
      </aside>
    </div>
  );
}

