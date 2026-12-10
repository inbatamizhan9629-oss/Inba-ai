export type FriendMode = "nanban" | "pure_tamil" | "tanglish";

export type VoiceName = "Kore" | "Puck" | "Zephyr";

export type WorkspaceView = "chat" | "topics" | "voice";

export interface TranslationHelper {
  tanglish: string;
  english: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  createdAt: number;
  helper?: TranslationHelper;
}

export interface Conversation {
  id: string;
  title: string;
  mode: FriendMode;
  messages: ChatMessage[];
  updatedAt: number;
}
