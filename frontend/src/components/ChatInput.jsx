import React, { useState, useRef, useEffect } from 'react';
import { Send, Square, Mic, Paperclip, X, FileCheck, CornerDownLeft, Sparkles } from 'lucide-react';

export default function ChatInput({
  onSendMessage,
  isLoading,
  onStopGenerating,
  onNotify,
}) {
  const [input, setInput] = useState('');
  const [attachedFile, setAttachedFile] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [input]);

  // Voice speech-to-text integration (Web Speech API)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        if (onNotify) onNotify('Voice input transcribed!', 'info');
      };

      recognitionRef.current = recognition;
    }
  }, [onNotify]);

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      if (onNotify) onNotify('Speech recognition is not supported in this browser.', 'warning');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn('Speech recognition error:', err);
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    let finalPrompt = trimmed;
    if (attachedFile) {
      finalPrompt = `[Attached reference: ${attachedFile.name}]\n${trimmed}`;
      setAttachedFile(null);
    }

    onSendMessage(finalPrompt);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleFileAttach = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedFile(file);
      if (onNotify) onNotify(`Attached ${file.name}`, 'info');
    }
  };

  return (
    <div className="chat-composer-container">
      {/* Attached file chip preview */}
      {attachedFile && (
        <div className="attached-file-chip animate-fade-in">
          <FileCheck size={14} className="text-indigo" />
          <span className="file-name" title={attachedFile.name}>
            {attachedFile.name}
          </span>
          <span className="file-size">
            ({(attachedFile.size / 1024).toFixed(0)} KB)
          </span>
          <button
            type="button"
            className="chip-remove-btn"
            onClick={() => setAttachedFile(null)}
            title="Remove attachment"
            aria-label="Remove attached document"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Main Composer Box */}
      <form onSubmit={handleSubmit} className={`composer-input-card ${input.trim() ? 'has-content' : ''}`}>
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question about your course materials, exam topics, or lecture slides..."
          disabled={isLoading}
          className="composer-textarea"
          aria-label="Chat query input"
        />

        {/* Action bar inside composer */}
        <div className="composer-bottom-bar">
          <div className="composer-tools-left">
            {/* Hidden file input for attachment */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileAttach}
              style={{ display: 'none' }}
              accept=".pdf,.txt,.docx,.md"
            />
            
            <button
              type="button"
              className="composer-tool-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Attach document reference"
              aria-label="Attach document"
            >
              <Paperclip size={17} />
            </button>

            <button
              type="button"
              className={`composer-tool-btn ${isListening ? 'listening' : ''}`}
              onClick={toggleVoiceInput}
              title={isListening ? 'Listening... click to stop' : 'Voice input (speech-to-text)'}
              aria-label="Voice input"
            >
              <Mic size={17} className={isListening ? 'animate-pulse text-red-500' : ''} />
              {isListening && <span className="listening-label">Listening...</span>}
            </button>
          </div>

          <div className="composer-actions-right">
            <span className="composer-kbd-hint">
              <span>Shift + Enter for newline</span>
            </span>

            {isLoading ? (
              <button
                type="button"
                className="composer-stop-btn"
                onClick={onStopGenerating}
                title="Stop generating"
                aria-label="Stop generating response"
              >
                <Square size={14} className="fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className={`composer-send-btn ${input.trim() ? 'ready' : 'disabled'}`}
                title="Send question (Enter)"
                aria-label="Send question"
              >
                <span>Ask</span>
                <CornerDownLeft size={14} />
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Subtext grounded guarantee */}
      <div className="composer-disclaimer">
        <Sparkles size={12} className="text-indigo" />
        <span>Answers grounded in <strong>PDF Knowledge Base</strong> with verified page citations</span>
      </div>
    </div>
  );
}

