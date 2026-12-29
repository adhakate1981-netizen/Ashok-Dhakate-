export type ContentType =
  | "Instagram Caption"
  | "YouTube Script"
  | "10-Second Script"
  | "Blog Article"
  | "Story Writing"
  | "Product Description"
  | "Social Media Post"
  | "Idea Generator";

export type WritingTone =
  | "Professional"
  | "Creative"
  | "Funny"
  | "Friendly"
  | "Emotional";

export type ContentLength = "Short" | "Medium" | "Long";

export interface GenerationRequest {
  type: ContentType;
  category?: string;
  tone: WritingTone;
  length: ContentLength;
  audience: string;
  prompt: string;
}

export interface DraftRecord {
  id: string;
  type: ContentType;
  category?: string;
  tone: WritingTone;
  length: ContentLength;
  audience: string;
  prompt: string;
  content: string;
  createdAt: number;
}

export type VideoAspectRatio = "16:9" | "9:16";

export type VideoDimension = "1D" | "2D" | "3D" | "4D";

export type VideoDurationPreset = 10 | 20 | 30 | 60 | 120 | 300 | 600;

export type VoiceName = "Kore" | "Puck" | "Charon" | "Fenrir" | "Zephyr";

export type VoiceLanguage =
  | "en-US"
  | "en-GB"
  | "en-IN"
  | "hi-IN"
  | "es-ES"
  | "fr-FR"
  | "de-DE"
  | "ja-JP"
  | "pt-BR";

export type VoiceoverMode = "single" | "dialogue" | "design";

export interface DialogueLine {
  id: string;
  speaker: "A" | "B";
  text: string;
}

export interface VideoScene {
  headline: string;
  caption: string;
  narration: string;
  bgHex: string;
  accentHex: string;
  motion: "zoom" | "pan" | "slide" | "fade";
  durationSec: number;
}

export interface VideoStoryboard {
  title: string;
  aspectRatio: VideoAspectRatio;
  dimension: VideoDimension;
  scenes: VideoScene[];
  audioBase64?: string | null;
  audioMimeType?: string | null;
}

