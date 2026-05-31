'use client';

import React from 'react';
import {
  GitCompareArrows,
  Copy,
  Trash2,
  ArrowLeftRight,
  Download,
  FileText,
  Settings2,
  Pencil,
} from 'lucide-react';
import type { SupportedLanguage } from '@/types/diff';

interface ToolbarProps {
  onCompare: () => void;
  onEdit: () => void;
  onCopyLeft: () => void;
  onCopyRight: () => void;
  onClearLeft: () => void;
  onClearRight: () => void;
  onSwap: () => void;
  onDownloadLeft: () => void;
  onDownloadRight: () => void;
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  wordWrap: boolean;
  onWordWrapToggle: () => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  isComparing: boolean;
  diffStats: { added: number; removed: number; modified: number } | null;
}

const LANGUAGES: { value: SupportedLanguage; label: string }[] = [
  { value: 'plaintext', label: 'Plain Text' },
  { value: 'json', label: 'JSON' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'xml', label: 'XML' },
  { value: 'yaml', label: 'YAML' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'sql', label: 'SQL' },
  { value: 'shell', label: 'Shell' },
];

export default function Toolbar({
  onCompare,
  onEdit,
  onCopyLeft,
  onCopyRight,
  onClearLeft,
  onClearRight,
  onSwap,
  onDownloadLeft,
  onDownloadRight,
  language,
  onLanguageChange,
  wordWrap,
  onWordWrapToggle,
  fontSize,
  onFontSizeChange,
  isComparing,
  diffStats,
}: ToolbarProps) {
  return (
    <div className="flex items-center justify-between px-4 py-2 border-b" style={{
      background: 'var(--color-surface)',
      borderColor: 'var(--color-border)',
    }}>
      {/* Left group */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 mr-2">
          <FileText size={18} style={{ color: 'var(--color-accent)' }} />
          <span className="text-sm font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
            Workflow Diff Merge
          </span>
        </div>

        <div className="h-5 w-px mx-1" style={{ background: 'var(--color-border)' }} />

        <button
          onClick={onCompare}
          className={`toolbar-btn primary ${!isComparing ? 'pulse-glow' : ''}`}
          id="compare-btn"
        >
          <GitCompareArrows size={15} />
          <span>Compare</span>
        </button>

        {isComparing && (
          <button
            onClick={onEdit}
            className="toolbar-btn"
            id="edit-btn"
          >
            <Pencil size={14} />
            <span>Edit</span>
          </button>
        )}

        <div className="h-5 w-px mx-1" style={{ background: 'var(--color-border)' }} />

        <button onClick={onCopyLeft} className="toolbar-btn tooltip" data-tooltip="Copy left content" id="copy-left-btn">
          <Copy size={14} />
          <span>Copy Left</span>
        </button>
        <button onClick={onCopyRight} className="toolbar-btn tooltip" data-tooltip="Copy right content" id="copy-right-btn">
          <Copy size={14} />
          <span>Copy Right</span>
        </button>
        <button onClick={onSwap} className="toolbar-btn tooltip" data-tooltip="Swap panels" id="swap-btn">
          <ArrowLeftRight size={14} />
          <span>Swap</span>
        </button>

        <div className="h-5 w-px mx-1" style={{ background: 'var(--color-border)' }} />

        <button onClick={onClearLeft} className="toolbar-btn danger tooltip" data-tooltip="Clear left editor" id="clear-left-btn">
          <Trash2 size={14} />
          <span>Clear Left</span>
        </button>
        <button onClick={onClearRight} className="toolbar-btn danger tooltip" data-tooltip="Clear right editor" id="clear-right-btn">
          <Trash2 size={14} />
          <span>Clear Right</span>
        </button>
      </div>

      {/* Center: Stats */}
      {diffStats && (
        <div className="flex items-center gap-2 slide-in">
          <span className="stat-badge added">+{diffStats.added}</span>
          <span className="stat-badge removed">-{diffStats.removed}</span>
          <span className="stat-badge modified">~{diffStats.modified}</span>
        </div>
      )}

      {/* Right group */}
      <div className="flex items-center gap-2">
        <select
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
          className="language-select"
          id="language-select"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang.value} value={lang.value}>
              {lang.label}
            </option>
          ))}
        </select>

        <div className="h-5 w-px mx-1" style={{ background: 'var(--color-border)' }} />

        <button
          onClick={onWordWrapToggle}
          className={`toolbar-btn ${wordWrap ? '' : ''}`}
          style={wordWrap ? { borderColor: 'var(--color-accent)', color: 'var(--color-accent)' } : {}}
          id="word-wrap-btn"
        >
          <Settings2 size={14} />
          <span>Wrap</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onFontSizeChange(Math.max(10, fontSize - 1))}
            className="toolbar-btn"
            style={{ padding: '4px 8px' }}
            id="font-decrease-btn"
          >
            A-
          </button>
          <span className="text-xs tabular-nums w-6 text-center" style={{ color: 'var(--color-text-muted)' }}>
            {fontSize}
          </span>
          <button
            onClick={() => onFontSizeChange(Math.min(24, fontSize + 1))}
            className="toolbar-btn"
            style={{ padding: '4px 8px' }}
            id="font-increase-btn"
          >
            A+
          </button>
        </div>

        <div className="h-5 w-px mx-1" style={{ background: 'var(--color-border)' }} />

        <button onClick={onDownloadLeft} className="toolbar-btn tooltip" data-tooltip="Download left as .txt" id="download-left-btn">
          <Download size={14} />
          <span>Left</span>
        </button>
        <button onClick={onDownloadRight} className="toolbar-btn tooltip" data-tooltip="Download right as .txt" id="download-right-btn">
          <Download size={14} />
          <span>Right</span>
        </button>
      </div>
    </div>
  );
}
