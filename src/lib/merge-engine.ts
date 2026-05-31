import type { DiffBlock, DiffResult, MergeDirection } from '@/types/diff';
import { computeDiff, joinLines } from './diff-engine';

/**
 * MergeEngine handles the logic of merging lines between left and right panels.
 * It determines the correct insertion point based on the diff context.
 */

/**
 * Merge a diff block from one side to the other.
 * Returns the updated text for the target side.
 *
 * @param direction - 'left-to-right' copies left lines to right, 'right-to-left' copies right lines to left
 * @param block - The diff block being merged
 * @param leftText - Current full text of the left editor
 * @param rightText - Current full text of the right editor
 * @param diffResult - Current diff result for context
 * @returns Object with updated leftText and rightText
 */
export function mergeBlock(
  direction: MergeDirection,
  block: DiffBlock,
  leftText: string,
  rightText: string,
  diffResult: DiffResult
): { leftText: string; rightText: string } {
  const leftLines = leftText === '' ? [] : leftText.split('\n');
  const rightLines = rightText === '' ? [] : rightText.split('\n');

  if (direction === 'left-to-right') {
    return mergeLeftToRight(block, leftLines, rightLines, diffResult);
  } else {
    return mergeRightToLeft(block, leftLines, rightLines, diffResult);
  }
}

/**
 * Copy lines from the left side to the right side at the correct position.
 */
function mergeLeftToRight(
  block: DiffBlock,
  leftLines: string[],
  rightLines: string[],
  diffResult: DiffResult
): { leftText: string; rightText: string } {
  const newRightLines = [...rightLines];

  if (block.type === 'removed') {
    // Lines exist only on left - insert them into right at correct position
    const insertionIndex = findInsertionPoint(block, diffResult, 'right');
    // Copy lines byte-for-byte
    const linesToInsert = block.leftLines.slice();
    newRightLines.splice(insertionIndex, 0, ...linesToInsert);
  } else if (block.type === 'modified') {
    // Replace right lines with left lines
    const startIdx = block.rightStart;
    const deleteCount = block.rightLines.length;
    const linesToInsert = block.leftLines.slice();
    newRightLines.splice(startIdx, deleteCount, ...linesToInsert);
  }

  return {
    leftText: joinLines(leftLines),
    rightText: joinLines(newRightLines),
  };
}

/**
 * Copy lines from the right side to the left side at the correct position.
 */
function mergeRightToLeft(
  block: DiffBlock,
  leftLines: string[],
  rightLines: string[],
  diffResult: DiffResult
): { leftText: string; rightText: string } {
  const newLeftLines = [...leftLines];

  if (block.type === 'added') {
    // Lines exist only on right - insert them into left at correct position
    const insertionIndex = findInsertionPoint(block, diffResult, 'left');
    const linesToInsert = block.rightLines.slice();
    newLeftLines.splice(insertionIndex, 0, ...linesToInsert);
  } else if (block.type === 'modified') {
    // Replace left lines with right lines
    const startIdx = block.leftStart;
    const deleteCount = block.leftLines.length;
    const linesToInsert = block.rightLines.slice();
    newLeftLines.splice(startIdx, deleteCount, ...linesToInsert);
  }

  return {
    leftText: joinLines(newLeftLines),
    rightText: joinLines(rightLines),
  };
}

/**
 * Find the correct insertion point in the target side for a block.
 * Uses the diff context to determine where lines should be inserted.
 *
 * For 'removed' blocks (left-to-right merge):
 *   The insertion point in the right side is determined by looking at
 *   what comes before and after this block in the diff.
 *
 * For 'added' blocks (right-to-left merge):
 *   Similarly determines position in left side.
 */
function findInsertionPoint(
  block: DiffBlock,
  diffResult: DiffResult,
  targetSide: 'left' | 'right'
): number {
  const { blocks } = diffResult;
  const blockIndex = blocks.findIndex((b) => b.id === block.id);

  if (blockIndex === -1) return 0;

  if (targetSide === 'right') {
    // For inserting into right side:
    // Find the position after the preceding block's right end
    // Walk backward through blocks to find one that has content on the right
    for (let i = blockIndex - 1; i >= 0; i--) {
      const prevBlock = blocks[i];
      if (prevBlock.rightLines.length > 0) {
        return prevBlock.rightEnd + 1;
      }
    }
    // If no preceding block with right content, insert at the beginning
    return 0;
  } else {
    // For inserting into left side:
    // Find the position after the preceding block's left end
    for (let i = blockIndex - 1; i >= 0; i--) {
      const prevBlock = blocks[i];
      if (prevBlock.leftLines.length > 0) {
        return prevBlock.leftEnd + 1;
      }
    }
    return 0;
  }
}

/**
 * After a merge, recompute the diff to update the view.
 */
export function recomputeAfterMerge(
  leftText: string,
  rightText: string
): DiffResult {
  return computeDiff(leftText, rightText);
}
