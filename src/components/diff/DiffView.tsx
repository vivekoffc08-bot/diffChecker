'use client';

import React, { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import type { DiffBlock, DiffResult, MergeDirection } from '@/types/diff';
import { getCharDiff } from '@/lib/diff-engine';

interface DiffViewProps {
  diffResult: DiffResult;
  leftText: string;
  rightText: string;
  onMerge: (blockId: string, direction: MergeDirection) => void;
  fontSize: number;
}

interface DiffRow {
  leftLineNum: number | null;
  leftContent: string | null;
  rightLineNum: number | null;
  rightContent: string | null;
  type: 'unchanged' | 'added' | 'removed' | 'modified' | 'empty-left' | 'empty-right';
  block: DiffBlock | null;
  isFirstInBlock: boolean;
  blockLineCount: number;
}

function buildDiffRows(diffResult: DiffResult): DiffRow[] {
  const rows: DiffRow[] = [];

  for (const block of diffResult.blocks) {
    if (block.type === 'unchanged') {
      for (let i = 0; i < block.leftLines.length; i++) {
        rows.push({
          leftLineNum: block.leftStart + i + 1,
          leftContent: block.leftLines[i],
          rightLineNum: block.rightStart + i + 1,
          rightContent: block.rightLines[i],
          type: 'unchanged',
          block,
          isFirstInBlock: i === 0,
          blockLineCount: block.leftLines.length,
        });
      }
    } else if (block.type === 'modified') {
      const maxLen = Math.max(block.leftLines.length, block.rightLines.length);
      for (let i = 0; i < maxLen; i++) {
        const hasLeft = i < block.leftLines.length;
        const hasRight = i < block.rightLines.length;
        rows.push({
          leftLineNum: hasLeft ? block.leftStart + i + 1 : null,
          leftContent: hasLeft ? block.leftLines[i] : null,
          rightLineNum: hasRight ? block.rightStart + i + 1 : null,
          rightContent: hasRight ? block.rightLines[i] : null,
          type: 'modified',
          block,
          isFirstInBlock: i === 0,
          blockLineCount: maxLen,
        });
      }
    } else if (block.type === 'removed') {
      for (let i = 0; i < block.leftLines.length; i++) {
        rows.push({
          leftLineNum: block.leftStart + i + 1,
          leftContent: block.leftLines[i],
          rightLineNum: null,
          rightContent: null,
          type: 'removed',
          block,
          isFirstInBlock: i === 0,
          blockLineCount: block.leftLines.length,
        });
      }
    } else if (block.type === 'added') {
      for (let i = 0; i < block.rightLines.length; i++) {
        rows.push({
          leftLineNum: null,
          leftContent: null,
          rightLineNum: block.rightStart + i + 1,
          rightContent: block.rightLines[i],
          type: 'added',
          block,
          isFirstInBlock: i === 0,
          blockLineCount: block.rightLines.length,
        });
      }
    }
  }

  return rows;
}

function CharDiffSpan({ line, otherLine, side }: { line: string; otherLine: string; side: 'left' | 'right' }) {
  const diff = useMemo(() => getCharDiff(line, otherLine), [line, otherLine]);
  const parts = side === 'left' ? diff.left : diff.right;

  return (
    <>
      {parts.map((part, i) => (
        <span
          key={i}
          style={
            part.changed
              ? {
                  backgroundColor:
                    side === 'left'
                      ? 'rgba(248, 81, 73, 0.35)'
                      : 'rgba(63, 185, 80, 0.35)',
                  borderRadius: '2px',
                  padding: '0 1px',
                }
              : undefined
          }
        >
          {part.text}
        </span>
      ))}
    </>
  );
}

const VIRTUAL_ROW_HEIGHT = 22;
const OVERSCAN = 20;

export default function DiffView({
  diffResult,
  leftText,
  rightText,
  onMerge,
  fontSize,
}: DiffViewProps) {
  const rows = useMemo(() => buildDiffRows(diffResult), [diffResult]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(800);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const totalHeight = rows.length * VIRTUAL_ROW_HEIGHT;
  const startIdx = Math.max(0, Math.floor(scrollTop / VIRTUAL_ROW_HEIGHT) - OVERSCAN);
  const endIdx = Math.min(
    rows.length,
    Math.ceil((scrollTop + containerHeight) / VIRTUAL_ROW_HEIGHT) + OVERSCAN
  );
  const visibleRows = rows.slice(startIdx, endIdx);

  const lineNumStyle: React.CSSProperties = {
    width: '52px',
    minWidth: '52px',
    textAlign: 'right',
    paddingRight: '10px',
    color: 'var(--color-text-muted)',
    fontFamily: 'var(--font-mono)',
    fontSize: `${fontSize - 1}px`,
    userSelect: 'none',
    flexShrink: 0,
  };

  const contentStyle: React.CSSProperties = {
    flex: 1,
    paddingLeft: '8px',
    paddingRight: '8px',
    fontFamily: 'var(--font-mono)',
    fontSize: `${fontSize}px`,
    whiteSpace: 'pre',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };

  const getRowBgStyle = (type: DiffRow['type'], side: 'left' | 'right'): React.CSSProperties => {
    switch (type) {
      case 'removed':
        return side === 'left'
          ? { backgroundColor: 'var(--color-diff-removed-bg)', borderLeft: '3px solid var(--color-diff-removed-border)' }
          : { backgroundColor: 'rgba(22, 27, 34, 0.5)', borderLeft: '3px solid transparent' };
      case 'added':
        return side === 'right'
          ? { backgroundColor: 'var(--color-diff-added-bg)', borderLeft: '3px solid var(--color-diff-added-border)' }
          : { backgroundColor: 'rgba(22, 27, 34, 0.5)', borderLeft: '3px solid transparent' };
      case 'modified':
        return { backgroundColor: 'var(--color-diff-modified-bg)', borderLeft: '3px solid var(--color-diff-modified-border)' };
      case 'unchanged':
      default:
        return { borderLeft: '3px solid transparent' };
    }
  };

  const renderMergeArrow = (row: DiffRow, index: number) => {
    if (!row.block || row.block.type === 'unchanged') return null;

    // Only show the arrow on the middle row of the block
    const blockRowStart = rows.findIndex(
      (r) => r.block?.id === row.block?.id
    );
    const blockRowEnd = blockRowStart + row.blockLineCount - 1;
    const middleRow = Math.floor((blockRowStart + blockRowEnd) / 2);
    const currentGlobalIndex = startIdx + index;

    if (currentGlobalIndex !== middleRow) return null;

    if (row.block.type === 'removed') {
      return (
        <button
          className="merge-arrow-btn merge-right"
          onClick={() => onMerge(row.block!.id, 'left-to-right')}
          title={`Copy ${row.blockLineCount} line${row.blockLineCount > 1 ? 's' : ''} to right`}
          id={`merge-right-${row.block.id}`}
        >
          <ChevronRight size={16} />
        </button>
      );
    }

    if (row.block.type === 'added') {
      return (
        <button
          className="merge-arrow-btn merge-left"
          onClick={() => onMerge(row.block!.id, 'right-to-left')}
          title={`Copy ${row.blockLineCount} line${row.blockLineCount > 1 ? 's' : ''} to left`}
          id={`merge-left-${row.block.id}`}
        >
          <ChevronLeft size={16} />
        </button>
      );
    }

    if (row.block.type === 'modified') {
      return (
        <div className="flex flex-col gap-1">
          <button
            className="merge-arrow-btn merge-right"
            onClick={() => onMerge(row.block!.id, 'left-to-right')}
            title="Replace right with left"
            id={`merge-right-mod-${row.block.id}`}
            style={{ width: '22px', height: '22px' }}
          >
            <ChevronRight size={12} />
          </button>
          <button
            className="merge-arrow-btn merge-left"
            onClick={() => onMerge(row.block!.id, 'right-to-left')}
            title="Replace left with right"
            id={`merge-left-mod-${row.block.id}`}
            style={{ width: '22px', height: '22px' }}
          >
            <ChevronLeft size={12} />
          </button>
        </div>
      );
    }

    return null;
  };

  if (rows.length === 0) {
    return (
      <div
        className="flex items-center justify-center h-full"
        style={{ color: 'var(--color-text-muted)' }}
      >
        <div className="text-center">
          <GitCompareIcon />
          <p className="mt-3 text-sm">No differences found</p>
          <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Both files are identical
          </p>
        </div>
      </div>
    );
  }

  // Check if all rows are unchanged
  const allUnchanged = rows.every(r => r.type === 'unchanged');

  return (
    <div className="flex flex-col h-full fade-in">
      {/* Stats header */}
      {allUnchanged && (
        <div className="flex items-center justify-center py-3" style={{
          background: 'var(--color-success-subtle)',
          borderBottom: '1px solid var(--color-diff-added-border)',
        }}>
          <span className="text-sm font-medium" style={{ color: 'var(--color-success)' }}>
            ✓ Files are identical — no differences found
          </span>
        </div>
      )}

      {/* Diff rows with virtualization */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto"
        onScroll={handleScroll}
        style={{ background: 'var(--color-surface)' }}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          <div
            style={{
              position: 'absolute',
              top: startIdx * VIRTUAL_ROW_HEIGHT,
              left: 0,
              right: 0,
            }}
          >
            {visibleRows.map((row, index) => (
              <div
                key={startIdx + index}
                className="flex"
                style={{
                  height: VIRTUAL_ROW_HEIGHT,
                  lineHeight: `${VIRTUAL_ROW_HEIGHT}px`,
                }}
              >
                {/* Left side */}
                <div
                  className="flex flex-1 min-w-0"
                  style={getRowBgStyle(row.type, 'left')}
                >
                  <div style={lineNumStyle}>
                    {row.leftLineNum ?? ''}
                  </div>
                  <div style={contentStyle}>
                    {row.leftContent !== null ? (
                      row.type === 'modified' && row.rightContent !== null ? (
                        <CharDiffSpan
                          line={row.leftContent}
                          otherLine={row.rightContent}
                          side="left"
                        />
                      ) : (
                        row.leftContent
                      )
                    ) : (
                      ''
                    )}
                  </div>
                </div>

                {/* Center gutter with merge arrows */}
                <div
                  className="flex items-center justify-center flex-shrink-0"
                  style={{
                    width: '44px',
                    minWidth: '44px',
                    background: 'var(--color-background)',
                    borderLeft: '1px solid var(--color-border-subtle)',
                    borderRight: '1px solid var(--color-border-subtle)',
                  }}
                >
                  {renderMergeArrow(row, index)}
                </div>

                {/* Right side */}
                <div
                  className="flex flex-1 min-w-0"
                  style={getRowBgStyle(row.type, 'right')}
                >
                  <div style={lineNumStyle}>
                    {row.rightLineNum ?? ''}
                  </div>
                  <div style={contentStyle}>
                    {row.rightContent !== null ? (
                      row.type === 'modified' && row.leftContent !== null ? (
                        <CharDiffSpan
                          line={row.rightContent}
                          otherLine={row.leftContent}
                          side="right"
                        />
                      ) : (
                        row.rightContent
                      )
                    ) : (
                      ''
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function GitCompareIcon() {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ color: 'var(--color-text-muted)', opacity: 0.5 }}
    >
      <circle cx="18" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <path d="M13 6h3a2 2 0 0 1 2 2v7" />
      <path d="M11 18H8a2 2 0 0 1-2-2V9" />
    </svg>
  );
}
