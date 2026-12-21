// The choices in the "Help me choose" picker. The browser shows them and the server only accepts these exact values.
export const MOOD_OPTIONS = [
  { value: "cozy", label: "Cozy and feel-good" }, { value: "funny", label: "Funny" }, { value: "scary", label: "Scary" },
  { value: "mind", label: "Mind-bending" }, { value: "emotional", label: "Emotional" }, { value: "exciting", label: "Exciting" },
  { value: "romantic", label: "Romantic" }, { value: "epic", label: "Epic" }, { value: "dark", label: "Dark and gritty" }, { value: "family", label: "Family fun" },
] as const;

export const WHO_OPTIONS = [
  { value: "alone", label: "Just me" }, { value: "date", label: "Date night" }, { value: "friends", label: "With friends" }, { value: "family", label: "With family" },
] as const;

export const ERA_OPTIONS = [
  { value: "recent", label: "Recent (last 3 years)" }, { value: "2010s", label: "2010s" }, { value: "2000s", label: "2000s" },
  { value: "90s", label: "1990s" }, { value: "80s", label: "1980s" }, { value: "classic", label: "Classics (before 1990)" },
] as const;

export const LENGTH_OPTIONS = [
  { value: "short", label: "Short (under 100 min)" }, { value: "long", label: "Long (over 140 min)" },
] as const;

export const RATING_OPTIONS = [
  { value: "6", label: "6 and up" }, { value: "7", label: "7 and up" }, { value: "8", label: "8 and up" },
] as const;

export const PICKER_LANGUAGES = [
  { value: "en", label: "English" }, { value: "hi", label: "Hindi" }, { value: "ur", label: "Urdu" }, { value: "pa", label: "Punjabi" },
  { value: "ko", label: "Korean" }, { value: "ja", label: "Japanese" }, { value: "fr", label: "French" }, { value: "es", label: "Spanish" }, { value: "tr", label: "Turkish" },
] as const;

export interface PickerChoices {
  mood?: string; who?: string; genres: number[]; era?: string; length?: string; rating?: string; lang?: string;
}
