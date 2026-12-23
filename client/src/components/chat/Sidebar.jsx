import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  LuDownload,
  LuEllipsis,
  LuGraduationCap,
  LuLogOut,
  LuPanelLeftClose,
  LuPencil,
  LuPin,
  LuPinOff,
  LuSearch,
  LuSettings,
  LuSquarePen,
  LuTrash2,
  LuX,
} from "react-icons/lu";
import Logo from "../Logo";
import Menu from "./Menu";

const DAY = 24 * 60 * 60 * 1000;

function groupConversations(conversations) {
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const groups = [
    { label: "Pinned", items: [] },
    { label: "Today", items: [] },
    { label: "Yesterday", items: [] },
    { label: "Previous 7 days", items: [] },
    { label: "Older", items: [] },
  ];
  for (const c of conversations) {
    const t = new Date(c.updatedAt).getTime();
    if (c.pinned) groups[0].items.push(c);
    else if (t >= startOfToday) groups[1].items.push(c);
    else if (t >= startOfToday - DAY) groups[2].items.push(c);
    else if (t >= startOfToday - 7 * DAY) groups[3].items.push(c);
    else groups[4].items.push(c);
  }
  return groups.filter((g) => g.items.length);
}

function ConversationItem({ conversation, onRename, onTogglePin, onDelete, onExport, onNavigate }) {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const finishRename = (save) => {
    const value = inputRef.current?.value.trim();
    setEditing(false);
    if (save && value && value !== conversation.title) onRename(conversation.id, value);
  };

  if (editing) {
    return (
      <li>
        <input
          ref={inputRef}
          defaultValue={conversation.title}
          aria-label="Chat title"
          maxLength={120}
          onBlur={() => finishRename(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") finishRename(true);
            if (e.key === "Escape") finishRename(false);
          }}
          className="field h-9 px-3 text-sm"
        />
      </li>
    );
  }

  return (
    <li className="group/item relative has-[[aria-expanded=true]]:z-20">
      <NavLink
        to={`/chat/${conversation.id}`}
        onClick={onNavigate}
        className={({ isActive }) =>
          `relative block h-9 truncate rounded-md pl-3 pr-9 text-sm leading-9 transition-colors duration-[120ms] ${
            isActive ? "bg-raised font-medium text-text" : "text-text-soft hover:bg-raised hover:text-text"
          }`
        }
        title={conversation.title}
      >
        {({ isActive }) => (
          <>
            {/* The marker sits in the left padding every row reserves, so text never shifts. */}
            {isActive && (
              <span aria-hidden="true" className="absolute left-0.5 font-mono text-amber">
                ›
              </span>
            )}
            {conversation.title}
          </>
        )}
      </NavLink>
      <div className="absolute right-1 top-1/2 -translate-y-1/2 opacity-100 transition-opacity hover-device:opacity-0 hover-device:group-hover/item:opacity-100 hover-device:focus-within:opacity-100 hover-device:has-[[aria-expanded=true]]:opacity-100">
        <Menu
          trigger={({ toggle, props }) => (
            <button type="button" onClick={toggle} className="icon-btn size-7 [&_svg]:size-4" aria-label={`Options for ${conversation.title}`} {...props}>
              <LuEllipsis />
            </button>
          )}
          items={[
            { label: "Rename", icon: LuPencil, onSelect: () => setEditing(true) },
            {
              label: conversation.pinned ? "Unpin" : "Pin to top",
              icon: conversation.pinned ? LuPinOff : LuPin,
              onSelect: () => onTogglePin(conversation),
            },
            { label: "Export as Markdown", icon: LuDownload, onSelect: () => onExport(conversation) },
            { label: "Delete", icon: LuTrash2, danger: true, onSelect: () => onDelete(conversation) },
          ]}
        />
      </div>
    </li>
  );
}

const Sidebar = forwardRef(function Sidebar(
  {
    user,
    conversations,
    loading,
    query,
    onQueryChange,
    onNewChat,
    onRename,
    onTogglePin,
    onDelete,
    onExport,
    onDeleteAll,
    onOpenSettings,
    onLogout,
    onCloseMobile,
    onCollapse,
    variant = "desktop",
  },
  searchRef
) {
  const groups = useMemo(() => groupConversations(conversations), [conversations]);
  const isDrawer = variant === "drawer";

  return (
    <aside className="flex h-full w-full flex-col border-r border-line bg-surface">
      <div className="flex items-center justify-between px-3 pb-2 pt-3">
        <Link to="/" aria-label="Dev Mate home" className="rounded-md px-1.5 py-1">
          <Logo />
        </Link>
        {isDrawer ? (
          <button type="button" className="icon-btn" onClick={onCloseMobile} aria-label="Close sidebar" title="Close sidebar">
            <LuX />
          </button>
        ) : (
          <button type="button" className="icon-btn" onClick={onCollapse} aria-label="Hide sidebar" title="Hide sidebar">
            <LuPanelLeftClose />
          </button>
        )}
      </div>

      <div className="space-y-2 px-3 pb-3">
        <button type="button" onClick={onNewChat} className="btn-primary w-full justify-start">
          <LuSquarePen aria-hidden="true" className="size-4" /> New chat
        </button>
        <label className="relative block">
          <span className="sr-only">Search chats</span>
          <LuSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && query && (e.stopPropagation(), onQueryChange(""))}
            placeholder="Search chats"
            title="Search chats (Ctrl+K)"
            className="field h-9 pl-9 text-sm"
          />
        </label>
        <Link
          to="/learn"
          className="flex h-9 items-center gap-2.5 rounded-md px-3 text-sm text-text-soft transition-colors duration-[120ms] hover:bg-raised hover:text-text"
        >
          <LuGraduationCap aria-hidden="true" className="size-4" /> What you&apos;ve learned
        </Link>
      </div>

      <nav aria-label="Your chats" className="thin-scroll flex-1 overflow-y-auto px-2 pb-4">
        {loading && !conversations.length ? (
          <ul className="space-y-3 px-3 pt-3" aria-label="Loading chats">
            {[70, 55, 80, 45].map((w) => (
              <li key={w} className="skeleton h-3.5" style={{ width: `${w}%` }} />
            ))}
          </ul>
        ) : groups.length ? (
          groups.map((g) => (
            <section key={g.label}>
              <h2 className="px-3 pb-1 pt-3 font-mono text-[11px] uppercase tracking-[0.06em] text-muted">{g.label}</h2>
              <ul className="space-y-px">
                {g.items.map((c) => (
                  <ConversationItem
                    key={c.id}
                    conversation={c}
                    onRename={onRename}
                    onTogglePin={onTogglePin}
                    onDelete={onDelete}
                    onExport={onExport}
                    onNavigate={onCloseMobile}
                  />
                ))}
              </ul>
            </section>
          ))
        ) : (
          <p className="px-3 pt-3 text-sm text-muted">
            {query ? `No chats match "${query}".` : "Your chats will show up here."}
          </p>
        )}
      </nav>

      <div className="border-t border-line p-2">
        <Menu
          align="left"
          placement="above"
          trigger={({ toggle, props }) => (
            <button
              type="button"
              onClick={toggle}
              {...props}
              aria-label={`Account: ${user.name}`}
              className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors duration-[120ms] hover:bg-raised"
            >
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-raised font-mono text-sm font-bold text-text"
              >
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-text">{user.name}</span>
                <span className="block truncate text-xs text-muted">{user.email}</span>
              </span>
            </button>
          )}
          items={[
            { label: "Settings", icon: LuSettings, onSelect: onOpenSettings },
            { label: "Log out", icon: LuLogOut, onSelect: onLogout },
            conversations.length > 0 && { label: "Delete all chats", icon: LuTrash2, danger: true, onSelect: onDeleteAll },
          ]}
        />
      </div>
    </aside>
  );
});

export default Sidebar;
