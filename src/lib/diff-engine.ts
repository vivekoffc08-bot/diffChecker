import * as Diff from 'diff';
import type { DiffBlock, DiffResult, ChangeType } from '@/types/diff';

let blockIdCounter = 0;

function generateBlockId(): string {
  blockIdCounter++;
  return `block-${blockIdCounter}-${Date.now()}`;
}

export function resetBlockIdCounter(): void {
  blockIdCounter = 0;
}

/**
 * Core diff engine that computes a line-level diff between two texts.
 * Uses the Myers diff algorithm from the 'diff' library.
 * Preserves exact whitespace, indentation, tabs, and trailing spaces.
 */
export function computeDiff(leftText: string, rightText: string): DiffResult {
  resetBlockIdCounter();

  const leftLines = splitLines(leftText);
  const rightLines = splitLines(rightText);

  const changes = Diff.diffArrays(leftLines, rightLines);

  const blocks: DiffBlock[] = [];
  let leftIdx = 0;
  let rightIdx = 0;

  for (let i = 0; i < changes.length; i++) {
    const change = changes[i];

    if (!change.added && !change.removed) {
      // Unchanged block
      if (change.value.length > 0) {
        const block: DiffBlock = {
          id: generateBlockId(),
          leftStart: leftIdx,
          leftEnd: leftIdx + change.value.length - 1,
          rightStart: rightIdx,
          rightEnd: rightIdx + change.value.length - 1,
          leftLines: change.value,
          rightLines: change.value,
          type: 'unchanged' as ChangeType,
        };
        blocks.push(block);
        leftIdx += change.value.length;
        rightIdx += change.value.length;
      }
    } else if (change.removed && i + 1 < changes.length && changes[i + 1].added) {
      // Modified block: removed + added pair
      const nextChange = changes[i + 1];
      const block: DiffBlock = {
        id: generateBlockId(),
        leftStart: leftIdx,
        leftEnd: leftIdx + change.value.length - 1,
        rightStart: rightIdx,
        rightEnd: rightIdx + nextChange.value.length - 1,
        leftLines: change.value,
        rightLines: nextChange.value,
        type: 'modified' as ChangeType,
      };
      blocks.push(block);
      leftIdx += change.value.length;
      rightIdx += nextChange.value.length;
      i++; // Skip the next 'added' change
    } else if (change.removed) {
      // Removed block (exists on left only)
      const block: DiffBlock = {
        id: generateBlockId(),
        leftStart: leftIdx,
        leftEnd: leftIdx + change.value.length - 1,
        rightStart: rightIdx,
        rightEnd: rightIdx - 1, // empty on right
        leftLines: change.value,
        rightLines: [],
        type: 'removed' as ChangeType,
      };
      blocks.push(block);
      leftIdx += change.value.length;
    } else if (change.added) {
      // Added block (exists on right only)
      const block: DiffBlock = {
        id: generateBlockId(),
        leftStart: leftIdx,
        leftEnd: leftIdx - 1, // empty on left
        rightStart: rightIdx,
        rightEnd: rightIdx + change.value.length - 1,
        leftLines: [],
        rightLines: change.value,
        type: 'added' as ChangeType,
      };
      blocks.push(block);
      rightIdx += change.value.length;
    }
  }

  // Build line maps
  const leftLineMap = new Map<number, DiffBlock>();
  const rightLineMap = new Map<number, DiffBlock>();

  for (const block of blocks) {
    if (block.leftLines.length > 0) {
      for (let i = block.leftStart; i <= block.leftEnd; i++) {
        leftLineMap.set(i, block);
      }
    }
    if (block.rightLines.length > 0) {
      for (let i = block.rightStart; i <= block.rightEnd; i++) {
        rightLineMap.set(i, block);
      }
    }
  }

  return { blocks, leftLineMap, rightLineMap };
}

/**
 * Split text into lines preserving exact content.
 * Does NOT trim or modify any whitespace.
 */
function splitLines(text: string): string[] {
  if (text === '') return [];
  // Split by newline but preserve the exact content of each line
  return text.split('\n');
}

/**
 * Reconstruct full text from lines array.
 */
export function joinLines(lines: string[]): string {
  return lines.join('\n');
}

/**
 * Character diff part — may be a real text segment or a placeholder
 * for space on the opposite side.
 */
export interface CharDiffPart {
  text: string;
  changed: boolean;
  /** If true, the text exists only on the OTHER side. Render as
   *  an invisible placeholder with a colored background to show
   *  that something was added/removed at this position. */
  placeholder: boolean;
}

/**
 * Get character-level diff for a modified line pair.
 * Used to highlight exact character differences within modified lines.
 *
 * Each side's array contains the full visual representation:
 * - unchanged parts (same text, changed=false, placeholder=false)
 * - changed parts   (own text, changed=true,  placeholder=false)
 * - placeholder parts (other side's text, changed=true, placeholder=true)
 *
 * Placeholders let the renderer show a colored gap on the opposite side
 * so the user can immediately see *where* text was inserted or deleted.
 */
export function getCharDiff(leftLine: string, rightLine: string): {
  left: CharDiffPart[];
  right: CharDiffPart[];
} {
  const changes = Diff.diffChars(leftLine, rightLine);
  const left: CharDiffPart[] = [];
  const right: CharDiffPart[] = [];

  for (const change of changes) {
    if (change.removed) {
      // Text exists on left only → show it red on left, show placeholder on right
      left.push({ text: change.value, changed: true, placeholder: false });
      right.push({ text: change.value, changed: true, placeholder: true });
    } else if (change.added) {
      // Text exists on right only → show it green on right, show placeholder on left
      right.push({ text: change.value, changed: true, placeholder: false });
      left.push({ text: change.value, changed: true, placeholder: true });
    } else {
      left.push({ text: change.value, changed: false, placeholder: false });
      right.push({ text: change.value, changed: false, placeholder: false });
    }
  }

  return { left, right };
}
