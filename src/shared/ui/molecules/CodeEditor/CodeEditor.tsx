import { useState, type CSSProperties } from "react";
import Editor from "@monaco-editor/react";

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  readOnly?: boolean;
  height?: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  title?: string;
}

// 모바일에서 에디터가 화면을 다 차지하면 페이지를 스크롤할 자리가 없어 화면 높이의 55%까지만 쓴다
const EDITOR_HEIGHT_CLASS = "h-[min(var(--editor-height),55vh)] sm:h-[var(--editor-height)]";

export default function CodeEditor({
  value,
  onChange,
  language = "python",
  readOnly = false,
  height = "600px",
  collapsible = false,
  defaultCollapsed = false,
  title,
}: CodeEditorProps) {
  const heightStyle = { "--editor-height": height } as CSSProperties;
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  if (collapsible) {
    return (
      <div className="w-full border border-border rounded-md overflow-hidden bg-[#1e1e1e]">
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-full flex items-center justify-between px-4 py-3 text-left text-gray-300 hover:bg-[#2d2d2d] transition-colors"
        >
          <span className="text-sm font-medium">{title || "코드"}</span>
          <svg
            className={`w-4 h-4 transition-transform ${isCollapsed ? "" : "rotate-180"}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>
        {!isCollapsed && (
          <div className="py-3">
            <div className={EDITOR_HEIGHT_CLASS} style={heightStyle}>
              <Editor
                height="100%"
                language={language}
                value={value}
                onChange={(newValue) => onChange(newValue || "")}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: "on",
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  wordWrap: "on",
                  readOnly,
                }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="border border-border rounded-md overflow-hidden bg-[#1e1e1e] py-3">
      <div className={EDITOR_HEIGHT_CLASS} style={heightStyle}>
        <Editor
          height="100%"
          language={language}
          value={value}
          onChange={(newValue) => onChange(newValue || "")}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: "on",
            readOnly,
          }}
        />
      </div>
    </div>
  );
}
