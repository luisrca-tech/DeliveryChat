export type ConversationSender = "visitor" | "assistant" | "operator";
export interface CinematicMessage {
  sender: ConversationSender;
  label: string;
  text: string;
}
const script: CinematicMessage[] = [
  {
    sender: "visitor",
    label: "Visitor",
    text: "Hi! How do I add chat to my website?",
  },
  {
    sender: "assistant",
    label: "AI assistant",
    text: "Start with your widget settings. Your team can help with setup.",
  },
  { sender: "visitor", label: "Visitor", text: "Could I speak with the team?" },
  {
    sender: "operator",
    label: "Team · Alex",
    text: "Hi! Alex here. Let's set it up together.",
  },
];
const revealAt = [0.25, 0.5, 0.66, 0.75];
const typingAt = [0.18, 0.38, 0.6, 0.7];
export function cinematicConversation(progress: number) {
  const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  const count = revealAt.filter((threshold) => p >= threshold).length;
  const typing =
    count < script.length && p >= typingAt[count] ? script[count].sender : null;
  return {
    messages: script.slice(0, count),
    typing,
    milestone: `${count}:${typing || "idle"}`,
  };
}
