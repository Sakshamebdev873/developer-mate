import { useState } from "react";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash";
import c from "react-syntax-highlighter/dist/esm/languages/prism/c";
import diff from "react-syntax-highlighter/dist/esm/languages/prism/diff";
import cpp from "react-syntax-highlighter/dist/esm/languages/prism/cpp";
import csharp from "react-syntax-highlighter/dist/esm/languages/prism/csharp";
import css from "react-syntax-highlighter/dist/esm/languages/prism/css";
import go from "react-syntax-highlighter/dist/esm/languages/prism/go";
import java from "react-syntax-highlighter/dist/esm/languages/prism/java";
import javascript from "react-syntax-highlighter/dist/esm/languages/prism/javascript";
import json from "react-syntax-highlighter/dist/esm/languages/prism/json";
import jsx from "react-syntax-highlighter/dist/esm/languages/prism/jsx";
import kotlin from "react-syntax-highlighter/dist/esm/languages/prism/kotlin";
import markdown from "react-syntax-highlighter/dist/esm/languages/prism/markdown";
import markup from "react-syntax-highlighter/dist/esm/languages/prism/markup";
import php from "react-syntax-highlighter/dist/esm/languages/prism/php";
import python from "react-syntax-highlighter/dist/esm/languages/prism/python";
import ruby from "react-syntax-highlighter/dist/esm/languages/prism/ruby";
import rust from "react-syntax-highlighter/dist/esm/languages/prism/rust";
import sql from "react-syntax-highlighter/dist/esm/languages/prism/sql";
import swift from "react-syntax-highlighter/dist/esm/languages/prism/swift";
import tsx from "react-syntax-highlighter/dist/esm/languages/prism/tsx";
import typescript from "react-syntax-highlighter/dist/esm/languages/prism/typescript";
import yaml from "react-syntax-highlighter/dist/esm/languages/prism/yaml";
import { LuCheck, LuCopy } from "react-icons/lu";

// Only the languages beginners use most, to keep the bundle small. Others render as plain text.
const LANGUAGES = {
  bash, c, cpp, csharp, diff, css, go, java, javascript, json, jsx, kotlin, markdown, markup,
  php, python, ruby, rust, sql, swift, tsx, typescript, yaml,
};
const ALIASES = {
  js: "javascript", mjs: "javascript", ts: "typescript", py: "python", sh: "bash", shell: "bash",
  zsh: "bash", console: "bash", html: "markup", xml: "markup", svg: "markup", "c++": "cpp",
  cs: "csharp", "c#": "csharp", rb: "ruby", rs: "rust", kt: "kotlin", yml: "yaml", md: "markdown", patch: "diff",
};
Object.entries(LANGUAGES).forEach(([name, lang]) => SyntaxHighlighter.registerLanguage(name, lang));

// Terminal Amber syntax colours (docs/design/components.md → Code block).
// Comments stay upright and readable: beginners learn a lot from them.
const C = {
  plain: "#D6D3C9",
  comment: "#9A978C",
  keyword: "#C9A0DC",
  string: "#A8D5B5",
  number: "#E8B77A",
  fn: "#8FC1E3",
  type: "#F2A93B",
  operator: "#B9B6AB",
};
const base = {
  color: C.plain,
  background: "transparent",
  fontFamily: "var(--font-mono)",
  fontSize: "13.5px",
  lineHeight: 1.7,
  textAlign: "left",
  whiteSpace: "pre",
  wordSpacing: "normal",
  wordBreak: "normal",
  tabSize: 2,
  hyphens: "none",
};
const theme = {
  'code[class*="language-"]': base,
  'pre[class*="language-"]': { ...base, margin: 0, padding: "14px 16px", overflow: "auto" },
  comment: { color: C.comment },
  prolog: { color: C.comment },
  doctype: { color: C.comment },
  cdata: { color: C.comment },
  punctuation: { color: C.plain },
  keyword: { color: C.keyword },
  atrule: { color: C.keyword },
  important: { color: C.keyword },
  selector: { color: C.keyword },
  tag: { color: C.keyword },
  string: { color: C.string },
  char: { color: C.string },
  "attr-value": { color: C.string },
  regex: { color: C.string },
  url: { color: C.string },
  number: { color: C.number },
  boolean: { color: C.number },
  constant: { color: C.number },
  symbol: { color: C.number },
  function: { color: C.fn },
  "attr-name": { color: C.fn },
  property: { color: C.fn },
  "class-name": { color: C.type },
  builtin: { color: C.type },
  namespace: { color: C.type },
  "maybe-class-name": { color: C.type },
  operator: { color: C.operator },
  entity: { color: C.operator },
  variable: { color: C.plain },
  // Diff blocks: the whole line is tinted, the +/- stays as its gutter.
  inserted: { color: "#A8D5B5", background: "#16211B", display: "inline-block", minWidth: "100%" },
  deleted: { color: "#F28B82", background: "#2A1614", display: "inline-block", minWidth: "100%" },
  bold: { fontWeight: 700 },
  italic: { fontStyle: "normal" },
};

const resolveLanguage = (lang) => {
  const key = lang?.toLowerCase();
  if (!key) return "text";
  const name = ALIASES[key] || key;
  return LANGUAGES[name] ? name : "text";
};

export default function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the code is still selectable */
    }
  };

  return (
    <div className="overflow-hidden rounded-md border border-line bg-code-bg">
      <div className="flex h-9 items-center justify-between border-b border-line pl-4 pr-1">
        <span className="font-mono text-xs text-muted">{language || "code"}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 font-mono text-xs text-muted transition-colors duration-[120ms] hover:bg-raised hover:text-text"
        >
          {copied ? <LuCheck aria-hidden="true" className="size-3.5" /> : <LuCopy aria-hidden="true" className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <SyntaxHighlighter
        language={resolveLanguage(language)}
        style={theme}
        className="thin-scroll"
        customStyle={{ margin: 0, background: "transparent", padding: "14px 16px" }}
        codeTagProps={{ style: { fontFamily: "var(--font-mono)", background: "transparent" } }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
