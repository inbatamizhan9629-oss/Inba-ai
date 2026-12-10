import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Languages,
  Loader2,
  Menu,
  Mic,
  Plus,
  Send,
  Square,
  Volume2,
} from "lucide-react";
import { MessageContent } from "./components/MessageContent";
import { QuickTopicsView } from "./components/QuickTopicsView";
import { Sidebar } from "./components/Sidebar";
import { VoiceCompanionView } from "./components/VoiceCompanionView";
import { EMPTY_STATE_STARTERS, MODE_OPTIONS } from "./data/starters";
import type {
  ChatMessage,
  Conversation,
  FriendMode,
  TranslationHelper,
  VoiceName,
  WorkspaceView,
} from "./types";

const STORAGE_KEY_CONVS = "inba_ai_conversations_v1";
const STORAGE_KEY_PREFS = "inba_ai_prefs_v1";

function createNewConversation(mode: FriendMode = "nanban"): Conversation {
  return {
    id: `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: "புதிய உரையாடல்",
    mode,
    messages: [],
    updatedAt: Date.now(),
  };
}

function loadInitialConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONVS);
    if (raw) {
      const parsed = JSON.parse(raw) as Conversation[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupt local storage
  }
  return [createNewConversation("nanban")];
}

function loadInitialPrefs(): {
  mode: FriendMode;
  voice: VoiceName;
  autoSpeak: boolean;
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        mode: parsed.mode || "nanban",
        voice: parsed.voice || "Kore",
        autoSpeak: Boolean(parsed.autoSpeak),
      };
    }
  } catch {
    // Ignore
  }
  return { mode: "nanban", voice: "Kore", autoSpeak: false };
}

function formatMessageTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function deriveTitle(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= 38) return cleaned;
  return `${cleaned.slice(0, 38)}…`;
}

export default function App() {
  const initialPrefs = loadInitialPrefs();
  const [conversations, setConversations] = useState<Conversation[]>(
    loadInitialConversations
  );
  const [activeId, setActiveId] = useState<string>(
    () => loadInitialConversations()[0]?.id || ""
  );
  const [mode, setMode] = useState<FriendMode>(initialPrefs.mode);
  const [voice, setVoice] = useState<VoiceName>(initialPrefs.voice);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(initialPrefs.autoSpeak);
  const [activeView, setActiveView] = useState<WorkspaceView>("chat");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [inputText, setInputText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loadingHelperId, setLoadingHelperId] = useState<string | null>(null);
  const [visibleHelperIds, setVisibleHelperIds] = useState<Record<string, boolean>>({});

  // Audio playback state
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingTtsKey, setLoadingTtsKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Composer mic recording state
  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const [isTranscribingMic, setIsTranscribingMic] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const micChunksRef = useRef<Blob[]>([]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [avatarError, setAvatarError] = useState(false);

  const activeConversation =
    conversations.find((c) => c.id === activeId) || conversations[0];

  useEffect(() => {
    if (!activeConversation && conversations.length > 0) {
      setActiveId(conversations[0].id);
    }
  }, [activeConversation, conversations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CONVS, JSON.stringify(conversations));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_PREFS,
        JSON.stringify({ mode, voice, autoSpeak })
      );
    } catch {
      // Ignore
    }
  }, [mode, voice, autoSpeak]);

  useEffect(() => {
    if (activeView === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeConversation?.messages.length, isStreaming, activeView]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  function stopSpeech() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingKey(null);
  }

  async function playSpeech(key: string, text: string) {
    stopSpeech();
    if (!text.trim()) return;
    setLoadingTtsKey(key);
    setChatError(null);

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voiceName: voice }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not generate speech audio.");
      }

      const audio = new Audio(`data:${data.mimeType};base64,${data.audioBase64}`);
      audioRef.current = audio;
      setPlayingKey(key);

      audio.onended = () => {
        setPlayingKey((prev) => (prev === key ? null : prev));
        audioRef.current = null;
      };
      audio.onerror = () => {
        setPlayingKey(null);
        audioRef.current = null;
      };

      await audio.play();
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Speech playback failed."
      );
      setPlayingKey(null);
    } finally {
      setLoadingTtsKey((prev) => (prev === key ? null : prev));
    }
  }

  function handleNewChat(overrideMode?: FriendMode) {
    stopSpeech();
    const targetMode = overrideMode || mode;
    if (overrideMode) setMode(overrideMode);
    const fresh = createNewConversation(targetMode);
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setActiveView("chat");
    setMobileSidebarOpen(false);
    setChatError(null);
  }

  function handleDeleteConversation(id: string) {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fresh = createNewConversation(mode);
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  }

  async function sendMessage(
    rawText: string,
    options?: { forceNewChat?: boolean; overrideMode?: FriendMode; switchToChat?: boolean }
  ): Promise<string | null> {
    const trimmed = rawText.trim();
    if (!trimmed || isStreaming) return null;

    const targetMode = options?.overrideMode || mode;
    if (options?.overrideMode) setMode(options.overrideMode);

    let targetConvId = activeConversation?.id;
    let historyBefore: ChatMessage[] = activeConversation?.messages || [];

    if (options?.forceNewChat || !targetConvId) {
      const fresh = createNewConversation(targetMode);
      targetConvId = fresh.id;
      historyBefore = [];
      setConversations((prev) => [fresh, ...prev]);
      setActiveId(fresh.id);
    }

    if (options?.switchToChat !== false) {
      setActiveView("chat");
    }

    setChatError(null);
    setInputText("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    const userMessage: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: "user",
      text: trimmed,
      createdAt: Date.now(),
    };

    const assistantMessageId = `msg_m_${Date.now() + 1}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantMessageId,
      role: "model",
      text: "",
      createdAt: Date.now(),
    };

    const nextMessages = [...historyBefore, userMessage];

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== targetConvId) return c;
        const isFirst = c.messages.length === 0;
        return {
          ...c,
          title: isFirst ? deriveTitle(trimmed) : c.title,
          mode: targetMode,
          updatedAt: Date.now(),
          messages: [...c.messages, userMessage, placeholderAssistant],
        };
      })
    );

    setIsStreaming(true);
    let accumulated = "";

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: targetMode,
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || "Failed to reach INBA AI.");
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("Streaming is unavailable.");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const event of events) {
          const line = event.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") continue;

          try {
            const parsed = JSON.parse(payload);
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              accumulated += parsed.text;
              setConversations((prev) =>
                prev.map((c) => {
                  if (c.id !== targetConvId) return c;
                  return {
                    ...c,
                    updatedAt: Date.now(),
                    messages: c.messages.map((m) =>
                      m.id === assistantMessageId
                        ? { ...m, text: accumulated }
                        : m
                    ),
                  };
                })
              );
            }
          } catch (innerErr) {
            if (innerErr instanceof Error && !innerErr.message.includes("JSON")) {
              throw innerErr;
            }
          }
        }
      }

      if (autoSpeak && accumulated.trim() && options?.switchToChat !== false) {
        void playSpeech(assistantMessageId, accumulated);
      }

      return accumulated;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Something went wrong while chatting with Inba.";
      setChatError(msg);
      // Remove empty assistant placeholder if nothing arrived
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== targetConvId) return c;
          return {
            ...c,
            messages: c.messages.filter(
              (m) => !(m.id === assistantMessageId && !m.text.trim())
            ),
          };
        })
      );
      return null;
    } finally {
      setIsStreaming(false);
    }
  }

  async function handleToggleHelper(message: ChatMessage) {
    if (message.helper) {
      setVisibleHelperIds((prev) => ({
        ...prev,
        [message.id]: !prev[message.id],
      }));
      return;
    }

    setLoadingHelperId(message.id);
    try {
      const res = await fetch("/api/translate-helper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message.text }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not load translation helper.");
      }

      const helper: TranslationHelper = {
        tanglish: data.tanglish || "",
        english: data.english || "",
      };

      setConversations((prev) =>
        prev.map((c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === message.id ? { ...m, helper } : m
          ),
        }))
      );
      setVisibleHelperIds((prev) => ({ ...prev, [message.id]: true }));
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Translation helper failed."
      );
    } finally {
      setLoadingHelperId(null);
    }
  }

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard blocked
    }
  }

  async function toggleMicRecording() {
    if (isRecordingMic) {
      mediaRecorderRef.current?.stop();
      setIsRecordingMic(false);
      return;
    }

    setChatError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      micChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) micChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(micChunksRef.current, { type: mimeType });
        setIsTranscribingMic(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const res = reader.result as string;
              resolve(res.split(",")[1] || "");
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const res = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audioBase64: base64, mimeType }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Transcription failed.");

          if (data.text) {
            setInputText((prev) =>
              prev.trim() ? `${prev.trim()} ${data.text}` : data.text
            );
            textareaRef.current?.focus();
          }
        } catch (err) {
          setChatError(
            err instanceof Error ? err.message : "Could not transcribe voice."
          );
        } finally {
          setIsTranscribingMic(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingMic(true);
    } catch {
      setChatError(
        "Microphone permission is required for voice input. Please allow access in your browser."
      );
    }
  }

  function handleTextareaKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (inputText.trim() && !isStreaming) {
        void sendMessage(inputText);
      }
    }
  }

  function handleTextareaInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInputText(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }

  const activeModeLabel =
    MODE_OPTIONS.find((m) => m.id === mode)?.labelTa || "நண்பன்";

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-900">
      <Sidebar
        conversations={conversations}
        activeId={activeConversation?.id || ""}
        mode={mode}
        voice={voice}
        autoSpeak={autoSpeak}
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectConversation={(id) => {
          setActiveId(id);
          setActiveView("chat");
          setMobileSidebarOpen(false);
          setChatError(null);
        }}
        onNewChat={() => handleNewChat()}
        onDeleteConversation={handleDeleteConversation}
        onChangeMode={setMode}
        onChangeVoice={setVoice}
        onToggleAutoSpeak={() => setAutoSpeak((v) => !v)}
      />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark (+ mobile menu trigger) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setActiveView("chat");
              }}
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              INBA AI
            </a>
          </div>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Primary workspace navigation"
            className="flex items-center gap-6 sm:gap-8"
          >
            <button
              type="button"
              onClick={() => setActiveView("chat")}
              className={`min-h-[40px] border-b-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeView === "chat"
                  ? "border-teal-700 text-slate-900"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Chat
            </button>
            <button
              type="button"
              onClick={() => setActiveView("topics")}
              className={`min-h-[40px] border-b-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeView === "topics"
                  ? "border-teal-700 text-slate-900"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Quick Topics
            </button>
            <button
              type="button"
              onClick={() => setActiveView("voice")}
              className={`min-h-[40px] border-b-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeView === "voice"
                  ? "border-teal-700 text-slate-900"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Voice Studio
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleNewChat()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </button>
          </div>
        </header>

        {/* Active Workspace View */}
        {activeView === "topics" ? (
          <main className="flex-1 overflow-y-auto subtle-scroll">
            <QuickTopicsView
              playingKey={playingKey}
              loadingTtsKey={loadingTtsKey}
              onPlaySpeech={playSpeech}
              onStopSpeech={stopSpeech}
              onStartTopic={(prompt, topicMode) => {
                void sendMessage(prompt, {
                  forceNewChat: true,
                  overrideMode: topicMode,
                  switchToChat: true,
                });
              }}
            />
          </main>
        ) : activeView === "voice" ? (
          <main className="flex-1 overflow-y-auto subtle-scroll">
            <VoiceCompanionView
              mode={mode}
              voice={voice}
              playingKey={playingKey}
              loadingTtsKey={loadingTtsKey}
              onPlaySpeech={playSpeech}
              onStopSpeech={stopSpeech}
              onSendToChat={(transcript) =>
                sendMessage(transcript, { switchToChat: false })
              }
            />
          </main>
        ) : (
          /* Main Chat Workspace */
          <div className="flex min-h-0 flex-1 flex-col">
            <main className="flex-1 overflow-y-auto subtle-scroll">
              {activeConversation && activeConversation.messages.length === 0 ? (
                /* Empty / Welcome State */
                <div className="mx-auto flex min-h-full w-full max-w-[820px] flex-col justify-center px-4 py-10 sm:px-8">
                  <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                        {!avatarError ? (
                          <img
                            src="/src/assets/images/inba_avatar_1796888636958.jpg"
                            alt="INBA AI, your friendly Tamil speaking companion"
                            referrerPolicy="no-referrer"
                            onError={() => setAvatarError(true)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-teal-700 text-2xl font-semibold text-white">
                            இ
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>உங்கள் தமிழ் நண்பன்</span>
                          <span aria-hidden="true">·</span>
                          <span>Mode: {activeModeLabel}</span>
                        </div>
                        <h1 className="headline-balance text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                          வணக்கம் நண்பா! நான் இன்பா.
                        </h1>
                        <p className="text-[15px] leading-relaxed text-slate-600">
                          Ask me anything in Tamil, Tanglish, or English—from daily
                          advice, recipes, and Tamil writing help to a calm evening
                          chat like a close friend.
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-6">
                      <div className="mb-3 text-xs font-medium text-slate-500">
                        Try asking Inba
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {EMPTY_STATE_STARTERS.map((starter) => (
                          <button
                            key={starter.id}
                            type="button"
                            onClick={() => void sendMessage(starter.prompt)}
                            className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-left transition-colors hover:border-teal-600 hover:bg-teal-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                          >
                            <div className="text-xs font-medium text-teal-700">
                              {starter.category}
                            </div>
                            <div className="mt-1 text-sm font-semibold text-slate-900">
                              {starter.titleTa}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500">
                              {starter.titleEn}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Conversation Message Feed */
                <div className="mx-auto w-full max-w-[820px] px-4 py-6 sm:px-8 space-y-6">
                  {activeConversation?.messages.map((msg) => {
                    const isUser = msg.role === "user";
                    const isThisPlaying = playingKey === msg.id;
                    const isThisLoadingTts = loadingTtsKey === msg.id;
                    const isHelperVisible = Boolean(visibleHelperIds[msg.id]);
                    const isLoadingHelper = loadingHelperId === msg.id;

                    if (isUser) {
                      return (
                        <div key={msg.id} className="flex justify-end">
                          <div className="max-w-[85%] space-y-1.5 sm:max-w-[75%]">
                            <div className="rounded-xl bg-teal-700 px-4 py-3 text-[15px] leading-relaxed text-white">
                              <p className="whitespace-pre-wrap">{msg.text}</p>
                            </div>
                            <div className="flex items-center justify-end gap-2 text-xs text-slate-400">
                              <span>You</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {formatMessageTime(msg.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={msg.id} className="flex items-start gap-3.5">
                        <div className="mt-0.5 h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                          {!avatarError ? (
                            <img
                              src="/src/assets/images/inba_avatar_1796888636958.jpg"
                              alt="Inba"
                              referrerPolicy="no-referrer"
                              onError={() => setAvatarError(true)}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-teal-700 text-xs font-semibold text-white">
                              இ
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
                            {msg.text ? (
                              <MessageContent text={msg.text} />
                            ) : (
                              <div className="flex items-center gap-2 text-sm text-slate-500">
                                <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
                                <span>இன்பா யோசிக்கிறேன்...</span>
                              </div>
                            )}

                            {msg.helper && isHelperVisible && (
                              <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-sm">
                                {msg.helper.tanglish && (
                                  <div>
                                    <span className="text-xs font-medium text-teal-700">
                                      Tanglish:{" "}
                                    </span>
                                    <span className="text-slate-700">
                                      {msg.helper.tanglish}
                                    </span>
                                  </div>
                                )}
                                {msg.helper.english && (
                                  <div>
                                    <span className="text-xs font-medium text-slate-500">
                                      English:{" "}
                                    </span>
                                    <span className="text-slate-600">
                                      {msg.helper.english}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {msg.text && (
                            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                              <div className="flex items-center gap-2 text-xs text-slate-400">
                                <span className="font-medium text-slate-600">
                                  Inba
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {formatMessageTime(msg.createdAt)}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isThisPlaying
                                      ? stopSpeech()
                                      : void playSpeech(msg.id, msg.text)
                                  }
                                  disabled={isThisLoadingTts}
                                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50 whitespace-nowrap"
                                >
                                  {isThisLoadingTts ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700" />
                                  ) : isThisPlaying ? (
                                    <Square className="h-3.5 w-3.5 fill-teal-700 text-teal-700" />
                                  ) : (
                                    <Volume2 className="h-3.5 w-3.5 text-teal-700" />
                                  )}
                                  <span>{isThisPlaying ? "Stop" : "கேள்"}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => void handleToggleHelper(msg)}
                                  disabled={isLoadingHelper}
                                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50 whitespace-nowrap"
                                >
                                  {isLoadingHelper ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Languages className="h-3.5 w-3.5" />
                                  )}
                                  <span>
                                    {isHelperVisible ? "Hide Meaning" : "English / Tanglish"}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => void handleCopy(msg.id, msg.text)}
                                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 whitespace-nowrap"
                                >
                                  {copiedId === msg.id ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-teal-700" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </main>

            {/* Error Banner */}
            {chatError && (
              <div className="mx-auto w-full max-w-[820px] px-4 pb-2 sm:px-8">
                <div className="flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                  <span>{chatError}</span>
                  <button
                    type="button"
                    onClick={() => setChatError(null)}
                    className="text-xs font-medium underline shrink-0"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Message Composer */}
            <footer className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 sm:px-8 sm:py-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(inputText);
                }}
                className="mx-auto flex w-full max-w-[820px] items-end gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => void toggleMicRecording()}
                  disabled={isTranscribingMic || isStreaming}
                  title={
                    isRecordingMic
                      ? "Stop recording"
                      : "Speak in Tamil or English"
                  }
                  aria-label={
                    isRecordingMic
                      ? "Stop voice recording"
                      : "Record voice message"
                  }
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                    isRecordingMic
                      ? "border-red-600 bg-red-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  } disabled:opacity-50`}
                >
                  {isTranscribingMic ? (
                    <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
                  ) : isRecordingMic ? (
                    <Square className="h-4 w-4 fill-white" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>

                <div className="relative flex-1">
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={inputText}
                    onChange={handleTextareaInput}
                    onKeyDown={handleTextareaKeyDown}
                    placeholder={
                      isRecordingMic
                        ? "Listening... speak in Tamil or English"
                        : "இன்பாவிடம் தமிழ்ல அல்லது English-ல பேசுங்க..."
                    }
                    className="block max-h-[160px] min-h-[44px] w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!inputText.trim() || isStreaming}
                  aria-label="Send message"
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                >
                  {isStreaming ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">அனுப்பு</span>
                </button>
              </form>
              <div className="mx-auto mt-2 flex w-full max-w-[820px] items-center justify-between text-xs text-slate-400">
                <span>
                  Style: {activeModeLabel} · Voice: {voice}
                </span>
                <span>Enter to send · Shift + Enter for new line</span>
              </div>
            </footer>
          </div>
        )}
      </div>
    </div>
  );
}
