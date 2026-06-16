import { createFileRoute, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, MapPin, ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import {
  fetchProfile,
  fetchSkillsForUser,
  fetchReviewsForUser,
  fetchProfilesByIds,
} from "@/lib/api";
import { EXPERIENCE_LABELS, SESSION_DURATIONS } from "@/lib/constants";
import { UserAvatar } from "@/components/UserAvatar";
import { StarRating } from "@/components/StarRating";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/profile/$id")({
  head: () => ({ meta: [{ title: "Mentor profile — SkillSwap" }] }),
  component: () => (
    <AppShell>
      <ProfilePage />
    </AppShell>
  ),
});

function ProfilePage() {
  const { id } = useParams({ from: "/profile/$id" });
  const { user } = useAuth();
  const isSelf = user?.id === id;

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", id],
    queryFn: () => fetchProfile(id),
  });
  const { data: skills } = useQuery({
    queryKey: ["skills", id],
    queryFn: () => fetchSkillsForUser(id),
  });
  const { data: reviews } = useQuery({
    queryKey: ["reviews", id],
    queryFn: () => fetchReviewsForUser(id),
  });
  const reviewerIds = Array.from(new Set((reviews ?? []).map((r) => r.reviewer_id)));
  const { data: people } = useQuery({
    queryKey: ["reviewers", reviewerIds.join(",")],
    queryFn: () => fetchProfilesByIds(reviewerIds),
    enabled: reviewerIds.length > 0,
  });

  if (isLoading)
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  if (!profile)
    return <div className="py-20 text-center text-muted-foreground">Profile not found.</div>;

  const offered = (skills ?? []).filter((s) => s.type === "offer");
  const wanted = (skills ?? []).filter((s) => s.type === "want");
  const rs = reviews ?? [];
  const avg = rs.length ? rs.reduce((a, r) => a + r.rating, 0) / rs.length : 0;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/marketplace">
          <ArrowLeft size={16} /> Back to explore
        </Link>
      </Button>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-elegant">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <UserAvatar name={profile.full_name} url={profile.avatar_url} className="h-20 w-20" />
          <div className="flex-1">
            <h1 className="font-display text-2xl font-bold">
              {profile.full_name || "SkillSwap member"}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm capitalize text-muted-foreground">
              {profile.location && (
                <span className="flex items-center gap-1">
                  <MapPin size={14} /> {profile.location}
                </span>
              )}
              <span>· {EXPERIENCE_LABELS[profile.experience_level]}</span>
            </div>
            <StarRating value={avg} count={rs.length} className="mt-2" />
          </div>
          {!isSelf && (
            <BookDialog mentorId={id} mentorName={profile.full_name} offered={offered.map((s) => s.name)} />
          )}
        </div>
        {profile.bio && <p className="mt-4 text-muted-foreground">{profile.bio}</p>}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <SkillList title="Can teach" items={offered.map((s) => s.name)} variant="secondary" />
        <SkillList title="Wants to learn" items={wanted.map((s) => s.name)} variant="accent" />
      </div>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-elegant">
        <h2 className="font-display text-xl font-semibold">Reviews</h2>
        {rs.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No reviews yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {rs.map((r) => (
              <div key={r.id} className="border-b border-border pb-4 last:border-0">
                <div className="flex items-center gap-2">
                  <UserAvatar
                    name={people?.[r.reviewer_id]?.full_name ?? "?"}
                    url={people?.[r.reviewer_id]?.avatar_url}
                    className="h-8 w-8"
                  />
                  <span className="text-sm font-medium">
                    {people?.[r.reviewer_id]?.full_name || "Member"}
                  </span>
                  <StarRating value={r.rating} showValue={false} className="ml-auto" />
                </div>
                {r.comment && <p className="mt-2 text-sm text-muted-foreground">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SkillList({
  title,
  items,
  variant,
}: {
  title: string;
  items: string[];
  variant: "secondary" | "accent";
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-elegant">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.length === 0 && <span className="text-sm text-muted-foreground">None listed.</span>}
        {items.map((s) => (
          <Badge
            key={s}
            className={
              variant === "secondary"
                ? "bg-secondary text-secondary-foreground hover:bg-secondary"
                : "bg-accent/15 text-accent hover:bg-accent/15"
            }
          >
            {s}
          </Badge>
        ))}
      </div>
    </div>
  );
}

function BookDialog({
  mentorId,
  mentorName,
  offered,
}: {
  mentorId: string;
  mentorName: string;
  offered: string[];
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [skill, setSkill] = useState(offered[0] ?? "");
  const [date, setDate] = useState("");
  const [duration, setDuration] = useState("30");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const book = async () => {
    if (!user) return;
    if (!skill || !date) {
      toast.error("Pick a skill and a date/time");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("sessions").insert({
      requester_id: user.id,
      mentor_id: mentorId,
      skill_name: skill,
      scheduled_at: new Date(date).toISOString(),
      duration_min: Number(duration),
      message: message.slice(0, 300),
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Session requested!");
    setOpen(false);
    setMessage("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="hero" disabled={offered.length === 0}>
          {offered.length === 0 ? "No skills offered" : "Book a session"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Book a session with {mentorName || "this mentor"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Skill to learn</Label>
            <Select value={skill} onValueChange={setSkill}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a skill" />
              </SelectTrigger>
              <SelectContent>
                {offered.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="date">Date & time</Label>
              <Input
                id="date"
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Duration</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SESSION_DURATIONS.map((d) => (
                    <SelectItem key={d} value={String(d)}>
                      {d} min
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="msg">Message (optional)</Label>
            <Textarea
              id="msg"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={2}
              placeholder="What would you like to focus on?"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="hero" onClick={book} disabled={saving}>
            {saving && <Loader2 className="animate-spin" size={16} />} Send request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
