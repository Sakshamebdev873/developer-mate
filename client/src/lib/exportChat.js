import { stripCare } from "./care";

/** A chat as Markdown: title, then each message under a "You" / "Dev Mate" heading. */
export function chatToMarkdown(conversation) {
  const lines = [`# ${conversation.title || "Dev Mate chat"}`, ""];
  if (conversation.createdAt) lines.push(`*Exported from Dev Mate. Started ${new Date(conversation.createdAt).toLocaleString()}.*`, "");
  for (const m of conversation.messages ?? []) {
    if (!m.content?.trim()) continue;
    lines.push(m.role === "user" ? "## You" : "## Dev Mate", "", m.role === "user" ? m.content : stripCare(m.content), "");
  }
  return `${lines.join("\n").trim()}\n`;
}

const slug = (s) =>
  (s || "chat")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "chat";

/** Saves text as a file through a temporary link. */
export function downloadText(text, filename, type = "text/markdown") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const exportChat = (conversation) => downloadText(chatToMarkdown(conversation), `${slug(conversation.title)}.md`);
