import React from 'react';
import { Sparkles, Tag, ListOrdered, BookOpen, Zap, Columns2 } from 'lucide-react';
import { ANSWER_MODES } from '../constants/chatConstants';

const ICONS = {
  Sparkles: Sparkles,
  Tag: Tag,
  ListOrdered: ListOrdered,
  BookOpen: BookOpen,
  Zap: Zap,
  Columns2: Columns2,
};

export default function ModeSelector({ answerMode, onSelectAnswerMode }) {
  return (
    <div className="mode-selector-bar" role="toolbar" aria-label="Exam Answer Modes">
      <div className="mode-selector-title">
        <span>Exam Mode</span>
      </div>

      <div className="mode-pills-list">
        {ANSWER_MODES.map((mode) => {
          const IconComponent = ICONS[mode.iconName] || Sparkles;
          const isSelected = answerMode === mode.id;

          return (
            <button
              key={mode.id}
              type="button"
              className={`mode-pill-btn ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelectAnswerMode(mode.id)}
              title={`${mode.label}: ${mode.description}`}
              aria-pressed={isSelected}
            >
              <IconComponent size={14} className="mode-pill-icon" />
              <span className="mode-pill-label">{mode.label}</span>
              {mode.badge && <span className="mode-pill-badge">{mode.badge}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

