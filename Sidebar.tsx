import React, { useState } from "react";
import {
  MessageSquare,
  Plus,
  Search,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { MODE_OPTIONS, VOICE_OPTIONS } from "../data/starters";
import type { Conversation, FriendMode, VoiceName } from "../types";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string;
  mode: FriendMode;
  voice: VoiceName;
  autoSpeak: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onChangeMode: (mode: FriendMode) => void;
  onChangeVoice: (voice: VoiceName) => void;
  onToggleAutoSpeak: () => void;
}

function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(timestamp).toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
}

export function Sidebar({
  conversations,
  activeId,
  mode,
  voice,
  autoSpeak,
  isOpenMobile,
  onCloseMobile,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onChangeMode,
  onChangeVoice,
  onToggleAutoSpeak,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [avatarError, setAvatarError] = useState(false);

  const filtered = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  });

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Companion Identity Summary */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            {!avatarError ? (
              <img
                src="/src/assets/images/inba_avatar_1796888636958.jpg"
                alt="INBA AI portrait"
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-teal-700 text-sm font-semibold text-white">
                இ
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-slate-900">
              இன்பா · INBA
            </div>
            <div className="truncate text-xs text-slate-500">
              Your Tamil Friend
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Friend Mode Segmented Control */}
      <div className="border-b border-slate-200 px-4 py-4">
        <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Conversation Style</span>
        </div>
        <div
          role="group"
          aria-label="Tamil speaking style"
          className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1"
        >
          {MODE_OPTIONS.map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeMode(opt.id)}
                className={`min-h-[36px] rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                  active
                    ? "bg-white text-teal-800 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
                title={opt.description}
              >
                {opt.labelTa}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          {MODE_OPTIONS.find((o) => o.id === mode)?.description}
        </p>
      </div>

      {/* New Chat & Search */}
      <div className="space-y-3 px-4 pt-4 pb-3">
        <button
          type="button"
          onClick={onNewChat}
          className="flex w-full min-h-[40px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>புதிய உரையாடல்</span>
        </button>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            aria-label="Search conversations"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto px-3 pb-4 subtle-scroll">
        <div className="px-2 pb-2 text-xs font-medium text-slate-500">
          Recent Chats · <span className="font-mono tabular-nums">{filtered.length}</span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-2 py-6 text-center text-xs text-slate-400">
            No matching conversations yet.
          </div>
        ) : (
          <div className="space-y-1">
            {filtered.map((conv) => {
              const isActive = conv.id === activeId;
              return (
                <div
                  key={conv.id}
                  className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                    isActive
                      ? "bg-teal-50 text-teal-900"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectConversation(conv.id)}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                  >
                    <MessageSquare
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isActive ? "text-teal-700" : "text-slate-400"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">
                        {conv.title}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <span className="font-mono tabular-nums">
                          {formatRelativeTime(conv.updatedAt)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {conv.messages.length} msgs
                        </span>
                      </div>
                    </div>
                  </button>

                  {conversations.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteConversation(conv.id);
                      }}
                      aria-label={`Delete ${conv.title}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-slate-200 hover:text-red-600 focus:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Voice Settings Footer */}
      <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <Volume2 className="h-4 w-4 text-teal-700" />
            <span>Auto-speak replies</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoSpeak}
            onClick={onToggleAutoSpeak}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
              autoSpeak ? "bg-teal-700" : "bg-slate-300"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                autoSpeak ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <label htmlFor="voice-select" className="text-xs text-slate-500">
            Voice
          </label>
          <select
            id="voice-select"
            value={voice}
            onChange={(e) => onChangeVoice(e.target.value as VoiceName)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
          >
            {VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label} ({v.tone})
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-[272px] shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 h-full w-[280px] max-w-[85vw]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
