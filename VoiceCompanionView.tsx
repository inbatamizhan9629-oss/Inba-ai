import React, { useRef, useState } from "react";
import { Loader2, Mic, Square, Volume2 } from "lucide-react";
import type { FriendMode, VoiceName } from "../types";

interface VoiceCompanionViewProps {
  mode: FriendMode;
  voice: VoiceName;
  playingKey: string | null;
  loadingTtsKey: string | null;
  onPlaySpeech: (key: string, text: string) => void;
  onStopSpeech: () => void;
  onSendToChat: (transcript: string) => Promise<string | null>;
}

export function VoiceCompanionView({
  mode,
  voice,
  playingKey,
  loadingTtsKey,
  onPlaySpeech,
  onStopSpeech,
  onSendToChat,
}: VoiceCompanionViewProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastTranscript, setLastTranscript] = useState("");
  const [lastReply, setLastReply] = useState("");
  const [readAloudText, setReadAloudText] = useState(
    "வணக்கம் நண்பா! இன்னைக்கு உங்க நாள் எப்படி போகுது? என் கூட தமிழ்ல தயங்காம பேசுங்க."
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function startRecording() {
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        await processAudioBlob(blob, mimeType);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setErrorMsg(
        "Microphone access is needed to speak with Inba. Please allow mic permission in your browser."
      );
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }

  async function processAudioBlob(blob: Blob, mimeType: string) {
    setIsProcessing(true);
    setErrorMsg(null);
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

      const transcribeRes = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioBase64: base64, mimeType }),
      });

      const transcribeData = await transcribeRes.json();
      if (!transcribeRes.ok) {
        throw new Error(transcribeData.error || "Could not transcribe audio.");
      }

      const transcript = (transcribeData.text || "").trim();
      if (!transcript) {
        setErrorMsg("Didn't catch any words. Try speaking a bit closer to the mic.");
        setIsProcessing(false);
        return;
      }

      setLastTranscript(transcript);
      const reply = await onSendToChat(transcript);
      if (reply) {
        setLastReply(reply);
        onPlaySpeech("voice-studio-reply", reply);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Voice processing failed.");
    } finally {
      setIsProcessing(false);
    }
  }

  const isReplyPlaying = playingKey === "voice-studio-reply";
  const isReplyLoading = loadingTtsKey === "voice-studio-reply";
  const isCustomPlaying = playingKey === "voice-studio-custom";
  const isCustomLoading = loadingTtsKey === "voice-studio-custom";

  return (
    <div className="mx-auto w-full max-w-[920px] px-4 py-8 sm:px-8 space-y-8">
      {/* Voice Conversation Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="relative h-20 w-20 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
            {!avatarError ? (
              <img
                src="/src/assets/images/inba_avatar_1796888636958.jpg"
                alt="INBA AI voice companion"
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-teal-700 text-xl font-semibold text-white">
                இ
              </div>
            )}
          </div>

          <div className="space-y-1.5 max-w-lg">
            <h1 className="headline-balance text-2xl font-semibold text-slate-900">
              குரல் உரையாடல் · Speak with Inba
            </h1>
            <p className="text-sm text-slate-600">
              Record a quick voice note in Tamil, Tanglish, or English. Inba will
              understand, reply in your selected style ({mode.replace("_", " ")}),
              and speak back in the {voice} voice.
            </p>
          </div>

          <div className="pt-2">
            {!isRecording ? (
              <button
                type="button"
                onClick={startRecording}
                disabled={isProcessing}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-teal-700 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Inba is thinking...</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    <span>Tap to Speak in Tamil</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-red-600 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-white animate-pulse" />
                <span>Listening... Tap to Send</span>
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="w-full max-w-lg rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}
        </div>

        {(lastTranscript || lastReply) && (
          <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-1.5">
              <div className="text-xs font-medium text-slate-500">You said</div>
              <p className="text-sm leading-relaxed text-slate-800">
                {lastTranscript}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-teal-700">
                  Inba replied
                </span>
                {lastReply && (
                  <button
                    type="button"
                    onClick={() =>
                      isReplyPlaying
                        ? onStopSpeech()
                        : onPlaySpeech("voice-studio-reply", lastReply)
                    }
                    disabled={isReplyLoading}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {isReplyLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : isReplyPlaying ? (
                      <Square className="h-3 w-3 fill-teal-700 text-teal-700" />
                    ) : (
                      <Volume2 className="h-3 w-3 text-teal-700" />
                    )}
                    <span>{isReplyPlaying ? "Stop" : "Replay"}</span>
                  </button>
                )}
              </div>
              <p className="text-sm leading-relaxed text-slate-800">
                {lastReply || "Waiting for reply..."}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Tamil Read-Aloud Helper */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Tamil Pronunciation & Read-Aloud
          </h2>
          <p className="text-sm text-slate-500">
            Type or paste any Tamil sentence below to hear how Inba reads it aloud.
          </p>
        </div>

        <textarea
          rows={3}
          value={readAloudText}
          onChange={(e) => setReadAloudText(e.target.value)}
          placeholder="இங்கே தமிழ் வாக்கியத்தை எழுதுங்க..."
          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() =>
              isCustomPlaying
                ? onStopSpeech()
                : onPlaySpeech("voice-studio-custom", readAloudText)
            }
            disabled={isCustomLoading || !readAloudText.trim()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            {isCustomLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
            ) : isCustomPlaying ? (
              <Square className="h-4 w-4 fill-teal-700 text-teal-700" />
            ) : (
              <Volume2 className="h-4 w-4 text-teal-700" />
            )}
            <span>{isCustomPlaying ? "Stop Audio" : "Read Aloud in Tamil"}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
