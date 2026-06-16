import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;
export type Skill = Tables<"skills">;
export type SessionRow = Tables<"sessions">;
export type Review = Tables<"reviews">;

export interface RatingSummary {
  avg: number;
  count: number;
}

export interface MentorCard {
  profile: Profile;
  offered: Skill[];
  wanted: Skill[];
  rating: RatingSummary;
}

export async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchSkillsForUser(userId: string): Promise<Skill[]> {
  const { data, error } = await supabase
    .from("skills")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function fetchReviewsForUser(userId: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("reviewee_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

function summarize(reviews: Review[], userId: string): RatingSummary {
  const mine = reviews.filter((r) => r.reviewee_id === userId);
  if (mine.length === 0) return { avg: 0, count: 0 };
  const avg = mine.reduce((s, r) => s + r.rating, 0) / mine.length;
  return { avg, count: mine.length };
}

export async function fetchMentors(excludeUserId?: string): Promise<MentorCard[]> {
  const [profilesRes, skillsRes, reviewsRes] = await Promise.all([
    supabase.from("profiles").select("*"),
    supabase.from("skills").select("*"),
    supabase.from("reviews").select("*"),
  ]);
  if (profilesRes.error) throw profilesRes.error;
  if (skillsRes.error) throw skillsRes.error;
  if (reviewsRes.error) throw reviewsRes.error;

  const skills = skillsRes.data ?? [];
  const reviews = reviewsRes.data ?? [];

  return (profilesRes.data ?? [])
    .filter((p) => p.id !== excludeUserId)
    .map((profile) => ({
      profile,
      offered: skills.filter((s) => s.user_id === profile.id && s.type === "offer"),
      wanted: skills.filter((s) => s.user_id === profile.id && s.type === "want"),
      rating: summarize(reviews, profile.id),
    }));
}

export async function fetchMySessions(userId: string): Promise<SessionRow[]> {
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .or(`requester_id.eq.${userId},mentor_id.eq.${userId}`)
    .order("scheduled_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function fetchProfilesByIds(ids: string[]): Promise<Record<string, Profile>> {
  if (ids.length === 0) return {};
  const { data, error } = await supabase.from("profiles").select("*").in("id", ids);
  if (error) throw error;
  const map: Record<string, Profile> = {};
  (data ?? []).forEach((p) => (map[p.id] = p));
  return map;
}
