'use client';

import React, { useRef, useCallback } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import type { SupportedLanguage } from '@/types/diff';
import type * as Monaco from 'monaco-editor';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: SupportedLanguage;
  wordWrap: boolean;
  fontSize: number;
  side: 'left' | 'right';
  readOnly?: boolean;
}

export default function CodeEditor({
  value,
  onChange,
  language,
  wordWrap,
  fontSize,
  side,
  readOnly = false,
}: CodeEditorProps) {
  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);

  const handleMount: OnMount = useCallback((editor) => {
    editorRef.current = editor;
    // Configure editor to preserve whitespace
    editor.updateOptions({
      renderWhitespace: 'boundary',
      trimAutoWhitespace: false,
    });
  }, []);

  const handleChange = useCallback(
    (val: string | undefined) => {
      // Pass the raw value without any modification
      onChange(val ?? '');
    },
    [onChange]
  );

  return (
    <div className="h-full w-full" id={`editor-${side}`}>
      <Editor
        height="100%"
        language={language === 'shell' ? 'shell' : language}
        value={value}
        onChange={handleChange}
        onMount={handleMount}
        theme="vs-dark"
        options={{
          fontSize,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace",
          fontLigatures: true,
          lineNumbers: 'on',
          wordWrap: wordWrap ? 'on' : 'off',
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          renderWhitespace: 'boundary',
          trimAutoWhitespace: false,
          tabSize: 2,
          detectIndentation: false,
          insertSpaces: true,
          readOnly,
          domReadOnly: readOnly,
          glyphMargin: false,
          folding: true,
          lineDecorationsWidth: 5,
          lineNumbersMinChars: 3,
          padding: { top: 8, bottom: 8 },
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          contextmenu: true,
          suggest: {
            showWords: false,
          },
          quickSuggestions: false,
          parameterHints: { enabled: false },
          formatOnPaste: false,
          formatOnType: false,
          autoClosingBrackets: 'never',
          autoClosingQuotes: 'never',
          autoIndent: 'none',
          overviewRulerLanes: 0,
          hideCursorInOverviewRuler: true,
          overviewRulerBorder: false,
          scrollbar: {
            verticalSliderSize: 8,
            horizontalSliderSize: 8,
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8,
          },
        }}
      />
    </div>
  );
}
