import React, { useState } from "react";
import { ArrowRight, Coffee, Volume2, Square, Loader2 } from "lucide-react";
import { DAILY_TAMIL_PHRASES, QUICK_TOPICS } from "../data/starters";
import type { FriendMode } from "../types";

interface QuickTopicsViewProps {
  onStartTopic: (prompt: string, mode?: FriendMode) => void;
  playingKey: string | null;
  loadingTtsKey: string | null;
  onPlaySpeech: (key: string, text: string) => void;
  onStopSpeech: () => void;
}

export function QuickTopicsView({
  onStartTopic,
  playingKey,
  loadingTtsKey,
  onPlaySpeech,
  onStopSpeech,
}: QuickTopicsViewProps) {
  const [bannerError, setBannerError] = useState(false);

  return (
    <div className="mx-auto w-full max-w-[1040px] px-4 py-8 sm:px-8 space-y-10">
      {/* Editorial Morning Banner */}
      <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white md:grid-cols-12">
        <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7 space-y-4">
          <div className="text-xs font-medium text-teal-700">
            நண்பனின் மேசை · Conversation Starters
          </div>
          <h1 className="headline-balance text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            இன்னைக்கு இன்பா கூட என்ன பேசலாம்?
          </h1>
          <p className="text-[15px] leading-relaxed text-slate-600">
            Pick a topic below to jump straight into a friendly Tamil conversation—whether
            you want lighthearted banter over filter coffee, help planning your day, or
            easy Tamil practice.
          </p>
        </div>
        <div className="relative min-h-[200px] bg-slate-100 md:col-span-5">
          {!bannerError ? (
            <img
              src="/src/assets/images/tamil_tea_corner_1796888638093.jpg"
              alt="Peaceful South Indian morning desk with brass filter coffee and jasmine flowers"
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-100 p-6 text-slate-500">
              <Coffee className="h-8 w-8 text-teal-700" />
              <span className="text-sm font-medium">Filter Coffee Corner</span>
            </div>
          )}
        </div>
      </section>

      {/* Topic Cards Grid */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Popular Topics with Inba
          </h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {QUICK_TOPICS.length} prompts
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_TOPICS.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => onStartTopic(topic.prompt, topic.mode)}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-teal-600 hover:bg-teal-50/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-500">
                  {topic.category}
                </div>
                <div className="text-base font-semibold text-slate-900">
                  {topic.titleTa}
                </div>
                <p className="text-sm text-slate-600">{topic.titleEn}</p>
              </div>
              <div className="mt-5 flex items-center gap-1.5 text-xs font-medium text-teal-700">
                <span>Start chatting</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Daily Tamil Phrases with Real TTS */}
      <section className="space-y-4 pb-6">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Everyday Tamil Phrases & Proverbs
          </h2>
          <span className="text-xs text-slate-500">
            Click Listen to hear pronunciation
          </span>
        </div>

        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {DAILY_TAMIL_PHRASES.map((item) => {
            const ttsKey = `phrase-${item.id}`;
            const isPlaying = playingKey === ttsKey;
            const isLoading = loadingTtsKey === ttsKey;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="text-base font-semibold text-slate-900">
                    {item.tamil}
                  </div>
                  <div className="text-sm text-slate-700">{item.tanglish}</div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{item.english}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.context}</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      isPlaying
                        ? onStopSpeech()
                        : onPlaySpeech(ttsKey, item.tamil)
                    }
                    disabled={isLoading}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700" />
                    ) : isPlaying ? (
                      <Square className="h-3.5 w-3.5 fill-teal-700 text-teal-700" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-teal-700" />
                    )}
                    <span>{isPlaying ? "Stop" : "Listen"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onStartTopic(
                        `"${item.tamil}" — இந்த வாக்கியத்தோட அர்த்தத்தையும், இதை எப்படியெல்லாம் நண்பர்கள்கிட்ட பேசும்போது பயன்படுத்தலாம் என்பதையும் சொல்லு இன்பா.`
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-100 px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-200 whitespace-nowrap shrink-0"
                  >
                    <span>Ask Inba</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
