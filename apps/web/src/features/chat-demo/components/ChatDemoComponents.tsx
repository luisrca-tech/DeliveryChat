import type { RefObject } from "react";
import { Button } from "@repo/ui/components/ui/button";
import { Input } from "@repo/ui/components/ui/input";
import { ScrollArea } from "@repo/ui/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/ui/dropdown-menu";
import {
  MessageCircle,
  Plus,
  X,
  Send,
  Wifi,
  WifiOff,
  MoreHorizontal,
  Copy,
  Pencil,
  Trash2,
  Check,
  User,
  Bot,
} from "lucide-react";
import { cn } from "@repo/ui/lib/utils";
import type { ContentFormat } from "@repo/types";
import type { Conversation } from "../chat-client";
import type { OptimisticMessage } from "../lib/wsMessageReducer";
import type { EditingState } from "../hooks/useMessageEdit";
import { isLexicalMessage } from "../lib/isLexicalMessage";
import { LexicalEditor, type EditorHandle } from "@repo/lexical-utils/react";
import { serializeLexicalJsonToHtml } from "@repo/lexical-utils";

type WsStatus = "connecting" | "connected" | "disconnected";

interface NewFormState {
  visible: boolean;
  subject: string;
  creating: boolean;
}

// --- Small display components ---

export function StatusBadge({ status }: { status: string }) {
  const classes: Record<string, string> = {
    active: "bg-green-500/15 text-green-600 border-green-500/20",
    pending: "bg-yellow-500/15 text-yellow-600 border-yellow-500/20",
    closed: "bg-gray-500/15 text-gray-500 border-gray-500/20",
  };
  return (
    <span
      className={cn(
        "text-[9px] px-1 py-0.5 rounded border flex-shrink-0 capitalize",
        classes[status] ?? "bg-gray-500/15 text-gray-500 border-gray-500/20",
      )}
    >
      {status}
    </span>
  );
}

export function ConnectionDot({ status }: { status: WsStatus }) {
  const label = status === "connected" ? "Connected" : status === "connecting" ? "Connecting" : "Disconnected";
  return (
    <span role="status" aria-label={`Chat connection: ${label}`}>
      {status === "connected" ? (
        <Wifi aria-hidden="true" className="h-3 w-3 text-green-500 flex-shrink-0" />
      ) : status === "connecting" ? (
        <Wifi aria-hidden="true" className="h-3 w-3 text-yellow-500 flex-shrink-0 animate-pulse" />
      ) : (
        <WifiOff aria-hidden="true" className="h-3 w-3 text-muted-foreground/50 flex-shrink-0" />
      )}
    </span>
  );
}

export function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="inline-flex items-center justify-center h-4 min-w-[1rem] px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-semibold flex-shrink-0">
      {count > 99 ? "99+" : count}
    </span>
  );
}

// --- Conversation list panel ---

export interface ConversationListPanelProps {
  conversations: Conversation[];
  selectedId: string | null;
  loadingConvs: boolean;
  loadError?: string | null;
  createError?: string | null;
  retryConversations?: () => Promise<void>;
  unreadCounts: Record<string, number>;
  newForm: NewFormState;
  onSelect: (id: string) => void;
  showNewForm: () => void;
  hideNewForm: () => void;
  setNewSubject: (subject: string) => void;
  handleCreateConversation: (e: React.FormEvent) => Promise<void>;
}

export function ConversationListPanel({
  conversations,
  selectedId,
  loadingConvs,
  loadError,
  createError,
  retryConversations,
  unreadCounts,
  newForm,
  onSelect,
  showNewForm,
  hideNewForm,
  setNewSubject,
  handleCreateConversation,
}: ConversationListPanelProps) {
  return (
    <div className="demo-conversation-list w-[240px] flex-shrink-0 border-r border-border flex flex-col">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <span className="text-xs font-semibold text-foreground">
          Conversations
        </span>
        {!newForm.visible && (
          <Button
            size="icon"
            variant="ghost"
            className="h-6 w-6"
            aria-label="New conversation"
            data-demo-focus
            onClick={showNewForm}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {newForm.visible && (
        <form
          onSubmit={handleCreateConversation}
          className="p-2 border-b border-border space-y-1.5"
        >
          <Input
            autoFocus
            placeholder="Subject (optional)…"
            aria-label="Conversation subject (optional)"
            value={newForm.subject}
            onChange={(e) => setNewSubject(e.target.value)}
            className="h-7 text-xs"
          />
          {createError && <p role="alert" className="text-xs text-destructive">{createError}</p>}
          <div className="flex gap-1">
            <Button
              type="submit"
              size="sm"
              className="flex-1 h-6 text-xs"
              disabled={newForm.creating}
            >
              {newForm.creating ? "Creating…" : createError ? "Try again" : "Start chat"}
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              aria-label="Cancel new conversation"
              onClick={hideNewForm}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </form>
      )}

      {loadError && (
        <div className="p-3 space-y-2">
          <p role="alert" className="text-xs text-destructive">{loadError}</p>
          <Button type="button" size="sm" onClick={() => void retryConversations?.()}>Retry conversations</Button>
        </div>
      )}
      <ScrollArea className="flex-1">
        {loadingConvs ? (
          <div className="p-2 space-y-1.5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 rounded-md bg-muted/50 animate-pulse"
              />
            ))}
          </div>
        ) : loadError ? null : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-28 gap-2 text-muted-foreground">
            <MessageCircle className="h-5 w-5 opacity-30" />
            <p className="text-[11px] opacity-50">No conversations yet</p>
          </div>
        ) : (
          <div className="p-1.5 space-y-0.5">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => onSelect(conv.id)}
                className={cn(
                  "w-full text-left rounded-md px-2 py-1.5 hover:bg-accent/60 transition-colors",
                  selectedId === conv.id && "bg-accent",
                )}
              >
                <div className="flex items-start gap-1.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-medium truncate">
                      {conv.subject || "No subject"}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {new Date(conv.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <UnreadBadge count={unreadCounts[conv.id] ?? 0} />
                    <StatusBadge status={conv.status} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

// --- Message thread panel ---

export interface MessageThreadPanelProps {
  messages: OptimisticMessage[];
  conversation: Conversation | undefined;
  wsStatus: WsStatus;
  loadingMsgs: boolean;
  visitorUserId: string | null;
  operatorTypingName: string | null;
  sendError: string | null;
  sending: boolean;
  editingState: EditingState | null;
  messagesEndRef: RefObject<HTMLDivElement | null>;
  editorHandleRef: React.MutableRefObject<EditorHandle | null>;
  handleSend: (content: string, contentFormat: ContentFormat) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
  handleStartEdit: (msg: OptimisticMessage) => void;
  handleCancelEdit: () => void;
  setEditingContent: (content: string) => void;
  handleSaveEdit: (
    msg: OptimisticMessage,
    content?: string,
    contentFormat?: ContentFormat,
  ) => Promise<void>;
  onRequestDelete: (msg: OptimisticMessage) => void;
  handleEditKeyDown: (
    e: React.KeyboardEvent<HTMLInputElement>,
    msg: OptimisticMessage,
  ) => void;
  handoffHidden: boolean;
  handoffDisabled: boolean;
  handoffError: string | null;
  onRequestHuman: () => void;
  /** `settings.ai.assistantLabel`; defaults to "AI Assistant". */
  aiAssistantLabel?: string;
}

export function MessageThreadPanel({
  messages,
  conversation,
  wsStatus,
  loadingMsgs,
  visitorUserId,
  operatorTypingName,
  sendError,
  sending,
  editingState,
  messagesEndRef,
  editorHandleRef,
  handleSend,
  onTypingStart,
  onTypingStop,
  handleStartEdit,
  handleCancelEdit,
  setEditingContent,
  handleSaveEdit,
  onRequestDelete,
  handleEditKeyDown,
  handoffHidden,
  handoffDisabled,
  handoffError,
  onRequestHuman,
  aiAssistantLabel,
}: MessageThreadPanelProps) {
  if (!conversation) {
    return (
      <div className="demo-message-thread flex-1 flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <MessageCircle className="h-8 w-8 opacity-20" />
        <p className="text-xs opacity-50">
          Select a conversation or start a new one
        </p>
      </div>
    );
  }

  return (
    <div className="demo-message-thread flex-1 flex flex-col min-w-0">
      <div className="px-3 py-2 border-b border-border flex items-center gap-2">
        <MessageCircle className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
        <p className="text-[11px] font-medium truncate flex-1">
          {conversation.subject || "No subject"}
        </p>
        {!handoffHidden && (
          <button
            type="button"
            onClick={onRequestHuman}
            disabled={handoffDisabled}
            title={
              handoffDisabled
                ? "A team member is already handling this conversation"
                : "Connect with a team member"
            }
            className="human-handoff-btn flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <User className="h-3 w-3" />
            Talk to a human
          </button>
        )}
        <ConnectionDot status={wsStatus} />
        <StatusBadge status={conversation.status} />
      </div>

      {handoffError && (
        <div
          role="alert"
          className="px-3 py-1 text-[10px] text-destructive border-b border-border"
        >
          {handoffError}
        </div>
      )}

      <ScrollArea className="flex-1 px-3 py-2">
        {loadingMsgs ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={cn(
                  "h-7 w-40 rounded-lg bg-muted/50 animate-pulse",
                  i % 2 === 0 && "ml-auto",
                )}
              />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-[11px] text-muted-foreground opacity-50">
            No messages yet
          </div>
        ) : (
          <div className="space-y-1.5">
            {messages.map((msg) => {
              if (msg.type === "system") {
                return (
                  <div key={msg.id} className="flex justify-center py-1">
                    <span className="text-[10px] text-muted-foreground italic">
                      {msg.content}
                    </span>
                  </div>
                );
              }

              const isVisitor =
                msg.senderId === visitorUserId ||
                (msg.pending && msg.clientId !== undefined);
              const canModify =
                isVisitor &&
                !msg.pending &&
                Date.now() - new Date(msg.createdAt).getTime() < 15 * 60 * 1000;
              const isEditing = editingState?.id === msg.id;
              const isLexical = isLexicalMessage(msg);
              // AI bubbles carry a visual distinction from human ones — the
              // same border + avatar + label the widget uses. This is legally
              // required disclosure, not decoration.
              const isAi = msg.authorType === "ai";

              return (
                <div
                  key={msg.clientId ?? msg.id}
                  className={cn(
                    "flex group w-full min-w-0",
                    isVisitor ? "justify-end" : "justify-start",
                  )}
                >
                  {isEditing ? (
                    isLexical ? (
                      <div className="max-w-[80%]">
                        <LexicalEditor
                          mode="inline"
                          initialJson={msg.content}
                          onSave={(json) =>
                            void handleSaveEdit(msg, json, "lexical")
                          }
                          onCancel={handleCancelEdit}
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 max-w-[80%]">
                        <Input
                          autoFocus
                          aria-label="Edit message"
                          value={editingState.content}
                          onChange={(e) => setEditingContent(e.target.value)}
                          onKeyDown={(e) => handleEditKeyDown(e, msg)}
                          className="h-7 text-xs"
                          disabled={editingState.saving}
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 flex-shrink-0"
                          aria-label="Save message edit"
                          onClick={() => void handleSaveEdit(msg)}
                          disabled={editingState.saving}
                        >
                          <Check className="h-3 w-3" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 flex-shrink-0"
                          aria-label="Cancel message edit"
                          onClick={handleCancelEdit}
                          disabled={editingState.saving}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    )
                  ) : (
                    <div className="flex w-fit max-w-[72%] shrink-0 items-end gap-1 min-w-0">
                      {isAi && (
                        <div
                          aria-hidden="true"
                          data-testid="ai-avatar"
                          className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
                        >
                          <Bot className="h-3.5 w-3.5" />
                        </div>
                      )}
                      {canModify && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Message actions"
                              className="h-5 w-5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                            >
                              <MoreHorizontal className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="start"
                            className="min-w-[120px]"
                          >
                            <DropdownMenuItem
                              onClick={() =>
                                navigator.clipboard.writeText(msg.content)
                              }
                            >
                              <Copy className="h-3.5 w-3.5 mr-2" />
                              Copy
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleStartEdit(msg)}
                            >
                              <Pencil className="h-3.5 w-3.5 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => onRequestDelete(msg)}
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                      <div
                        className={cn(
                          "min-w-0 max-w-full break-words rounded-lg px-2.5 py-1.5 text-[11px] leading-relaxed transition-opacity",
                          isVisitor
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-foreground",
                          isAi && "border border-primary",
                          msg.pending && "opacity-60",
                        )}
                      >
                        {isAi && (
                          <span className="mb-0.5 block text-[10px] font-semibold text-primary">
                            {aiAssistantLabel ?? "AI Assistant"}
                          </span>
                        )}
                        {isLexical
                          ? (() => {
                              const html =
                                msg.contentHtml ??
                                serializeLexicalJsonToHtml(msg.content);
                              if (html) {
                                return (
                                  <div
                                    className={cn(
                                      "rich-text-content",
                                      isVisitor
                                        ? "rich-text-content--self"
                                        : "rich-text-content--other",
                                    )}
                                    dangerouslySetInnerHTML={{ __html: html }}
                                  />
                                );
                              }
                              return msg.content;
                            })()
                          : msg.content}
                        {msg.editedAt && (
                          <span className="ml-1 text-[9px] opacity-60">
                            (edited)
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </ScrollArea>

      {conversation.status === "closed" ? (
        <div className="p-3 border-t border-border bg-muted/30 text-center">
          <p className="text-xs text-muted-foreground">
            This conversation has been resolved
          </p>
        </div>
      ) : (
        <div className="border-t border-border p-2 space-y-1">
          {operatorTypingName && (
            <p className="text-[10px] text-muted-foreground px-1 italic">
              {operatorTypingName} is typing…
            </p>
          )}
          {sendError && (
            <p className="text-[10px] text-destructive px-1">{sendError}</p>
          )}
          <div className="flex gap-1.5 items-end">
            <LexicalEditor
              onSend={handleSend}
              onTypingStart={onTypingStart}
              onTypingStop={onTypingStop}
              disabled={sending}
              editorHandleRef={editorHandleRef}
              contentClassName="text-xs"
            />
            <Button
              type="button"
              size="icon"
              className="h-7 w-7 shrink-0"
              disabled={sending}
              aria-label="Send message"
              onClick={() => editorHandleRef.current?.triggerSend()}
            >
              <Send className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
