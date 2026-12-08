import { useState } from "react";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import oneDark from "react-syntax-highlighter/dist/esm/styles/prism/one-dark";
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash";
import c from "react-syntax-highlighter/dist/esm/languages/prism/c";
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
  bash, c, cpp, csharp, css, go, java, javascript, json, jsx, kotlin, markdown, markup,
  php, python, ruby, rust, sql, swift, tsx, typescript, yaml,
};
const ALIASES = {
  js: "javascript", mjs: "javascript", ts: "typescript", py: "python", sh: "bash", shell: "bash",
  zsh: "bash", console: "bash", html: "markup", xml: "markup", svg: "markup", "c++": "cpp",
  cs: "csharp", "c#": "csharp", rb: "ruby", rs: "rust", kt: "kotlin", yml: "yaml", md: "markdown",
};
Object.entries(LANGUAGES).forEach(([name, lang]) => SyntaxHighlighter.registerLanguage(name, lang));

// One Dark with brighter, upright comments: beginners learn a lot from the comments.
const theme = {
  ...oneDark,
  comment: { color: "#9aa6c0", fontStyle: "normal" },
  prolog: { color: "#9aa6c0" },
  'pre[class*="language-"]': { ...oneDark['pre[class*="language-"]'], background: "transparent", textShadow: "none" },
  'code[class*="language-"]': { ...oneDark['code[class*="language-"]'], background: "transparent", textShadow: "none" },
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
    <div className="overflow-hidden rounded-lg bg-slate">
      <div className="flex items-center justify-between border-b border-white/10 py-1 pl-4 pr-1.5">
        <span className="font-mono text-xs text-[#9aa5bf]">{language || "code"}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[#c9d2e6] transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? <LuCheck aria-hidden="true" /> : <LuCopy aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <SyntaxHighlighter
        language={resolveLanguage(language)}
        style={theme}
        customStyle={{ margin: 0, background: "transparent", padding: "14px 16px", fontSize: "13.5px", lineHeight: 1.65 }}
        codeTagProps={{ style: { fontFamily: "var(--font-mono)", background: "transparent" } }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
