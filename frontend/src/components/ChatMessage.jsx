import React from 'react';
import { Bot, User, Sparkles, AlertCircle, HelpCircle } from 'lucide-react';
import MarkdownMessage from './MarkdownMessage';
import SourceCitation from './SourceCitation';
import MessageActions from './MessageActions';
import { FOLLOW_UP_CHIPS } from '../constants/chatConstants';

export default function ChatMessage({
  message,
  index,
  isLatest,
  isLoading,
  onSelectSource,
  onRegenerate,
  onFollowUpClick,
  onNotify,
}) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="msg-row user-row animate-slide-up">
        <div className="msg-bubble user-bubble">
          <div className="msg-content-text">{message.content}</div>
        </div>
        <div className="msg-avatar user-avatar" title="You">
          <User size={15} />
        </div>
      </div>
    );
  }

  // Assistant message
  const hasContent = Boolean(message.content && message.content.trim().length > 0);
  const isStreamingThis = isLatest && isLoading && hasContent;
  const isNoResults = message.content && (
    message.content.includes("couldn't find this in your notes") ||
    message.content.includes("could not find relevant information") ||
    message.content.includes("I cannot find")
  );

  return (
    <div className="msg-row assistant-row animate-slide-up">
      <div className="msg-avatar bot-avatar" title="Campus AI Assistant">
        <Bot size={17} />
      </div>

      <div className="msg-card assistant-card">
        {/* Header with bot badge and status */}
        <div className="msg-header">
          <div className="bot-identity">
            <span className="bot-name">Campus AI</span>
            <span className="bot-role-tag">Grounded RAG</span>
            {isStreamingThis && (
              <span className="streaming-badge">
                <span className="streaming-pulse-dot" />
                Streaming...
              </span>
            )}
          </div>
        </div>

        {/* Message body */}
        <div className="msg-body">
          {isNoResults ? (
            <div className="unfound-notice-box">
              <div className="unfound-notice-header">
                <HelpCircle size={18} className="text-amber-500" />
                <h4>No direct match found in indexed materials</h4>
              </div>
              <p>{message.content}</p>
              <div className="unfound-tips">
                <span>Tips: Try rephrasing with course terminology, or upload missing lecture chapters in the Upload tab.</span>
              </div>
            </div>
          ) : (
            <MarkdownMessage content={message.content} />
          )}
        </div>

        {/* Sources citation section if sources present */}
        {message.sources && message.sources.length > 0 && (
          <div className="msg-sources-wrapper">
            <SourceCitation
              sources={message.sources}
              onSelectSource={onSelectSource}
            />
          </div>
        )}

        {/* Message Actions Row (Copy, Regenerate, Thumbs, Bookmark, Export) */}
        {hasContent && !isStreamingThis && (
          <div className="msg-actions-container">
            <MessageActions
              content={message.content}
              onRegenerate={isLatest ? onRegenerate : undefined}
              onNotify={onNotify}
            />
          </div>
        )}

        {/* Follow-up suggested prompts for latest completed response */}
        {isLatest && !isLoading && hasContent && (
          <div className="msg-followups-container">
            <div className="followup-label">
              <Sparkles size={12} className="text-indigo" />
              <span>Suggested follow-ups:</span>
            </div>
            <div className="followup-chips-row">
              {FOLLOW_UP_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  className="followup-chip-btn"
                  onClick={() => onFollowUpClick && onFollowUpClick(chip.prompt)}
                  title={chip.prompt}
                >
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

