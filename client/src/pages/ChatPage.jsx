import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { LuMenu, LuPanelLeftOpen, LuRotateCcw, LuSquarePen } from "react-icons/lu";
import { useAuth } from "../context/AuthContext";
import { api, errorMessage, streamChat } from "../lib/api";
import Sidebar from "../components/chat/Sidebar";
import Message from "../components/chat/Message";
import Composer from "../components/chat/Composer";
import EmptyState from "../components/chat/EmptyState";

const tmpId = (prefix) => `tmp-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export default function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, logout, deleteAccount } = useAuth();

  // Sidebar list
  const [conversations, setConversations] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("devmate:sidebar") === "collapsed");

  // Open conversation
  const [active, setActive] = useState(null); // { id, title, mode, messages }
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [mode, setMode] = useState("mentor");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");

  const abortRef = useRef(null);
  const skipLoadRef = useRef(null); // id we navigated to ourselves after creating it
  const composerRef = useRef(null);
  const scrollRef = useRef(null);
  const stickToBottomRef = useRef(true);

  // ---------- sidebar list ----------
  const loadList = useCallback(async (q = "") => {
    try {
      const { data } = await api.get("/conversations", { params: q ? { q } : {} });
      setConversations(data.conversations);
    } catch {
      /* keep the current list; the next action will surface errors */
    } finally {
      setListLoading(false);
    }
  }, []);

  const queryRef = useRef(query);
  queryRef.current = query;
  useEffect(() => {
    const t = setTimeout(() => loadList(query.trim()), query ? 250 : 0);
    return () => clearTimeout(t);
  }, [query, loadList]);

  // ---------- load the conversation in the URL ----------
  useEffect(() => {
    setError("");
    setLoadError("");
    if (!id) {
      abortRef.current?.abort();
      setActive(null);
      setMode("mentor");
      composerRef.current?.focus();
      return;
    }
    if (skipLoadRef.current === id) {
      skipLoadRef.current = null;
      return;
    }
    abortRef.current?.abort();
    let cancelled = false;
    setLoadingConversation(true);
    api
      .get(`/conversations/${id}`)
      .then(({ data }) => {
        if (cancelled) return;
        setActive(data.conversation);
        setMode(data.conversation.mode);
        stickToBottomRef.current = true;
      })
      .catch((err) => {
        if (cancelled) return;
        setActive(null);
        setLoadError(errorMessage(err));
      })
      .finally(() => !cancelled && setLoadingConversation(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    document.title = active?.title && active.id ? `${active.title} | Dev Mate` : "Dev Mate";
  }, [active?.title, active?.id]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // ---------- keep the newest text in view while it streams ----------
  const onScroll = () => {
    const el = scrollRef.current;
    if (el) stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottomRef.current) el.scrollTop = el.scrollHeight;
  }, [active?.messages, error]);

  // ---------- send / regenerate ----------
  const run = async ({ message, regenerate = false }) => {
    if (streaming) return;
    setError("");
    stickToBottomRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;
    const userTmp = message ? { id: tmpId("u"), role: "user", content: message } : null;
    const replyId = tmpId("m");
    let metaReceived = false;
    let conversationId = active?.id ?? null;

    const patchMessages = (fn) => setActive((prev) => (prev ? { ...prev, messages: fn(prev.messages) } : prev));

    setActive((prev) => {
      const base = prev ?? { id: null, title: "New chat", mode, messages: [] };
      const messages = [...base.messages];
      if (regenerate) while (messages.at(-1)?.role === "model") messages.pop();
      if (userTmp) messages.push(userTmp);
      messages.push({ id: replyId, role: "model", content: "", mode });
      return { ...base, mode, messages };
    });
    setStreaming(true);

    try {
      await streamChat(
        { conversationId, message, mode, regenerate },
        {
          onMeta: ({ conversation, userMessage }) => {
            metaReceived = true;
            conversationId = conversation.id;
            setActive((prev) => ({
              ...prev,
              id: conversation.id,
              title: conversation.title,
              messages: prev.messages.map((m) => (userTmp && m.id === userTmp.id ? userMessage : m)),
            }));
            setConversations((list) => [
              { ...conversation, updatedAt: new Date().toISOString() },
              ...list.filter((c) => c.id !== conversation.id),
            ]);
            if (conversation.isNew) {
              skipLoadRef.current = conversation.id;
              navigate(`/chat/${conversation.id}`);
            }
          },
          onDelta: ({ text }) =>
            patchMessages((msgs) => msgs.map((m) => (m.id === replyId ? { ...m, content: m.content + text } : m))),
          onTitle: ({ title }) => {
            setActive((prev) => (prev?.id === conversationId ? { ...prev, title } : prev));
            setConversations((list) => list.map((c) => (c.id === conversationId ? { ...c, title } : c)));
          },
          onError: ({ msg }) => setError(msg),
          onDone: ({ message: saved }) =>
            patchMessages((msgs) =>
              saved ? msgs.map((m) => (m.id === replyId ? saved : m)) : msgs.filter((m) => m.id !== replyId)
            ),
        },
        controller.signal
      );
    } catch (err) {
      if (err.name === "AbortError") {
        // Stopped: keep what arrived. The server saves the same partial reply.
        patchMessages((msgs) => msgs.map((m) => (m.id === replyId ? { ...m, stopped: true } : m)));
      } else {
        patchMessages((msgs) => msgs.filter((m) => m.id !== replyId && (metaReceived || m.id !== userTmp?.id)));
        // The server never saw this message, so put it back in the box.
        if (!metaReceived && message) composerRef.current?.fill(message);
        setError(err.message || errorMessage(err));
      }
    } finally {
      setStreaming(false);
      if (abortRef.current === controller) abortRef.current = null;
      loadList(queryRef.current.trim());
    }
  };

  const stop = () => abortRef.current?.abort();

  const lastMessage = active?.messages.at(-1);
  const canRetry = !streaming && error && active?.id && lastMessage?.role === "user";

  // ---------- conversation actions ----------
  const renameConversation = async (cid, title) => {
    setConversations((list) => list.map((c) => (c.id === cid ? { ...c, title } : c)));
    setActive((prev) => (prev?.id === cid ? { ...prev, title } : prev));
    await api.patch(`/conversations/${cid}`, { title }).catch((err) => {
      alert(errorMessage(err));
      loadList(queryRef.current.trim());
    });
  };

  const togglePin = async (c) => {
    setConversations((list) => list.map((x) => (x.id === c.id ? { ...x, pinned: !c.pinned } : x)));
    await api.patch(`/conversations/${c.id}`, { pinned: !c.pinned }).catch((err) => alert(errorMessage(err)));
    loadList(queryRef.current.trim());
  };

  const deleteConversation = async (c) => {
    if (!window.confirm(`Delete "${c.title}"? This can't be undone.`)) return;
    try {
      await api.delete(`/conversations/${c.id}`);
      setConversations((list) => list.filter((x) => x.id !== c.id));
      if (c.id === id) navigate("/chat");
    } catch (err) {
      alert(errorMessage(err));
    }
  };

  const deleteAll = async () => {
    if (!window.confirm("Delete all of your chats? This can't be undone.")) return;
    try {
      await api.delete("/conversations");
      setConversations([]);
      navigate("/chat");
    } catch (err) {
      alert(errorMessage(err));
    }
  };

  const removeAccount = async () => {
    if (!window.confirm("Delete your account and all of your chats? This can't be undone.")) return;
    try {
      await deleteAccount();
      navigate("/", { replace: true });
    } catch (err) {
      alert(errorMessage(err));
    }
  };

  const doLogout = async () => {
    abortRef.current?.abort();
    await logout();
    navigate("/", { replace: true });
  };

  const newChat = () => {
    setMobileOpen(false);
    navigate("/chat");
    composerRef.current?.focus();
  };

  const toggleCollapsed = (value) => {
    setCollapsed(value);
    localStorage.setItem("devmate:sidebar", value ? "collapsed" : "open");
  };

  const sidebarProps = {
    user,
    conversations,
    loading: listLoading,
    query,
    onQueryChange: setQuery,
    onNewChat: newChat,
    onRename: renameConversation,
    onTogglePin: togglePin,
    onDelete: deleteConversation,
    onDeleteAll: deleteAll,
    onDeleteAccount: removeAccount,
    onLogout: doLogout,
    onCloseMobile: () => setMobileOpen(false),
    onCollapse: () => toggleCollapsed(true),
  };

  const messages = active?.messages ?? [];
  const showEmpty = !id && !messages.length;

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* Desktop sidebar */}
      <div
        className={`hidden shrink-0 overflow-hidden transition-[width] duration-200 md:block ${collapsed ? "w-0" : "w-[17.5rem]"}`}
        inert={collapsed || undefined}
      >
        <div className="h-full w-[17.5rem]">
          <Sidebar {...sidebarProps} />
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Your chats">
          <button type="button" aria-label="Close sidebar" className="absolute inset-0 bg-ink/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[85%] max-w-[19rem]">
            <Sidebar {...sidebarProps} />
          </div>
        </div>
      )}

      <main className="graph-paper flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-paper/85 px-2.5 backdrop-blur sm:px-4">
          <button type="button" className="icon-btn md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open sidebar">
            <LuMenu className="size-5" />
          </button>
          {collapsed && (
            <button
              type="button"
              className="icon-btn hidden md:inline-flex"
              onClick={() => toggleCollapsed(false)}
              aria-label="Show sidebar"
              title="Show sidebar"
            >
              <LuPanelLeftOpen className="size-5" />
            </button>
          )}
          <h1 className="min-w-0 flex-1 truncate px-1.5 text-[15px] font-semibold">
            {active?.id ? active.title : "New chat"}
          </h1>
          <button
            type="button"
            className={`icon-btn ${collapsed ? "" : "md:hidden"}`}
            onClick={newChat}
            aria-label="New chat"
            title="New chat"
          >
            <LuSquarePen className="size-[18px]" />
          </button>
        </header>

        <div ref={scrollRef} onScroll={onScroll} className="thin-scroll flex flex-1 flex-col overflow-y-auto px-4 sm:px-6">
          {loadingConversation ? (
            <div className="mx-auto w-full max-w-[46rem] space-y-4 py-10" role="status" aria-label="Loading chat">
              <div className="ml-auto h-12 w-1/2 animate-pulse rounded-2xl bg-grid" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-grid" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-grid" />
            </div>
          ) : loadError ? (
            <div className="mx-auto max-w-md py-24 text-center">
              <p className="text-lg font-semibold">{loadError}</p>
              <button type="button" onClick={newChat} className="btn-ink mt-5">
                Start a new chat
              </button>
            </div>
          ) : showEmpty ? (
            <EmptyState
              name={user.name.split(" ")[0]}
              onPick={(m) => {
                setMode(m.id);
                composerRef.current?.fill(m.starter);
              }}
            />
          ) : (
            <div className="mx-auto w-full max-w-[46rem] space-y-8 py-8" aria-live="polite">
              {messages.map((m, i) => (
                <Message
                  key={m.id}
                  message={m}
                  streaming={streaming && i === messages.length - 1 && m.role === "model"}
                  isLast={i === messages.length - 1}
                  canRegenerate={!streaming && Boolean(active?.id)}
                  onRegenerate={() => run({ regenerate: true })}
                />
              ))}
              {error && (
                <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-alert/30 bg-alert-soft px-4 py-3 text-[15px] text-alert">
                  <span className="min-w-0 flex-1">{error}</span>
                  {canRetry && (
                    <button type="button" onClick={() => run({ regenerate: true })} className="btn-ghost py-1.5 text-alert hover:bg-alert/10">
                      <LuRotateCcw aria-hidden="true" /> Try again
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {!loadError && (
          <div className="shrink-0 px-3 pb-3 pt-1 sm:px-6 sm:pb-5">
            <div className="mx-auto w-full max-w-[46rem]">
              {error && showEmpty && (
                <p role="alert" className="mb-2 rounded-lg bg-alert-soft px-3 py-2 text-sm text-alert">
                  {error}
                </p>
              )}
              <Composer
                ref={composerRef}
                mode={mode}
                onModeChange={setMode}
                onSend={(text) => run({ message: text })}
                onStop={stop}
                streaming={streaming}
              />
              <p className="mt-2 text-center text-xs text-pencil">
                Dev Mate can be wrong. Run the code before you rely on it.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
