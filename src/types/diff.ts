export type ChangeType = 'added' | 'removed' | 'modified' | 'unchanged';

export interface DiffLine {
  lineNumber: number;
  content: string;
  type: ChangeType;
}

export interface DiffHunk {
  leftLines: DiffLine[];
  rightLines: DiffLine[];
  type: ChangeType;
}

export interface DiffBlock {
  id: string;
  leftStart: number;
  leftEnd: number;
  rightStart: number;
  rightEnd: number;
  leftLines: string[];
  rightLines: string[];
  type: ChangeType;
}

export interface DiffResult {
  blocks: DiffBlock[];
  leftLineMap: Map<number, DiffBlock>;
  rightLineMap: Map<number, DiffBlock>;
}

export type MergeDirection = 'left-to-right' | 'right-to-left';

export interface MergeAction {
  blockId: string;
  direction: MergeDirection;
  sourceLines: string[];
  targetInsertionIndex: number;
}

export type SupportedLanguage = 'plaintext' | 'json' | 'javascript' | 'typescript' | 'xml' | 'yaml' | 'html' | 'css' | 'markdown' | 'python' | 'java' | 'csharp' | 'sql' | 'shell';

export interface EditorConfig {
  language: SupportedLanguage;
  wordWrap: boolean;
  fontSize: number;
  minimap: boolean;
}
