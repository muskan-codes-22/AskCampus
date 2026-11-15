import React, { useState } from 'react';
import { Copy, Check, RotateCcw, ThumbsUp, ThumbsDown, Bookmark, BookmarkCheck, Download } from 'lucide-react';

export default function MessageActions({
  content,
  onRegenerate,
  onNotify,
}) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(null); // 'like' | 'dislike' | null
  const [bookmarked, setBookmarked] = useState(false);

  const handleCopy = () => {
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopied(true);
    if (onNotify) onNotify('Copied answer to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleBookmark = () => {
    const nextState = !bookmarked;
    setBookmarked(nextState);
    if (onNotify) {
      onNotify(nextState ? 'Saved answer to study notes!' : 'Removed from bookmarks.', 'info');
    }
    // TODO: Wire to backend session bookmark endpoint (/api/notes) when available
  };

  const handleFeedback = (type) => {
    if (feedback === type) {
      setFeedback(null);
    } else {
      setFeedback(type);
      if (onNotify) {
        onNotify(type === 'like' ? 'Thanks for your feedback!' : 'Feedback recorded to improve answers.', 'info');
      }
    }
    // TODO: Send feedback telemetry to backend evaluation service (/api/feedback)
  };

  const handleExportMarkdown = () => {
    if (!content) return;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CampusAI_Study_Notes_${Date.now()}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    if (onNotify) onNotify('Exported notes as Markdown file!', 'success');
  };

  return (
    <div className="msg-actions-toolbar" role="toolbar" aria-label="Message Actions">
      {/* Copy */}
      <button
        type="button"
        onClick={handleCopy}
        className="action-btn"
        title="Copy answer"
        aria-label="Copy answer to clipboard"
      >
        {copied ? <Check size={14} className="text-emerald" /> : <Copy size={14} />}
        <span className="action-btn-text">{copied ? 'Copied' : 'Copy'}</span>
      </button>

      {/* Regenerate */}
      {onRegenerate && (
        <button
          type="button"
          onClick={onRegenerate}
          className="action-btn"
          title="Regenerate answer"
          aria-label="Regenerate answer"
        >
          <RotateCcw size={14} />
          <span className="action-btn-text">Regenerate</span>
        </button>
      )}

      <div className="action-separator" />

      {/* Thumbs up */}
      <button
        type="button"
        onClick={() => handleFeedback('like')}
        className={`action-btn ${feedback === 'like' ? 'active-like' : ''}`}
        title="Good answer"
        aria-label="Mark answer as helpful"
      >
        <ThumbsUp size={14} />
      </button>

      {/* Thumbs down */}
      <button
        type="button"
        onClick={() => handleFeedback('dislike')}
        className={`action-btn ${feedback === 'dislike' ? 'active-dislike' : ''}`}
        title="Poor answer"
        aria-label="Mark answer as unhelpful"
      >
        <ThumbsDown size={14} />
      </button>

      <div className="action-separator" />

      {/* Bookmark */}
      <button
        type="button"
        onClick={handleBookmark}
        className={`action-btn ${bookmarked ? 'active-bookmark' : ''}`}
        title={bookmarked ? 'Saved to notes' : 'Bookmark to notes'}
        aria-label="Bookmark answer"
      >
        {bookmarked ? <BookmarkCheck size={14} className="text-indigo" /> : <Bookmark size={14} />}
        <span className="action-btn-text">{bookmarked ? 'Saved' : 'Save'}</span>
      </button>

      {/* Export */}
      <button
        type="button"
        onClick={handleExportMarkdown}
        className="action-btn"
        title="Export as Markdown notes"
        aria-label="Export as Markdown"
      >
        <Download size={14} />
        <span className="action-btn-text">Export</span>
      </button>
    </div>
  );
}

