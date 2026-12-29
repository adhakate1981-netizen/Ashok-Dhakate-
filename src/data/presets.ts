import type {
  ContentLength,
  ContentType,
  VoiceLanguage,
  VoiceName,
  VoiceoverMode,
  WritingTone,
} from "../types/content";

export const CONTENT_TYPES: ContentType[] = [
  "Instagram Caption",
  "YouTube Script",
  "10-Second Script",
  "Blog Article",
  "Story Writing",
  "Product Description",
  "Social Media Post",
  "Idea Generator",
];

export const WRITING_TONES: WritingTone[] = [
  "Professional",
  "Creative",
  "Funny",
  "Friendly",
  "Emotional",
];

export const CONTENT_LENGTHS: { value: ContentLength; label: string; hint: string }[] = [
  { value: "Short", label: "Short", hint: "~80–120 words" },
  { value: "Medium", label: "Medium", hint: "~200–350 words" },
  { value: "Long", label: "Long", hint: "~500–800 words" },
];

export const AUDIENCE_PRESETS: string[] = [
  "General Readers",
  "Gen Z & Creators",
  "Founders & B2B",
  "Online Shoppers",
  "Students & Learners",
];

export const CONTENT_CATEGORIES: string[] = [
  "General",
  "Horror & Suspense",
  "Cartoons & Animation",
  "Funny & Comedy",
  "UGC & Creator Ads",
  "Tech & AI",
  "Gaming & Esports",
  "Motivation & Mindset",
  "Education & Explainer",
  "Lifestyle & Travel",
];

export const VOICE_OPTIONS: { value: VoiceName; label: string; vibe: string }[] = [
  { value: "Kore", label: "Kore (Clear)", vibe: "Crisp & balanced" },
  { value: "Puck", label: "Puck (Upbeat)", vibe: "Bright & energetic" },
  { value: "Zephyr", label: "Zephyr (Warm)", vibe: "Friendly & smooth" },
  { value: "Charon", label: "Charon (Deep)", vibe: "Rich & authoritative" },
  { value: "Fenrir", label: "Fenrir (Bold)", vibe: "Dramatic & intense" },
];

export const VOICE_LANGUAGES: { value: VoiceLanguage; label: string }[] = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "en-IN", label: "English (India)" },
  { value: "hi-IN", label: "Hindi (India)" },
  { value: "es-ES", label: "Spanish" },
  { value: "fr-FR", label: "French" },
  { value: "de-DE", label: "German" },
  { value: "ja-JP", label: "Japanese" },
  { value: "pt-BR", label: "Portuguese (Brazil)" },
];

export const VOICE_STYLE_PRESETS: { label: string; style: string }[] = [
  { label: "Warm Storyteller", style: "Warm, engaging storyteller with natural pacing" },
  { label: "Spooky Horror Narrator", style: "Eerie, suspenseful, slow-burn midnight horror narrator" },
  { label: "Cartoon & Animation", style: "Playful, animated, expressive character voice" },
  { label: "UGC Creator Ad", style: "Authentic, fast-paced, enthusiastic social creator" },
  { label: "News & Documentary", style: "Clear, authoritative broadcast documentary anchor" },
  { label: "Calm & Meditative", style: "Soft, unhurried, reassuring mindfulness guide" },
];

export interface ToolPreset {
  id: string;
  title: string;
  contentType: ContentType;
  recommendedTone: WritingTone;
  recommendedLength: ContentLength;
  recommendedAudience: string;
  description: string;
  samplePrompt: string;
}

export interface VoiceoverToolPreset {
  id: string;
  title: string;
  mode: VoiceoverMode;
  voice: VoiceName;
  language: VoiceLanguage;
  style: string;
  badge: string;
  description: string;
  sampleText: string;
}

export const AI_TOOLS: ToolPreset[] = [
  {
    id: "instagram-ai",
    title: "Instagram AI",
    contentType: "Instagram Caption",
    recommendedTone: "Friendly",
    recommendedLength: "Short",
    recommendedAudience: "Gen Z & Creators",
    description: "Scroll-stopping opening hooks, clean line spacing, and curated hashtags.",
    samplePrompt: "Morning matcha ritual at a sunlit minimalist desk before starting creative work",
  },
  {
    id: "youtube-ai",
    title: "YouTube AI",
    contentType: "YouTube Script",
    recommendedTone: "Creative",
    recommendedLength: "Long",
    recommendedAudience: "Gen Z & Creators",
    description: "Structured hooks, visual B-roll cues, talking points, and outro calls to action.",
    samplePrompt: "How to build a calm morning focus routine without burning out",
  },
  {
    id: "blog-writer",
    title: "Blog Writer",
    contentType: "Blog Article",
    recommendedTone: "Professional",
    recommendedLength: "Long",
    recommendedAudience: "Founders & B2B",
    description: "Editorial introductions, scannable subheadings, takeaways, and strong conclusions.",
    samplePrompt: "Why thoughtful async writing is replacing back-to-back status meetings",
  },
  {
    id: "story-ai",
    title: "Story AI",
    contentType: "Story Writing",
    recommendedTone: "Emotional",
    recommendedLength: "Medium",
    recommendedAudience: "General Readers",
    description: "Vivid sensory detail, natural character voice, and memorable pacing.",
    samplePrompt: "A small coastal bookshop that only opens its doors on rainy afternoons",
  },
  {
    id: "product-ai",
    title: "Product AI",
    contentType: "Product Description",
    recommendedTone: "Professional",
    recommendedLength: "Short",
    recommendedAudience: "Online Shoppers",
    description: "Benefit-driven headlines and persuasive copy crafted for higher conversion.",
    samplePrompt: "Hand-glazed ceramic travel mug with double-wall insulation and leakproof lid",
  },
  {
    id: "idea-generator",
    title: "Idea Generator",
    contentType: "Idea Generator",
    recommendedTone: "Creative",
    recommendedLength: "Medium",
    recommendedAudience: "Founders & B2B",
    description: "Eight distinct content angles with sharp headlines ready to draft.",
    samplePrompt: "Weekly content angles for an independent specialty coffee roastery",
  },
];

export const VOICEOVER_TOOLS: VoiceoverToolPreset[] = [
  {
    id: "voiceover-narrator",
    title: "Voiceover AI",
    mode: "single",
    voice: "Charon",
    language: "en-US",
    style: "Eerie, suspenseful, slow-burn midnight horror narrator",
    badge: "Single Voice · Multi-Language",
    description: "Studio narration in 9 languages with emotion presets, live voice previews, and WAV export.",
    sampleText:
      "Every clock in the old lighthouse stopped at three fourteen, except for the one ticking inside the cellar.",
  },
  {
    id: "podcast-dialogue",
    title: "Podcast & Dialogue AI",
    mode: "dialogue",
    voice: "Puck",
    language: "en-US",
    style: "Enthusiastic, natural podcast conversation",
    badge: "Dual Speaker · Backchanneling",
    description: "Two-host conversations with natural laughs, breaths, and realistic dialogue pacing.",
    sampleText: "",
  },
  {
    id: "voice-designer",
    title: "Custom Voice Designer",
    mode: "design",
    voice: "Fenrir",
    language: "en-US",
    style: "Energetic animated cartoon host with playful comic timing",
    badge: "Voice Design · Vocal Cues",
    description: "Direct custom character voices from scratch with expressive laughs, gasps, and breaths.",
    sampleText:
      "<breath> Hold onto your hats, folks! <laugh> Today our tiny toaster just launched into low Earth orbit!",
  },
];
