import { useState, useEffect, useCallback } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Conversation, ChatClient } from "../chat-client";

interface NewFormState {
  visible: boolean;
  subject: string;
  creating: boolean;
}

export interface UseConversationListOptions {
  client: ChatClient;
  captureVisitorId: (id: string) => void;
  onConversationCreated?: (id: string) => void;
}

export interface UseConversationListResult {
  conversations: Conversation[];
  setConversations: Dispatch<SetStateAction<Conversation[]>>;
  selectedId: string | null;
  setSelectedId: Dispatch<SetStateAction<string | null>>;
  loadingConvs: boolean;
  loadError: string | null;
  createError: string | null;
  retryConversations: () => Promise<void>;
  newForm: NewFormState;
  showNewForm: () => void;
  hideNewForm: () => void;
  setNewSubject: (subject: string) => void;
  handleCreateConversation: (e: React.FormEvent) => Promise<void>;
}

export function useConversationList({
  client,
  captureVisitorId,
  onConversationCreated,
}: UseConversationListOptions): UseConversationListResult {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [newForm, setNewForm] = useState<NewFormState>({
    visible: false,
    subject: "",
    creating: false,
  });

  const retryConversations = useCallback(async () => {
    setLoadingConvs(true);
    setLoadError(null);
    try {
      const { conversations: convs, visitorUserId: vid } = await client.listConversations();
      setConversations(convs);
      captureVisitorId(vid);
    } catch {
      setLoadError("We could not load your conversations. Please try again.");
    } finally {
      setLoadingConvs(false);
    }
  }, [client, captureVisitorId]);

  useEffect(() => { void retryConversations(); }, [retryConversations]);

  const showNewForm = useCallback(
    () => setNewForm((f) => ({ ...f, visible: true })),
    [],
  );

  const hideNewForm = useCallback(
    () => setNewForm({ visible: false, subject: "", creating: false }),
    [],
  );

  const setNewSubject = useCallback(
    (subject: string) => setNewForm((f) => ({ ...f, subject })),
    [],
  );

  const handleCreateConversation = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setCreateError(null);
      setNewForm((f) => {
        const subject = f.subject.trim() || undefined;
        void (async () => {
          try {
            const { conversation } = await client.createConversation(subject);
            const visitor = conversation.participants?.find(
              (p) => p.role === "visitor",
            );
            if (visitor) captureVisitorId(visitor.userId);
            setConversations((prev) => [conversation, ...prev]);
            if (onConversationCreated) {
              onConversationCreated(conversation.id);
            } else {
              setSelectedId(conversation.id);
            }
            setNewForm({ visible: false, subject: "", creating: false });
          } catch {
            setCreateError("We could not start the conversation. Please try again.");
            setNewForm((prev) => ({ ...prev, creating: false }));
          }
        })();
        return { ...f, creating: true };
      });
    },
    [client, captureVisitorId, onConversationCreated],
  );

  return {
    conversations,
    setConversations,
    selectedId,
    setSelectedId,
    loadingConvs,
    loadError,
    createError,
    retryConversations,
    newForm,
    showNewForm,
    hideNewForm,
    setNewSubject,
    handleCreateConversation,
  };
}
