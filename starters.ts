import type { FriendMode } from "../types";

export interface StarterPrompt {
  id: string;
  category: string;
  titleTa: string;
  titleEn: string;
  prompt: string;
  mode?: FriendMode;
}

export interface DailyTamilPhrase {
  id: string;
  tamil: string;
  tanglish: string;
  english: string;
  context: string;
}

export const MODE_OPTIONS: {
  id: FriendMode;
  labelTa: string;
  labelEn: string;
  description: string;
}[] = [
  {
    id: "nanban",
    labelTa: "நண்பன்",
    labelEn: "Friendly Tamil",
    description: "Warm everyday spoken Tamil with natural comfort",
  },
  {
    id: "pure_tamil",
    labelTa: "தூய தமிழ்",
    labelEn: "Pure Tamil",
    description: "Graceful, clear Tamil without loanwords",
  },
  {
    id: "tanglish",
    labelTa: "Tanglish",
    labelEn: "Tanglish Mix",
    description: "Casual Tamil in English script + English",
  },
];

export const VOICE_OPTIONS: {
  id: "Kore" | "Puck" | "Zephyr";
  label: string;
  tone: string;
}[] = [
  { id: "Kore", label: "Kore", tone: "Warm & clear" },
  { id: "Puck", label: "Puck", tone: "Upbeat & lively" },
  { id: "Zephyr", label: "Zephyr", tone: "Calm & thoughtful" },
];

export const EMPTY_STATE_STARTERS: StarterPrompt[] = [
  {
    id: "mood-check",
    category: "Heart-to-Heart",
    titleTa: "இன்னைக்கு மனசு கொஞ்சம் சோர்வா இருக்கு",
    titleEn: "Feeling a bit tired today — let's talk",
    prompt: "இன்னைக்கு மனசு கொஞ்சம் சோர்வா இருக்கு நண்பா. கொஞ்சம் உற்சாகமா பேசலாமா?",
  },
  {
    id: "cooking-idea",
    category: "Kitchen & Food",
    titleTa: "சுவையான இரவு உணவு ஐடியா சொல்லு",
    titleEn: "Quick South Indian dinner ideas",
    prompt: "இன்னைக்கு நைட்டுக்கு சீக்கிரமா, சுவையா சமைக்க ஒரு நல்ல தென்னிந்திய சமையல் ஐடியா சொல்லு நண்பா!",
  },
  {
    id: "tamil-proverb",
    category: "Tamil Wisdom",
    titleTa: "ஒரு அழகான தமிழ் பழமொழி சொல்லு",
    titleEn: "Share a meaningful Tamil proverb & story",
    prompt: "வாழ்க்கைக்குப் பயன்படுற ஒரு அழகான தமிழ் பழமொழியும், அதோட அர்த்தத்தையும் எளிமையா சொல்லு.",
  },
  {
    id: "work-plan",
    category: "Daily Helper",
    titleTa: "என் நாளை திட்டமிட உதவு",
    titleEn: "Help me organize my tasks calmly",
    prompt: "இன்னைக்கு எனக்கு நிறைய வேலை இருக்கு, எதுல இருந்து ஆரம்பிக்கிறதுனு குழப்பமா இருக்கு. கொஞ்சம் திட்டமிட உதவுறியா?",
  },
];

export const QUICK_TOPICS: StarterPrompt[] = [
  {
    id: "morning-motivation",
    category: "Morning Boost",
    titleTa: "காலை உற்சாகம்",
    titleEn: "Positive start for a busy day",
    prompt: "காலை வணக்கம் இன்பா! இன்னைக்கு ஒரு புது நாளா நல்ல எனர்ஜியோட தொடங்க எனக்கு ஒரு சின்ன உற்சாக வார்த்தை சொல்லு.",
  },
  {
    id: "filter-kaapi-chat",
    category: "Casual Hangout",
    titleTa: "பில்டர் காபி அரட்டை",
    titleEn: "Lighthearted banter & stories",
    prompt: "ஒரு சூடான பில்டர் காபி குடிச்ச மாதிரி, ஜாலியா ஒரு சின்ன கதை அல்லது சிரிக்க வைக்கிற விஷயம் சொல்லு நண்பா!",
  },
  {
    id: "tamil-cinema-music",
    category: "Music & Cinema",
    titleTa: "இளையராஜா & ரஹ்மான் பாடல்கள்",
    titleEn: "Classic Tamil songs for any mood",
    prompt: "மழை நேரத்துல கேட்க அருமையான தமிழ் மெலடி பாடல்கள் சில பரிந்துரை பண்ணு நண்பா.",
  },
  {
    id: "write-tamil-message",
    category: "Writing Helper",
    titleTa: "வாழ்த்துச் செய்தி எழுத",
    titleEn: "Craft a warm Tamil birthday or thank-you note",
    prompt: "என் நெருங்கிய நண்பனுக்கு பிறந்தநாள் வாழ்த்து சொல்ல ஒரு அழகான, மனசைத் தொடுற தமிழ் வாழ்த்துச் செய்தி எழுதித் தரியா?",
  },
  {
    id: "learn-tamil-daily",
    category: "Language Practice",
    titleTa: "தமிழ் பேசப் பழகலாம்",
    titleEn: "Practice everyday Tamil in Tanglish",
    prompt: "Naan konjam konjama Tamil pesuradhu practice pannanum nanba. Enakku daily use aagura 5 easy Tamil sentences solli thariya?",
    mode: "tanglish",
  },
  {
    id: "pure-tamil-essay",
    category: "Pure Tamil",
    titleTa: "தூய தமிழில் உரையாடல்",
    titleEn: "Explore graceful Pure Tamil expressions",
    prompt: "தூய தமிழில் அன்றாட உரையாடலில் நாம் எளிதாகப் பயன்படுத்தக்கூடிய அழகான சொற்கள் சிலவற்றை உதாரணத்துடன் சொல்லுங்கள்.",
    mode: "pure_tamil",
  },
];

export const DAILY_TAMIL_PHRASES: DailyTamilPhrase[] = [
  {
    id: "phrase-1",
    tamil: "எல்லாம் நல்லபடியா நடக்கும், கவலைப்படாத!",
    tanglish: "Ellam nallapadiyaa nadakkum, kavalaippadaadha!",
    english: "Everything will work out well, don't worry!",
    context: "Reassuring a friend",
  },
  {
    id: "phrase-2",
    tamil: "சாப்பிட்டாச்சா? கொஞ்சம் ஓய்வு எடு.",
    tanglish: "Saappittaachaa? Konjam oivu edu.",
    english: "Have you eaten? Take a little rest.",
    context: "Caring check-in",
  },
  {
    id: "phrase-3",
    tamil: "சிறு துளி பெரு வெள்ளம்.",
    tanglish: "Siru thuli peru vellam.",
    english: "Little drops make a mighty ocean.",
    context: "Classic Tamil proverb on consistency",
  },
  {
    id: "phrase-4",
    tamil: "யாதும் ஊரே யாவரும் கேளிர்.",
    tanglish: "Yaadhum oore yaavarum kelir.",
    english: "Every town is our hometown, and everyone is our kin.",
    context: "Purananuru — Kaniyan Pungundranar",
  },
];
