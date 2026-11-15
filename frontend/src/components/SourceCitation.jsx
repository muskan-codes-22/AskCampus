import React, { useState, useMemo } from 'react';
import { BookOpen, ChevronDown, ChevronUp, FileText } from 'lucide-react';

export default function SourceCitation({ sources, onSelectSource }) {
  const [expanded, setExpanded] = useState(false);

  // Group sources by document name and sort pages in ascending order
  const { groupedDocs, totalDocs, totalPages } = useMemo(() => {
    if (!sources || sources.length === 0) {
      return { groupedDocs: [], totalDocs: 0, totalPages: 0 };
    }

    const groups = {};
    let pageCount = 0;

    sources.forEach((source) => {
      const fileName = typeof source === 'string' ? source : source.file || source.filename || source.source_filename || 'Notes';
      const page = typeof source === 'object' ? source.page || source.page_number : null;
      const excerpt = typeof source === 'object' ? source.excerpt || source.content : null;
      const score = typeof source === 'object' ? source.score || source.relevance : null;

      if (!groups[fileName]) {
        groups[fileName] = [];
      }

      groups[fileName].push({
        fileName,
        page,
        excerpt,
        score,
        raw: source,
      });

      if (page) pageCount += 1;
    });

    const groupedList = Object.entries(groups).map(([fileName, items]) => {
      // Sort pages numerically ascending
      const sortedItems = [...items].sort((a, b) => {
        const pA = Number(a.page) || 0;
        const pB = Number(b.page) || 0;
        return pA - pB;
      });

      return {
        fileName,
        items: sortedItems,
      };
    });

    return {
      groupedDocs: groupedList,
      totalDocs: groupedList.length,
      totalPages: pageCount || sources.length,
    };
  }, [sources]);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="sources-container">
      {/* Collapsed Header / Toggle summary line */}
      <button
        type="button"
        className="sources-summary-bar"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        title="Click to toggle citations"
      >
        <div className="sources-summary-left">
          <BookOpen size={14} className="sources-icon" />
          <span className="sources-count-label">
            Sources &middot; {totalDocs} {totalDocs === 1 ? 'document' : 'documents'} &middot; {totalPages} {totalPages === 1 ? 'page' : 'pages'}
          </span>
        </div>
        <div className="sources-toggle-indicator">
          {expanded ? (
            <span className="sources-toggle-text">Collapse <ChevronUp size={13} /></span>
          ) : (
            <span className="sources-toggle-text">Explore <ChevronDown size={13} /></span>
          )}
        </div>
      </button>

      {/* Expanded Document Groups */}
      {expanded && (
        <div className="sources-grouped-list animate-fade-in">
          {groupedDocs.map((group, gIdx) => (
            <div key={gIdx} className="source-doc-card">
              <div className="source-doc-header">
                <FileText size={14} className="source-doc-icon" />
                <span className="source-doc-name" title={group.fileName}>
                  {group.fileName}
                </span>
              </div>

              {/* Sorted page chips */}
              <div className="source-chips-row">
                {group.items.map((item, itemIdx) => {
                  const pageLabel = item.page ? `p.${item.page}` : `Chunk ${itemIdx + 1}`;
                  return (
                    <button
                      key={itemIdx}
                      type="button"
                      className="source-page-chip"
                      onClick={() => onSelectSource && onSelectSource(item)}
                      title={`Click to preview excerpt from ${group.fileName} (${pageLabel})`}
                    >
                      <span className="chip-label">{pageLabel}</span>
                      {item.score && (
                        <span className="chip-score-dot" title={`Relevance: ${(item.score * 100).toFixed(0)}%`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
