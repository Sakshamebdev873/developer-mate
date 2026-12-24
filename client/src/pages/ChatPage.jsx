import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { LuArrowDown, LuDownload, LuMenu, LuNotebookPen, LuPanelLeftOpen, LuRotateCcw, LuSquarePen } from "react-icons/lu";
import { useAuth } from "../context/AuthContext";
import { api, DEFAULT_CONFIG, errorMessage, loadConfig, streamChat } from "../lib/api";
import { ChatActionsContext } from "../lib/chatActions";
import { exportChat } from "../lib/exportChat";
import { MODES } from "../lib/modes";
import { HELP_LEVELS } from "../lib/learning";
import Sidebar from "../components/chat/Sidebar";
import Message from "../components/chat/Message";
import Composer from "../components/chat/Composer";
import RecapCard from "../components/chat/RecapCard";
import EmptyState from "../components/chat/EmptyState";
import { useConfirm } from "../components/ConfirmDialog";
import AgeGate from "../components/AgeGate";
import Onboarding from "../components/Onboarding";
import SettingsDialog from "../components/SettingsDialog";
import ErrorBoundary from "../components/ErrorBoundary";
import { useToast } from "../components/Toast";

const tmpId = (prefix) => `tmp-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export default function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, confirmAge, logout, updateMe } = useAuth();
  const defaultHelp = user?.profile?.defaultHelp ?? "show";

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
  const [helpLevel, setHelpLevel] = useState(defaultHelp);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const [recapBusy, setRecapBusy] = useState(false);

  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [usage, setUsage] = useState(null); // { used, limit, remaining }
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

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
  const [toast, showToast] = useToast();
  const notify = (body) => confirm({ title: "Something went wrong", body, confirmLabel: null });

  useEffect(() => {
    loadConfig().then(setConfig);
    api
      .get("/chat/usage")
      .then(({ data }) => setUsage(data))
      .catch(() => {});
  }, []);

  // ---------- sidebar list ----------
  const listRequest = useRef(0);
  const loadList = useCallback(async (q = "") => {
    const request = ++listRequest.current;
    try {
      const { data } = await api.get("/conversations", { params: q ? { q } : {} });
      // While typing in the search box, a slow older answer must not replace a newer one.
      if (request === listRequest.current) setConversations(data.conversations);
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

  const defaultHelpRef = useRef(defaultHelp);
  defaultHelpRef.current = defaultHelp;

  const applyRemaining = (remaining) => {
    if (remaining != null) setUsage((u) => (u?.limit ? { ...u, remaining, used: u.limit - remaining } : u));
  };

  // ---------- load the conversation in the URL ----------
  useEffect(() => {
    setError("");
    setLoadError("");
    if (!id) {
      abortRef.current?.abort();
      setActive(null);
      setMode("mentor");
      setHelpLevel(defaultHelpRef.current);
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
        setHelpLevel(data.conversation.helpLevel ?? "show");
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

  // Deep links: /chat?mode=debug&prompt=… opens a new chat in that mode with the box filled in,
  // so a README or a teacher can share a starting point. Must stay below the effect above, which
  // resets the mode and help level for a new chat.
  useEffect(() => {
    if (id) return;
    const linkMode = searchParams.get("mode");
    const prompt = searchParams.get("prompt");
    const linkHelp = searchParams.get("help");
    if (!linkMode && !prompt && !linkHelp) return;
    if (MODES.some((m) => m.id === linkMode)) setMode(linkMode);
    if (HELP_LEVELS.some((h) => h.id === linkHelp)) setHelpLevel(linkHelp);
    if (prompt) requestAnimationFrame(() => composerRef.current?.fill(prompt.slice(0, DEFAULT_CONFIG.maxMessageLength)));
    setSearchParams({}, { replace: true });
  }, [id, searchParams, setSearchParams]);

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
  }, [active?.messages, active?.recap, error]);

  // ---------- send / regenerate ----------
  const run = async ({ message, regenerate = false, depth, editMessageId, helpLevel: levelOverride }) => {
    if (streaming) return;
    const level = levelOverride ?? helpLevel;
    setError("");
    setAnnouncement("");
    stickToBottomRef.current = true;
    setAwayFromBottom(false);

    const controller = new AbortController();
    abortRef.current = controller;
    const userTmp = message && !editMessageId ? { id: tmpId("u"), role: "user", content: message } : null;
    const replyId = tmpId("m");
    const before = active;
    let metaReceived = false;
    let received = ""; // the reply so far
    let failed = false;
    let conversationId = active?.id ?? null;

    const patchMessages = (fn) => setActive((prev) => (prev ? { ...prev, messages: fn(prev.messages) } : prev));

    setActive((prev) => {
      const base = prev ?? { id: null, title: "New chat", mode, messages: [] };
      let messages = [...base.messages];
      if (editMessageId) {
        const index = messages.findIndex((m) => m.id === editMessageId);
        messages = [...messages.slice(0, index), { ...messages[index], content: message, edited: true }];
      }
      if (regenerate) while (messages.at(-1)?.role === "model") messages.pop();
      if (userTmp) messages.push(userTmp);
      messages.push({ id: replyId, role: "model", content: "", mode, helpLevel: level });
      return { ...base, mode, messages };
    });
    setStreaming(true);

    try {
      await streamChat(
        { conversationId, message, mode, helpLevel: level, regenerate, depth, editMessageId },
        {
          onMeta: ({ conversation, userMessage }) => {
            metaReceived = true;
            conversationId = conversation.id;
            setActive((prev) => ({
              ...prev,
              id: conversation.id,
              title: conversation.title,
              helpLevel: conversation.helpLevel,
              messages: prev.messages.map((m) =>
                userTmp && m.id === userTmp.id ? userMessage : m.id === userMessage.id ? userMessage : m,
              ),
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
          onDelta: ({ text }) => {
            received += text;
            patchMessages((msgs) => msgs.map((m) => (m.id === replyId ? { ...m, content: m.content + text } : m)));
          },
          // The server threw the draft away (too much code for this help level) and is rewriting it.
          onReset: () => {
            received = "";
            patchMessages((msgs) => msgs.map((m) => (m.id === replyId ? { ...m, content: "", rewriting: true } : m)));
          },
          onTitle: ({ title }) => {
            setActive((prev) => (prev?.id === conversationId ? { ...prev, title } : prev));
            setConversations((list) => list.map((c) => (c.id === conversationId ? { ...c, title } : c)));
          },
          onError: ({ msg }) => {
            failed = true;
            setError(msg);
          },
          onDone: ({ message: saved, remaining }) => {
            patchMessages((msgs) =>
              saved ? msgs.map((m) => (m.id === replyId ? saved : m)) : msgs.filter((m) => m.id !== replyId),
            );
            applyRemaining(remaining);
            // One polite announcement instead of a live region that re-reads the whole chat.
            if (saved && !failed) setAnnouncement(saved.stopped ? "Dev Mate's reply stopped early." : "Dev Mate replied.");
          },
        },
        controller.signal,
      );
    } catch (err) {
      const stopped = err.name === "AbortError";
      if (!stopped && !metaReceived) {
        // The server refused or never saw this, so show the chat as it was and put the message back in the box.
        setActive((prev) => (prev && before ? { ...prev, messages: before.messages } : before));
        if (message && !editMessageId) composerRef.current?.fill(message);
      } else if (received.trim() || (stopped && !regenerate)) {
        // Keep what arrived. The server saves the same partial reply.
        patchMessages((msgs) => msgs.map((m) => (m.id === replyId ? { ...m, stopped: true } : m)));
      } else {
        // Nothing arrived. For a regenerate, the server puts the old reply back too.
        patchMessages((msgs) => (regenerate ? before.messages : msgs.filter((m) => m.id !== replyId)));
      }
      if (!stopped) {
        if (err.status === 429)
          api
            .get("/chat/usage")
            .then(({ data }) => setUsage(data))
            .catch(() => {});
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

  // No confirmation: the chat is soft-deleted and the toast offers Undo instead.
  const deleteConversation = async (c) => {
    try {
      await api.delete(`/conversations/${c.id}`);
      setConversations((list) => list.filter((x) => x.id !== c.id));
      if (c.id === id) navigate("/chat");
      showToast({
        text: `Deleted "${c.title}".`,
        actionLabel: "Undo",
        onAction: async () => {
          try {
            await api.post(`/conversations/${c.id}/restore`);
            loadList(queryRef.current.trim());
          } catch (err) {
            notify(errorMessage(err));
          }
        },
      });
    } catch (err) {
      notify(errorMessage(err));
    }
  };

  const exportConversation = async (c) => {
    try {
      if (active?.id === c.id) exportChat(active);
      else exportChat((await api.get(`/conversations/${c.id}`)).data.conversation);
    } catch (err) {
      notify(errorMessage(err));
    }
  };

  const deleteAll = async () => {
    const ok = await confirm({
      title: "Delete all chats?",
      body: "Every one of your chats will be deleted. This can't be undone. (To keep a copy, export them first from Settings.)",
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

  const recapChat = async () => {
    const cid = active?.id;
    if (!cid || recapBusy) return;
    setRecapBusy(true);
    try {
      const { data } = await api.post("/learning/recap", { conversationId: cid });
      setActive((prev) => (prev?.id === cid ? { ...prev, recap: data.recap } : prev));
      applyRemaining(data.remaining);
    } catch (err) {
      notify(errorMessage(err));
    } finally {
      setRecapBusy(false);
    }
  };

  const changeHelp = (level) => {
    setHelpLevel(level);
    if (active?.id && !streaming) {
      setActive((prev) => (prev ? { ...prev, helpLevel: level } : prev));
      api.patch(`/conversations/${active.id}`, { helpLevel: level }).catch(() => {});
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

  // ---------- actions on a message ----------
  // Message is memoised, so it gets one stable object whose methods call the latest closures.
  const latest = useRef({});
  latest.current = {
    regenerate: (depth) => run({ regenerate: true, depth }),
    edit: (messageId, text) => run({ message: text, editMessageId: messageId }),
    biggerHint: (level) => {
      changeHelp(level);
      run({ message: level === "show" ? "Show me the answer, please." : "Give me a bigger hint.", helpLevel: level });
    },
    followUp: (f) => (f.fill ? composerRef.current?.fill(f.text) : run({ message: f.text })),
    feedback: async (messageId, rating, reason) => {
      const cid = active?.id;
      const patch = (feedback) =>
        setActive((prev) =>
          prev?.id === cid
            ? { ...prev, messages: prev.messages.map((m) => (m.id === messageId ? { ...m, feedback } : m)) }
            : prev,
        );
      const before = active?.messages.find((m) => m.id === messageId)?.feedback;
      patch(rating ? { rating, reason } : undefined);
      try {
        await api.patch(`/conversations/${cid}/messages/${messageId}/feedback`, { rating, reason });
        if (rating === "down") showToast({ text: "Thanks. That helps make Dev Mate better." });
      } catch (err) {
        patch(before);
        notify(errorMessage(err));
      }
    },
    quiz: async (messageId) => {
      const cid = active?.id;
      try {
        const { data } = await api.post("/chat/quiz", { conversationId: cid, messageId });
        setActive((prev) =>
          prev?.id === cid ? { ...prev, messages: prev.messages.map((m) => (m.id === messageId ? data.message : m)) } : prev,
        );
        applyRemaining(data.remaining);
      } catch (err) {
        notify(errorMessage(err));
      }
    },
    answerQuiz: async (messageId, picked) => {
      const cid = active?.id;
      try {
        const { data } = await api.patch(`/conversations/${cid}/messages/${messageId}/quiz`, { picked });
        setActive((prev) =>
          prev?.id === cid ? { ...prev, messages: prev.messages.map((m) => (m.id === messageId ? data.message : m)) } : prev,
        );
      } catch (err) {
        notify(errorMessage(err));
      }
    },
    debugCode: ({ code, language, error: runError }) => {
      setMode("debug");
      const lang = language || "";
      composerRef.current?.fill(
        `I ran this code and got an error:\n\n\`\`\`${lang}\n${code}\n\`\`\`\n\nError:\n\`\`\`\n${runError}\n\`\`\`\n\nWhat does it mean, and where should I look?`,
      );
    },
  };
  const messageActions = useMemo(
    () =>
      Object.fromEntries(
        ["regenerate", "edit", "biggerHint", "followUp", "feedback", "quiz", "answerQuiz"].map((k) => [
          k,
          (...a) => latest.current[k](...a),
        ]),
      ),
    [],
  );
  const chatActions = useMemo(() => ({ debugCode: (...a) => latest.current.debugCode(...a) }), []);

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
      // "/" jumps to the message box, unless they're already typing somewhere.
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const t = e.target;
        const typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
        if (!typing && !document.querySelector("dialog[open]")) {
          e.preventDefault();
          composerRef.current?.focus();
        }
        return;
      }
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
    onExport: exportConversation,
    onDeleteAll: deleteAll,
    onOpenSettings: () => {
      setMobileOpen(false);
      setSettingsOpen(true);
    },
    onLogout: doLogout,
    onCloseMobile: closeDrawer,
    onCollapse: () => toggleCollapsed(true),
  };

  const messages = active?.messages ?? [];
  const lastReply = messages.findLast((m) => m.role === "model" && m.content);
  const recap = active?.recap;
  const showEmpty = !id && !messages.length;
  const knownTitle = conversations.find((c) => c.id === id)?.title;
  const headerTitle = active?.id ? active.title : loadingConversation ? knownTitle || "Loading…" : "New chat";
  // The empty state has its own <h1>, so the header title steps down to a <p>.
  const TitleTag = showEmpty && !loadError ? "p" : "h1";

  return (
    <ChatActionsContext.Provider value={chatActions}>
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
            {active?.id && !streaming && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => exportChat(active)}
                aria-label="Export chat as Markdown"
                title="Export chat as Markdown"
              >
                <LuDownload />
              </button>
            )}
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

          {/* `relative` keeps absolutely positioned children (sr-only text) inside this scroll area.
              Without it they stretch the page itself, which then scrolls as well. */}
          <div ref={scrollRef} onScroll={onScroll} className="thin-scroll relative flex flex-1 flex-col overflow-y-auto px-4 sm:px-6">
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
              <div className="mx-auto w-full max-w-[46rem] space-y-8 py-8">
                {messages.map((m, i) => (
                  <ErrorBoundary
                    key={m.id}
                    resetKey={m.content}
                    fallback={
                      <p className="text-sm text-muted">This message couldn&apos;t be shown. Copy it from an export instead.</p>
                    }
                  >
                    <Message
                      message={m}
                      streaming={streaming && i === messages.length - 1 && m.role === "model"}
                      isLast={i === messages.length - 1}
                      canAct={!streaming && Boolean(active?.id)}
                      helpLevel={helpLevel}
                      actions={messageActions}
                    />
                  </ErrorBoundary>
                ))}
                {!streaming && active?.id && recap && (
                  <RecapCard
                    key={active.id}
                    recap={recap}
                    stale={Boolean(lastReply) && recap.messageId !== lastReply.id}
                    busy={recapBusy}
                    onRefresh={recapChat}
                  />
                )}
                {!streaming && active?.id && !recap && lastReply && (
                  <button type="button" className="btn-ghost btn-compact -ml-3" onClick={recapChat} disabled={recapBusy}>
                    <LuNotebookPen aria-hidden="true" className="size-4" />
                    {recapBusy ? "Writing a recap…" : "What did I learn?"}
                  </button>
                )}
                {error && (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center gap-3 rounded-md border border-alert/30 bg-alert-soft px-3.5 py-2.5 text-[15px] text-alert"
                  >
                    <span className="min-w-0 flex-1">{error}</span>
                    {canRetry && (
                      <button
                        type="button"
                        onClick={() => run({ regenerate: true })}
                        className="btn-ghost btn-compact text-alert"
                      >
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
                  helpLevel={helpLevel}
                  onHelpChange={changeHelp}
                  onSend={(text) => run({ message: text })}
                  onStop={stop}
                  streaming={streaming}
                  maxLength={config.maxMessageLength}
                  remaining={usage?.limit ? usage.remaining : null}
                />
                <p className="mt-2 text-center text-xs text-muted">
                  {usage?.limit && usage.remaining <= 20
                    ? usage.remaining === 0
                      ? "You've used today's messages. They reset at midnight UTC."
                      : `${usage.remaining} message${usage.remaining === 1 ? "" : "s"} left today. `
                    : ""}
                  {!(usage?.limit && usage.remaining === 0) && "Dev Mate can be wrong. Run the code before you rely on it."}
                </p>
              </div>
            </div>
          )}
        </main>
        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
        {dialog}
        {toast}
        {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} usage={usage} />}
        {user && !user.ageConfirmed && <AgeGate onConfirm={confirmAge} onLogout={logout} />}
        {user && user.ageConfirmed && !user.onboarded && !settingsOpen && <Onboarding user={user} onSave={updateMe} />}
      </div>
    </ChatActionsContext.Provider>
  );
}
