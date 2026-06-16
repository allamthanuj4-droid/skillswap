import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Check, X, CalendarClock, Star } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import {
  fetchMySessions,
  fetchProfilesByIds,
  fetchReviewsForUser,
  type SessionRow,
} from "@/lib/api";
import { UserAvatar } from "@/components/UserAvatar";
import { StarInput } from "@/components/StarRating";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/sessions")({
  head: () => ({ meta: [{ title: "Sessions — SkillSwap" }] }),
  component: () => (
    <AppShell>
      <Sessions />
    </AppShell>
  ),
});

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-warning/20 text-warning-foreground",
  accepted: "bg-success/20 text-success",
  rejected: "bg-destructive/15 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  completed: "bg-secondary text-secondary-foreground",
};

function Sessions() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const uid = user!.id;
  const [review, setReview] = useState<SessionRow | null>(null);

  const { data: sessions, isLoading } = useQuery({
    queryKey: ["sessions", uid],
    queryFn: () => fetchMySessions(uid),
  });
  const ids = Array.from(
    new Set((sessions ?? []).flatMap((s) => [s.requester_id, s.mentor_id])),
  );
  const { data: people } = useQuery({
    queryKey: ["session-people", ids.join(",")],
    queryFn: () => fetchProfilesByIds(ids),
    enabled: ids.length > 0,
  });

  const update = async (id: string, status: SessionRow["status"]) => {
    const { error } = await supabase.from("sessions").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Session ${status}`);
    qc.invalidateQueries({ queryKey: ["sessions", uid] });
  };

  if (isLoading)
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );

  const list = sessions ?? [];
  const incoming = list.filter((s) => s.mentor_id === uid && s.status === "pending");
  const upcoming = list.filter((s) => s.status === "accepted");
  const past = list.filter((s) => ["completed", "rejected", "cancelled"].includes(s.status));
  const outgoing = list.filter((s) => s.requester_id === uid && s.status === "pending");

  const Card = ({ s }: { s: SessionRow }) => {
    const otherId = s.requester_id === uid ? s.mentor_id : s.requester_id;
    const other = people?.[otherId];
    const isMentor = s.mentor_id === uid;
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-elegant sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <UserAvatar name={other?.full_name ?? "?"} url={other?.avatar_url} className="h-11 w-11" />
          <div>
            <div className="font-semibold">{s.skill_name}</div>
            <div className="text-sm text-muted-foreground">
              {isMentor ? "Requested by" : "With"} {other?.full_name || "member"} ·{" "}
              {format(new Date(s.scheduled_at), "MMM d, h:mm a")} · {s.duration_min}m
            </div>
            {s.message && <div className="mt-1 text-sm italic text-muted-foreground">“{s.message}”</div>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={STATUS_STYLE[s.status]}>{s.status}</Badge>
          {isMentor && s.status === "pending" && (
            <>
              <Button size="sm" variant="success" onClick={() => update(s.id, "accepted")}>
                <Check size={14} /> Accept
              </Button>
              <Button size="sm" variant="outline" onClick={() => update(s.id, "rejected")}>
                <X size={14} />
              </Button>
            </>
          )}
          {s.status === "accepted" && (
            <Button size="sm" variant="hero" onClick={() => update(s.id, "completed")}>
              Mark done
            </Button>
          )}
          {s.status === "completed" && (
            <Button size="sm" variant="accent" onClick={() => setReview(s)}>
              <Star size={14} /> Review
            </Button>
          )}
        </div>
      </div>
    );
  };

  const Section = ({ title, items }: { title: string; items: SessionRow[] }) =>
    items.length === 0 ? null : (
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {items.map((s) => (
          <Card key={s.id} s={s} />
        ))}
      </div>
    );

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold">Sessions</h1>
      {list.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center text-muted-foreground">
          <CalendarClock className="mx-auto mb-2 text-primary" /> No sessions yet. Book one from a
          mentor's profile.
        </div>
      )}
      <Section title="Requests to respond to" items={incoming} />
      <Section title="Upcoming" items={upcoming} />
      <Section title="Awaiting response" items={outgoing} />
      <Section title="Past" items={past} />

      <ReviewDialog
        session={review}
        uid={uid}
        onClose={() => setReview(null)}
        onDone={() => qc.invalidateQueries()}
      />
    </div>
  );
}

function ReviewDialog({
  session,
  uid,
  onClose,
  onDone,
}: {
  session: SessionRow | null;
  uid: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!session) return;
    const revieweeId = session.requester_id === uid ? session.mentor_id : session.requester_id;
    setSaving(true);
    const { error } = await supabase.from("reviews").insert({
      session_id: session.id,
      reviewer_id: uid,
      reviewee_id: revieweeId,
      rating,
      comment: comment.slice(0, 500),
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Review submitted");
    setComment("");
    setRating(5);
    onDone();
    onClose();
  };

  return (
    <Dialog open={!!session} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rate your session</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <StarInput value={rating} onChange={setRating} />
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="Share how it went…"
          />
        </div>
        <DialogFooter>
          <Button variant="hero" onClick={submit} disabled={saving}>
            {saving && <Loader2 className="animate-spin" size={16} />} Submit review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
