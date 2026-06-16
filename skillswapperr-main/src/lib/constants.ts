export const SKILL_CATEGORIES = [
  "Web Development",
  "Programming",
  "Design",
  "Video Editing",
  "Photography",
  "Music",
  "Public Speaking",
  "Languages",
  "Marketing",
  "Business",
  "Writing",
  "Data & AI",
  "Fitness & Wellness",
  "Cooking",
  "Other",
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const EXPERIENCE_LEVELS = [
  "beginner",
  "intermediate",
  "advanced",
  "expert",
] as const;

export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
};

export const SESSION_DURATIONS = [15, 30, 45, 60, 90] as const;

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
