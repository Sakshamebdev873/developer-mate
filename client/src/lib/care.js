// Dev Mate opens a reply with "[care] …" when it acknowledges how the learner feels
// (see the well-being rules in services/gemini.js). The tag is never shown: the paragraph
// is highlighted instead.
const TAG = "[care]";

/** Split a reply into { care, body }. `care` is "" when the reply has no care line. */
export function splitCare(content = "") {
  const text = content.trimStart();
  // Mid-stream, the tag may have only partly arrived ("[ca"): show nothing yet.
  if (text.length < TAG.length && TAG.startsWith(text)) return { care: "", body: "" };
  if (!text.startsWith(TAG)) return { care: "", body: content };

  const rest = text.slice(TAG.length).trimStart();
  const end = rest.indexOf("\n\n");
  if (end === -1) return { care: rest.trim(), body: "" };
  return { care: rest.slice(0, end).trim(), body: rest.slice(end + 2) };
}

/** The reply as the learner should copy it: without the tag. */
export const stripCare = (content = "") => {
  const { care, body } = splitCare(content);
  return care ? `${care}\n\n${body}`.trim() : body;
};
