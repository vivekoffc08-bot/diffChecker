'use client';

import React, { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import type { DiffBlock, DiffResult, MergeDirection } from '@/types/diff';
import { getCharDiff } from '@/lib/diff-engine';

interface InlineDiffViewProps {
  diffResult: DiffResult;
  onMerge: (blockId: string, direction: MergeDirection) => void;
  fontSize: number;
}

/**
 * A row in the aligned diff view.
 * Both sides always have a row — if one side is missing content,
 * it shows as an empty placeholder with the appropriate color.
 */
interface AlignedRow {
  leftLineNum: number | null;
  leftContent: string | null;
  rightLineNum: number | null;
  rightContent: string | null;
  type: 'unchanged' | 'added' | 'removed' | 'modified';
  block: DiffBlock | null;
  isFirstInBlock: boolean;
  blockRowCount: number;
  rowIndexInBlock: number;
}

/**
 * Build aligned rows from diff blocks.
 * For 'removed' blocks: left has content, right has empty placeholder rows.
 * For 'added' blocks: right has content, left has empty placeholder rows.
 * For 'modified' blocks: both sides show their text, padded to same height.
 * For 'unchanged' blocks: both sides show the same content.
 */
function buildAlignedRows(diffResult: DiffResult): AlignedRow[] {
  const rows: AlignedRow[] = [];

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
          blockRowCount: block.leftLines.length,
          rowIndexInBlock: i,
        });
      }
    } else if (block.type === 'modified') {
      // Pad to the max length so both sides are aligned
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
          blockRowCount: maxLen,
          rowIndexInBlock: i,
        });
      }
    } else if (block.type === 'removed') {
      // Left has lines, right gets empty placeholder rows
      for (let i = 0; i < block.leftLines.length; i++) {
        rows.push({
          leftLineNum: block.leftStart + i + 1,
          leftContent: block.leftLines[i],
          rightLineNum: null,
          rightContent: null,
          type: 'removed',
          block,
          isFirstInBlock: i === 0,
          blockRowCount: block.leftLines.length,
          rowIndexInBlock: i,
        });
      }
    } else if (block.type === 'added') {
      // Right has lines, left gets empty placeholder rows
      for (let i = 0; i < block.rightLines.length; i++) {
        rows.push({
          leftLineNum: null,
          leftContent: null,
          rightLineNum: block.rightStart + i + 1,
          rightContent: block.rightLines[i],
          type: 'added',
          block,
          isFirstInBlock: i === 0,
          blockRowCount: block.rightLines.length,
          rowIndexInBlock: i,
        });
      }
    }
  }

  return rows;
}

/**
 * Character-level diff highlighting for modified lines.
 *
 * Always call with the ORIGINAL left and right content —
 * the `side` prop selects which array to render.
 *
 * Placeholder parts (text from the OTHER side) are rendered
 * as invisible text with a coloured background so the user
 * sees a red / green gap matching the opposite side's content.
 */
function CharDiffContent({
  leftLine,
  rightLine,
  side,
}: {
  leftLine: string;
  rightLine: string;
  side: 'left' | 'right';
}) {
  const diff = useMemo(() => getCharDiff(leftLine, rightLine), [leftLine, rightLine]);
  const parts = side === 'left' ? diff.left : diff.right;

  return (
    <>
      {parts.map((part, i) => {
        if (!part.changed) {
          // Unchanged text — render normally
          return <span key={i}>{part.text}</span>;
        }

        if (part.placeholder) {
          // Placeholder: text exists only on the OTHER side.
          // Render it invisible but space-filling with a subtle background.
          return (
            <span
              key={i}
              style={{
                backgroundColor:
                  side === 'left'
                    ? 'rgba(248, 81, 73, 0.25)'
                    : 'rgba(63, 185, 80, 0.25)',
                borderRadius: '2px',
                color: 'transparent',
                userSelect: 'none',
              }}
            >
              {part.text}
            </span>
          );
        }

        // Real changed text on THIS side — highlight prominently
        return (
          <span
            key={i}
            style={{
              backgroundColor:
                side === 'left'
                  ? 'rgba(248, 81, 73, 0.4)'
                  : 'rgba(63, 185, 80, 0.4)',
              borderRadius: '2px',
              padding: '0 1px',
            }}
          >
            {part.text}
          </span>
        );
      })}
    </>
  );
}

const ROW_HEIGHT = 22;
const OVERSCAN = 25;

export default function InlineDiffView({
  diffResult,
  onMerge,
  fontSize,
}: InlineDiffViewProps) {
  const rows = useMemo(() => buildAlignedRows(diffResult), [diffResult]);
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

  const totalHeight = rows.length * ROW_HEIGHT;
  const startIdx = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const endIdx = Math.min(
    rows.length,
    Math.ceil((scrollTop + containerHeight) / ROW_HEIGHT) + OVERSCAN
  );
  const visibleRows = rows.slice(startIdx, endIdx);

  // --- Style helpers ---
  const lineNumStyle: React.CSSProperties = {
    width: '48px',
    minWidth: '48px',
    textAlign: 'right',
    paddingRight: '8px',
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
  };

  /** Background + left-border styling per row type and side */
  const getRowStyle = (
    type: AlignedRow['type'],
    side: 'left' | 'right',
    hasContent: boolean
  ): React.CSSProperties => {
    switch (type) {
      case 'removed':
        if (side === 'left') {
          // Left has the removed content → red background
          return {
            backgroundColor: 'rgba(248, 81, 73, 0.13)',
            borderLeft: '3px solid rgba(248, 81, 73, 0.5)',
          };
        }
        // Right has empty placeholder → subtle striped / dimmed red
        return {
          backgroundColor: 'rgba(248, 81, 73, 0.06)',
          borderLeft: '3px solid rgba(248, 81, 73, 0.2)',
          backgroundImage:
            'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(248,81,73,0.04) 4px, rgba(248,81,73,0.04) 8px)',
        };

      case 'added':
        if (side === 'right') {
          // Right has the added content → green background
          return {
            backgroundColor: 'rgba(63, 185, 80, 0.13)',
            borderLeft: '3px solid rgba(63, 185, 80, 0.5)',
          };
        }
        // Left has empty placeholder → subtle striped / dimmed green
        return {
          backgroundColor: 'rgba(63, 185, 80, 0.06)',
          borderLeft: '3px solid rgba(63, 185, 80, 0.2)',
          backgroundImage:
            'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(63,185,80,0.04) 4px, rgba(63,185,80,0.04) 8px)',
        };

      case 'modified':
        if (side === 'left') {
          if (!hasContent) {
            return {
              backgroundColor: 'rgba(210, 153, 34, 0.05)',
              borderLeft: '3px solid rgba(210, 153, 34, 0.15)',
              backgroundImage:
                'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(210,153,34,0.03) 4px, rgba(210,153,34,0.03) 8px)',
            };
          }
          return {
            backgroundColor: 'rgba(248, 81, 73, 0.10)',
            borderLeft: '3px solid rgba(248, 81, 73, 0.4)',
          };
        } else {
          if (!hasContent) {
            return {
              backgroundColor: 'rgba(210, 153, 34, 0.05)',
              borderLeft: '3px solid rgba(210, 153, 34, 0.15)',
              backgroundImage:
                'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(210,153,34,0.03) 4px, rgba(210,153,34,0.03) 8px)',
            };
          }
          return {
            backgroundColor: 'rgba(63, 185, 80, 0.10)',
            borderLeft: '3px solid rgba(63, 185, 80, 0.4)',
          };
        }

      case 'unchanged':
      default:
        return {
          borderLeft: '3px solid transparent',
        };
    }
  };

  /** Render the merge arrow button in the center gutter */
  const renderMergeArrow = (row: AlignedRow, visibleIndex: number) => {
    if (!row.block || row.block.type === 'unchanged') return null;

    // Show button at the middle row of this block
    const middleIndex = Math.floor(row.blockRowCount / 2);
    if (row.rowIndexInBlock !== middleIndex) return null;

    if (row.block.type === 'removed') {
      return (
        <button
          className="merge-arrow-btn merge-right"
          onClick={() => onMerge(row.block!.id, 'left-to-right')}
          title={`Copy ${row.blockRowCount} line${row.blockRowCount > 1 ? 's' : ''} to right`}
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
          title={`Copy ${row.blockRowCount} line${row.blockRowCount > 1 ? 's' : ''} to left`}
        >
          <ChevronLeft size={16} />
        </button>
      );
    }

    if (row.block.type === 'modified') {
      return (
        <div className="flex flex-col gap-0.5">
          <button
            className="merge-arrow-btn merge-right"
            onClick={() => onMerge(row.block!.id, 'left-to-right')}
            title="Replace right with left"
            style={{ width: '22px', height: '18px' }}
          >
            <ChevronRight size={12} />
          </button>
          <button
            className="merge-arrow-btn merge-left"
            onClick={() => onMerge(row.block!.id, 'right-to-left')}
            title="Replace left with right"
            style={{ width: '22px', height: '18px' }}
          >
            <ChevronLeft size={12} />
          </button>
        </div>
      );
    }

    return null;
  };

  // Check if all rows are unchanged (identical files)
  const allUnchanged = rows.every((r) => r.type === 'unchanged');

  if (allUnchanged && rows.length > 0) {
    return (
      <div className="h-full flex flex-col">
        <div
          className="flex items-center justify-center py-3 flex-shrink-0"
          style={{
            background: 'rgba(63, 185, 80, 0.08)',
            borderBottom: '1px solid rgba(63, 185, 80, 0.2)',
          }}
        >
          <span
            className="text-sm font-medium"
            style={{ color: 'var(--color-success)' }}
          >
            ✓ Files are identical — no differences found
          </span>
        </div>
        {/* Still render the identical content */}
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
                top: startIdx * ROW_HEIGHT,
                left: 0,
                right: 0,
              }}
            >
              {visibleRows.map((row, i) => (
                <div
                  key={startIdx + i}
                  className="flex"
                  style={{ height: ROW_HEIGHT, lineHeight: `${ROW_HEIGHT}px` }}
                >
                  <div className="flex flex-1 min-w-0" style={{ borderLeft: '3px solid transparent' }}>
                    <div style={lineNumStyle}>{row.leftLineNum ?? ''}</div>
                    <div style={contentStyle}>{row.leftContent ?? ''}</div>
                  </div>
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
                  <div className="flex flex-1 min-w-0" style={{ borderLeft: '3px solid transparent' }}>
                    <div style={lineNumStyle}>{row.rightLineNum ?? ''}</div>
                    <div style={contentStyle}>{row.rightContent ?? ''}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full overflow-auto"
      onScroll={handleScroll}
      style={{ background: 'var(--color-surface)' }}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            top: startIdx * ROW_HEIGHT,
            left: 0,
            right: 0,
          }}
        >
          {visibleRows.map((row, i) => {
            const hasLeftContent = row.leftContent !== null;
            const hasRightContent = row.rightContent !== null;

            return (
              <div
                key={startIdx + i}
                className="flex"
                style={{ height: ROW_HEIGHT, lineHeight: `${ROW_HEIGHT}px` }}
              >
                {/* LEFT SIDE */}
                <div
                  className="flex flex-1 min-w-0"
                  style={getRowStyle(row.type, 'left', hasLeftContent)}
                >
                  <div style={lineNumStyle}>
                    {row.leftLineNum ?? ''}
                  </div>
                  <div style={contentStyle}>
                    {hasLeftContent ? (
                      row.type === 'modified' && hasRightContent ? (
                        <CharDiffContent
                          leftLine={row.leftContent!}
                          rightLine={row.rightContent!}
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

                {/* CENTER GUTTER */}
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
                  {renderMergeArrow(row, i)}
                </div>

                {/* RIGHT SIDE */}
                <div
                  className="flex flex-1 min-w-0"
                  style={getRowStyle(row.type, 'right', hasRightContent)}
                >
                  <div style={lineNumStyle}>
                    {row.rightLineNum ?? ''}
                  </div>
                  <div style={contentStyle}>
                    {hasRightContent ? (
                      row.type === 'modified' && hasLeftContent ? (
                        <CharDiffContent
                          leftLine={row.leftContent!}
                          rightLine={row.rightContent!}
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
            );
          })}
        </div>
      </div>
    </div>
  );
}
