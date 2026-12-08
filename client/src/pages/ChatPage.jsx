import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { LuArrowDown, LuMenu, LuPanelLeftOpen, LuRotateCcw, LuSquarePen } from "react-icons/lu";
import { useAuth } from "../context/AuthContext";
import { api, errorMessage, streamChat } from "../lib/api";
import Sidebar from "../components/chat/Sidebar";
import Message from "../components/chat/Message";
import Composer from "../components/chat/Composer";
import EmptyState from "../components/chat/EmptyState";
import { useConfirm } from "../components/ConfirmDialog";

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
  const [awayFromBottom, setAwayFromBottom] = useState(false);
  const menuButtonRef = useRef(null);
  const drawerRef = useRef(null);
  const searchRef = useRef(null);
  const drawerSearchRef = useRef(null);
  const [dialog, confirm] = useConfirm();
  const notify = (body) => confirm({ title: "Something went wrong", body, confirmLabel: null });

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
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    stickToBottomRef.current = atBottom;
    setAwayFromBottom(!atBottom);
  };
  const jumpToLatest = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottomRef.current = true;
    setAwayFromBottom(false);
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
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
    setAwayFromBottom(false);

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
      notify(errorMessage(err));
      loadList(queryRef.current.trim());
    });
  };

  const togglePin = async (c) => {
    setConversations((list) => list.map((x) => (x.id === c.id ? { ...x, pinned: !c.pinned } : x)));
    await api.patch(`/conversations/${c.id}`, { pinned: !c.pinned }).catch((err) => notify(errorMessage(err)));
    loadList(queryRef.current.trim());
  };

  const deleteConversation = async (c) => {
    const ok = await confirm({ title: "Delete this chat?", body: `"${c.title}" will be deleted. This can't be undone.` });
    if (!ok) return;
    try {
      await api.delete(`/conversations/${c.id}`);
      setConversations((list) => list.filter((x) => x.id !== c.id));
      if (c.id === id) navigate("/chat");
    } catch (err) {
      notify(errorMessage(err));
    }
  };

  const deleteAll = async () => {
    const ok = await confirm({
      title: "Delete all chats?",
      body: "Every one of your chats will be deleted. This can't be undone.",
      confirmLabel: "Delete all",
    });
    if (!ok) return;
    try {
      await api.delete("/conversations");
      setConversations([]);
      navigate("/chat");
    } catch (err) {
      notify(errorMessage(err));
    }
  };

  const removeAccount = async () => {
    const ok = await confirm({
      title: "Delete your account?",
      body: "Your account and all of your chats will be deleted. This can't be undone.",
      confirmLabel: "Delete account",
    });
    if (!ok) return;
    try {
      await deleteAccount(); // RequireAuth then sends them home
    } catch (err) {
      notify(errorMessage(err));
    }
  };

  const doLogout = async () => {
    abortRef.current?.abort();
    await logout(); // RequireAuth then sends them home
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

  const closeDrawer = () => {
    setMobileOpen(false);
    requestAnimationFrame(() => menuButtonRef.current?.focus());
  };

  // Drawer: focus moves in on open; Escape closes it (menus inside stop Escape first).
  useEffect(() => {
    if (!mobileOpen) return;
    drawerRef.current?.querySelector("button, a, input")?.focus();
    // A confirmation dialog handles its own Escape.
    const onKey = (e) => e.key === "Escape" && !document.querySelector("dialog[open]") && closeDrawer();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  // Ctrl/⌘+K: search chats. Ctrl/⌘+Shift+O: new chat.
  const shortcutsRef = useRef({});
  shortcutsRef.current = {
    search: () => {
      const desktop = window.matchMedia("(min-width: 768px)").matches;
      if (desktop) {
        if (collapsed) toggleCollapsed(false);
        requestAnimationFrame(() => searchRef.current?.focus());
      } else {
        setMobileOpen(true);
        requestAnimationFrame(() => drawerSearchRef.current?.focus());
      }
    },
    newChat,
  };
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "k" && !e.shiftKey) {
        e.preventDefault();
        shortcutsRef.current.search();
      } else if (key === "o" && e.shiftKey) {
        e.preventDefault();
        shortcutsRef.current.newChat();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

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
    onCloseMobile: closeDrawer,
    onCollapse: () => toggleCollapsed(true),
  };

  const messages = active?.messages ?? [];
  const showEmpty = !id && !messages.length;
  const knownTitle = conversations.find((c) => c.id === id)?.title;
  const headerTitle = active?.id ? active.title : loadingConversation ? knownTitle || "Loading…" : "New chat";
  // The empty state has its own <h1>, so the header title steps down to a <p>.
  const TitleTag = showEmpty && !loadError ? "p" : "h1";

  return (
    <div className="flex h-dvh overflow-hidden bg-bg">
      {/* Desktop sidebar */}
      <div
        className={`hidden shrink-0 overflow-hidden transition-[width] duration-200 md:block ${collapsed ? "w-0" : "w-[17.5rem]"}`}
        inert={collapsed || undefined}
      >
        <div className="h-full w-[17.5rem]">
          <Sidebar ref={searchRef} {...sidebarProps} />
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Your chats">
          <div aria-hidden="true" className="absolute inset-0 bg-black/60" onClick={closeDrawer} />
          <div ref={drawerRef} className="absolute inset-y-0 left-0 w-[85%] max-w-[19rem]">
            <Sidebar ref={drawerSearchRef} variant="drawer" {...sidebarProps} />
          </div>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col" inert={mobileOpen || undefined}>
        <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-bg px-2.5 sm:px-4">
          <button
            ref={menuButtonRef}
            type="button"
            className="icon-btn md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open sidebar"
            title="Open sidebar"
          >
            <LuMenu />
          </button>
          {collapsed && (
            <button
              type="button"
              className="icon-btn hidden md:inline-flex"
              onClick={() => toggleCollapsed(false)}
              aria-label="Show sidebar"
              title="Show sidebar"
            >
              <LuPanelLeftOpen />
            </button>
          )}
          <TitleTag className="min-w-0 flex-1 truncate px-1.5 font-mono text-sm font-medium text-text">{headerTitle}</TitleTag>
          <button
            type="button"
            className={`icon-btn ${collapsed ? "" : "md:hidden"}`}
            onClick={newChat}
            aria-label="New chat"
            title="New chat (Ctrl+Shift+O)"
          >
            <LuSquarePen />
          </button>
        </header>

        <div ref={scrollRef} onScroll={onScroll} className="thin-scroll flex flex-1 flex-col overflow-y-auto px-4 sm:px-6">
          {loadingConversation ? (
            <div className="mx-auto w-full max-w-[46rem] space-y-4 py-8" role="status" aria-label="Loading chat">
              <div className="skeleton ml-auto h-12 w-1/2 rounded-lg" />
              <div className="skeleton h-3.5 w-3/4" />
              <div className="skeleton h-3.5 w-2/3" />
            </div>
          ) : loadError ? (
            <div className="mx-auto my-auto w-full max-w-[28rem] py-16">
              <p className="font-mono text-[13px] text-alert">error: couldn&apos;t open this chat</p>
              <p className="mt-2 text-text">{loadError}</p>
              <button type="button" onClick={newChat} className="btn-secondary mt-6">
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
                <div
                  role="alert"
                  className="flex flex-wrap items-center gap-3 rounded-md border border-alert/30 bg-alert-soft px-3.5 py-2.5 text-[15px] text-alert"
                >
                  <span className="min-w-0 flex-1">{error}</span>
                  {canRetry && (
                    <button type="button" onClick={() => run({ regenerate: true })} className="btn-ghost btn-compact text-alert">
                      <LuRotateCcw aria-hidden="true" className="size-4" /> Try again
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {!loadError && (
          <div className="relative shrink-0 bg-bg px-3 pb-3 pt-1 sm:px-6 sm:pb-5">
            {streaming && awayFromBottom && (
              <button
                type="button"
                onClick={jumpToLatest}
                className="btn-secondary btn-compact absolute -top-12 left-1/2 -translate-x-1/2 bg-surface"
              >
                <LuArrowDown aria-hidden="true" className="size-4" /> Jump to latest
              </button>
            )}
            <div className="mx-auto w-full max-w-[46rem]">
              {error && showEmpty && (
                <p
                  role="alert"
                  className="mb-2 rounded-md border border-alert/30 bg-alert-soft px-3.5 py-2.5 text-sm text-alert"
                >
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
              <p className="mt-2 text-center text-xs text-muted">
                Dev Mate can be wrong. Run the code before you rely on it.
              </p>
            </div>
          </div>
        )}
      </main>
      {dialog}
    </div>
  );
}
