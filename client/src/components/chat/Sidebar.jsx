import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  LuEllipsis,
  LuLogOut,
  LuPanelLeftClose,
  LuPencil,
  LuPin,
  LuPinOff,
  LuSearch,
  LuSquarePen,
  LuTrash2,
  LuUserX,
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

function ConversationItem({ conversation, onRename, onTogglePin, onDelete, onNavigate }) {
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
      <li className="px-1">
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
          className="field py-1.5 text-sm"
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
          `block truncate rounded-lg py-2 pl-3 pr-9 text-[14.5px] transition-colors ${
            isActive ? "bg-marker-soft font-semibold text-ink" : "text-ink-soft hover:bg-grid hover:text-ink"
          }`
        }
        title={conversation.title}
      >
        {conversation.title}
      </NavLink>
      <div className="absolute right-1 top-1/2 -translate-y-1/2 opacity-100 transition-opacity md:opacity-0 md:group-hover/item:opacity-100 md:focus-within:opacity-100 md:has-[[aria-expanded=true]]:opacity-100">
        <Menu
          trigger={({ toggle, props }) => (
            <button type="button" onClick={toggle} className="icon-btn size-7" aria-label={`Options for ${conversation.title}`} {...props}>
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
            { label: "Delete", icon: LuTrash2, danger: true, onSelect: () => onDelete(conversation) },
          ]}
        />
      </div>
    </li>
  );
}

export default function Sidebar({
  user,
  conversations,
  loading,
  query,
  onQueryChange,
  onNewChat,
  onRename,
  onTogglePin,
  onDelete,
  onDeleteAll,
  onDeleteAccount,
  onLogout,
  onCloseMobile,
  onCollapse,
}) {
  const groups = useMemo(() => groupConversations(conversations), [conversations]);

  return (
    <aside className="flex h-full w-full flex-col border-r border-line bg-sheet">
      <div className="flex items-center justify-between px-3 pb-2 pt-3">
        <Link to="/" aria-label="Dev Mate home" className="rounded-lg px-1.5 py-1">
          <Logo className="[&_span]:text-[17px]" />
        </Link>
        <button type="button" className="icon-btn md:hidden" onClick={onCloseMobile} aria-label="Close sidebar">
          <LuX />
        </button>
        <button type="button" className="icon-btn hidden md:inline-flex" onClick={onCollapse} aria-label="Hide sidebar" title="Hide sidebar">
          <LuPanelLeftClose />
        </button>
      </div>

      <div className="space-y-2 px-3 pb-3">
        <button type="button" onClick={onNewChat} className="btn-marker w-full justify-start">
          <LuSquarePen aria-hidden="true" /> New chat
        </button>
        <label className="relative block">
          <span className="sr-only">Search chats</span>
          <LuSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-pencil" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search chats"
            className="field py-2 pl-9 text-sm"
          />
        </label>
      </div>

      <nav aria-label="Your chats" className="thin-scroll flex-1 overflow-y-auto px-2 pb-4">
        {loading && !conversations.length ? (
          <ul className="space-y-2 px-1 pt-2" aria-label="Loading chats">
            {[70, 55, 80, 45].map((w) => (
              <li key={w} className="h-4 animate-pulse rounded bg-grid" style={{ width: `${w}%` }} />
            ))}
          </ul>
        ) : groups.length ? (
          groups.map((g) => (
            <section key={g.label} className="mt-3 first:mt-1">
              <h2 className="px-3 pb-1 text-xs font-semibold text-pencil">{g.label}</h2>
              <ul className="space-y-px">
                {g.items.map((c) => (
                  <ConversationItem
                    key={c.id}
                    conversation={c}
                    onRename={onRename}
                    onTogglePin={onTogglePin}
                    onDelete={onDelete}
                    onNavigate={onCloseMobile}
                  />
                ))}
              </ul>
            </section>
          ))
        ) : (
          <p className="px-3 pt-3 text-sm text-pencil">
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
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-grid"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-paper">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{user.name}</span>
                <span className="block truncate text-xs text-pencil">{user.email}</span>
              </span>
            </button>
          )}
          items={[
            { label: "Log out", icon: LuLogOut, onSelect: onLogout },
            conversations.length > 0 && { label: "Delete all chats", icon: LuTrash2, danger: true, onSelect: onDeleteAll },
            { label: "Delete account", icon: LuUserX, danger: true, onSelect: onDeleteAccount },
          ]}
        />
      </div>
    </aside>
  );
}
