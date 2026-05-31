'use client';

import React, { useState, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { FileCode2 } from 'lucide-react';
import Toolbar from '@/components/toolbar/Toolbar';
import InlineDiffView from '@/components/diff/InlineDiffView';
import { computeDiff } from '@/lib/diff-engine';
import { mergeBlock, recomputeAfterMerge } from '@/lib/merge-engine';
import type { DiffResult, SupportedLanguage, MergeDirection } from '@/types/diff';

// Dynamically import Monaco to avoid SSR issues
const CodeEditor = dynamic(() => import('@/components/editors/CodeEditor'), {
  ssr: false,
  loading: () => (
    <div
      className="flex items-center justify-center h-full"
      style={{ background: 'var(--color-surface)' }}
    >
      <div className="flex flex-col items-center gap-3">
        <div
          className="w-8 h-8 border-2 rounded-full animate-spin"
          style={{
            borderColor: 'var(--color-border)',
            borderTopColor: 'var(--color-accent)',
          }}
        />
        <span
          className="text-xs font-medium"
          style={{ color: 'var(--color-text-muted)' }}
        >
          Loading editor...
        </span>
      </div>
    </div>
  ),
});

const SAMPLE_LEFT = `{
  "name": "workflow-engine",
  "version": "2.1.0",
  "description": "Enterprise workflow automation engine",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "start": "node dist/index.js",
    "test": "jest --coverage",
    "lint": "eslint src/**/*.ts"
  },
  "dependencies": {
    "express": "^4.18.2",
    "winston": "^3.11.0",
    "lodash": "^4.17.21"
  },
  "devDependencies": {
    "typescript": "^5.3.0",
    "jest": "^29.7.0",
    "@types/node": "^20.10.0"
  }
}`;

const SAMPLE_RIGHT = `{
  "name": "workflow-engine",
  "version": "2.2.0",
  "description": "Enterprise workflow automation engine",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "start": "node dist/index.js",
    "test": "vitest run --coverage",
    "lint": "eslint src/**/*.ts",
    "format": "prettier --write src/"
  },
  "dependencies": {
    "express": "^4.18.2",
    "winston": "^3.12.0",
    "lodash": "^4.17.21",
    "zod": "^3.22.0"
  },
  "devDependencies": {
    "typescript": "^5.4.0",
    "vitest": "^1.2.0",
    "@types/node": "^20.11.0"
  }
}`;

export default function DiffMergePage() {
  const [leftText, setLeftText] = useState<string>(SAMPLE_LEFT);
  const [rightText, setRightText] = useState<string>(SAMPLE_RIGHT);
  const [diffResult, setDiffResult] = useState<DiffResult | null>(null);
  const [showDiff, setShowDiff] = useState(false);
  const [language, setLanguage] = useState<SupportedLanguage>('json');
  const [wordWrap, setWordWrap] = useState(false);
  const [fontSize, setFontSize] = useState(13);

  // Diff statistics
  const diffStats = useMemo(() => {
    if (!diffResult) return null;
    let added = 0,
      removed = 0,
      modified = 0;
    for (const block of diffResult.blocks) {
      if (block.type === 'added') added += block.rightLines.length;
      else if (block.type === 'removed') removed += block.leftLines.length;
      else if (block.type === 'modified')
        modified += Math.max(block.leftLines.length, block.rightLines.length);
    }
    return { added, removed, modified };
  }, [diffResult]);

  const handleCompare = useCallback(() => {
    const result = computeDiff(leftText, rightText);
    setDiffResult(result);
    setShowDiff(true);
  }, [leftText, rightText]);

  const handleMerge = useCallback(
    (blockId: string, direction: MergeDirection) => {
      if (!diffResult) return;
      const block = diffResult.blocks.find((b) => b.id === blockId);
      if (!block) return;

      const result = mergeBlock(
        direction,
        block,
        leftText,
        rightText,
        diffResult
      );

      setLeftText(result.leftText);
      setRightText(result.rightText);

      // Recompute diff after merge
      const newDiff = recomputeAfterMerge(result.leftText, result.rightText);
      setDiffResult(newDiff);
    },
    [diffResult, leftText, rightText]
  );

  const handleCopyLeft = useCallback(() => {
    navigator.clipboard.writeText(leftText);
  }, [leftText]);

  const handleCopyRight = useCallback(() => {
    navigator.clipboard.writeText(rightText);
  }, [rightText]);

  const handleClearLeft = useCallback(() => {
    setLeftText('');
    setShowDiff(false);
    setDiffResult(null);
  }, []);

  const handleClearRight = useCallback(() => {
    setRightText('');
    setShowDiff(false);
    setDiffResult(null);
  }, []);

  const handleSwap = useCallback(() => {
    const temp = leftText;
    setLeftText(rightText);
    setRightText(temp);
    if (showDiff) {
      const newDiff = computeDiff(rightText, temp);
      setDiffResult(newDiff);
    }
  }, [leftText, rightText, showDiff]);

  const handleDownload = useCallback((text: string, name: string) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  const handleDownloadLeft = useCallback(
    () => handleDownload(leftText, 'left-file.txt'),
    [leftText, handleDownload]
  );
  const handleDownloadRight = useCallback(
    () => handleDownload(rightText, 'right-file.txt'),
    [rightText, handleDownload]
  );

  // When user edits text while in diff mode, exit diff mode
  const handleLeftChange = useCallback((val: string) => {
    setLeftText(val);
    setShowDiff(false);
    setDiffResult(null);
  }, []);

  const handleRightChange = useCallback((val: string) => {
    setRightText(val);
    setShowDiff(false);
    setDiffResult(null);
  }, []);

  const handleEdit = useCallback(() => {
    setShowDiff(false);
    setDiffResult(null);
  }, []);

  return (
    <div
      className="flex flex-col h-screen overflow-hidden"
      style={{ background: 'var(--color-background)' }}
    >
      {/* Toolbar - fixed height */}
      <div className="flex-shrink-0">
        <Toolbar
          onCompare={handleCompare}
          onEdit={handleEdit}
          onCopyLeft={handleCopyLeft}
          onCopyRight={handleCopyRight}
          onClearLeft={handleClearLeft}
          onClearRight={handleClearRight}
          onSwap={handleSwap}
          onDownloadLeft={handleDownloadLeft}
          onDownloadRight={handleDownloadRight}
          language={language}
          onLanguageChange={setLanguage}
          wordWrap={wordWrap}
          onWordWrapToggle={() => setWordWrap(!wordWrap)}
          fontSize={fontSize}
          onFontSizeChange={setFontSize}
          isComparing={showDiff}
          diffStats={diffStats}
        />
      </div>

      {/* Main content area - fills remaining space */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {showDiff && diffResult ? (
          /* ===== DIFF MODE: Show inline diff directly in place of the editors ===== */
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            {/* Panel headers */}
            <div className="flex flex-shrink-0" style={{ borderBottom: '1px solid var(--color-border)' }}>
              <div
                className="flex-1 min-w-0"
                style={{ borderRight: '1px solid var(--color-border)' }}
              >
                <div className="panel-header">
                  <div className="panel-label">
                    <FileCode2 size={14} style={{ color: 'var(--color-danger)' }} />
                    <span>Original (Left)</span>
                  </div>
                  <span
                    className="text-xs tabular-nums"
                    style={{
                      color: 'var(--color-text-muted)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {leftText.split('\n').length} lines ·{' '}
                    {new Blob([leftText]).size} bytes
                  </span>
                </div>
              </div>
              {/* Gutter header spacer */}
              <div
                className="flex-shrink-0"
                style={{
                  width: '44px',
                  minWidth: '44px',
                  background: 'var(--color-background)',
                  borderLeft: '1px solid var(--color-border-subtle)',
                  borderRight: '1px solid var(--color-border-subtle)',
                }}
              />
              <div className="flex-1 min-w-0">
                <div className="panel-header">
                  <div className="panel-label">
                    <FileCode2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span>Modified (Right)</span>
                  </div>
                  <span
                    className="text-xs tabular-nums"
                    style={{
                      color: 'var(--color-text-muted)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {rightText.split('\n').length} lines ·{' '}
                    {new Blob([rightText]).size} bytes
                  </span>
                </div>
              </div>
            </div>

            {/* Inline diff view fills the rest */}
            <div className="flex-1 min-h-0 overflow-hidden">
              <InlineDiffView
                diffResult={diffResult}
                onMerge={handleMerge}
                fontSize={fontSize}
              />
            </div>
          </div>
        ) : (
          /* ===== EDIT MODE: Show the two Monaco editors side by side ===== */
          <div className="flex flex-1 min-h-0 overflow-hidden">
            {/* Left Editor */}
            <div
              className="flex flex-col flex-1 min-w-0 overflow-hidden"
              style={{ borderRight: '1px solid var(--color-border)' }}
            >
              <div className="panel-header flex-shrink-0">
                <div className="panel-label">
                  <FileCode2 size={14} style={{ color: 'var(--color-danger)' }} />
                  <span>Original (Left)</span>
                </div>
                <span
                  className="text-xs tabular-nums"
                  style={{
                    color: 'var(--color-text-muted)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {leftText.split('\n').length} lines ·{' '}
                  {new Blob([leftText]).size} bytes
                </span>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                <CodeEditor
                  value={leftText}
                  onChange={handleLeftChange}
                  language={language}
                  wordWrap={wordWrap}
                  fontSize={fontSize}
                  side="left"
                />
              </div>
            </div>

            {/* Right Editor */}
            <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
              <div className="panel-header flex-shrink-0">
                <div className="panel-label">
                  <FileCode2
                    size={14}
                    style={{ color: 'var(--color-success)' }}
                  />
                  <span>Modified (Right)</span>
                </div>
                <span
                  className="text-xs tabular-nums"
                  style={{
                    color: 'var(--color-text-muted)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {rightText.split('\n').length} lines ·{' '}
                  {new Blob([rightText]).size} bytes
                </span>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                <CodeEditor
                  value={rightText}
                  onChange={handleRightChange}
                  language={language}
                  wordWrap={wordWrap}
                  fontSize={fontSize}
                  side="right"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
