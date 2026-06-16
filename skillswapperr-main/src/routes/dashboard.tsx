import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, CalendarClock, CheckCircle2, Star, GraduationCap } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import {
  fetchMySessions,
  fetchReviewsForUser,
  fetchSkillsForUser,
  fetchProfilesByIds,
} from "@/lib/api";
import { StarRating } from "@/components/StarRating";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — SkillSwap" }] }),
  component: () => (
    <AppShell>
      <Dashboard />
    </AppShell>
  ),
});

function Dashboard() {
  const { user } = useAuth();
  const uid = user!.id;

  const { data: sessions, isLoading } = useQuery({
    queryKey: ["sessions", uid],
    queryFn: () => fetchMySessions(uid),
  });
  const { data: reviews } = useQuery({
    queryKey: ["reviews", uid],
    queryFn: () => fetchReviewsForUser(uid),
  });
  const { data: skills } = useQuery({
    queryKey: ["skills", uid],
    queryFn: () => fetchSkillsForUser(uid),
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

  const list = sessions ?? [];
  const active = list.filter((s) => ["pending", "accepted"].includes(s.status)).length;
  const completed = list.filter((s) => s.status === "completed").length;
  const rs = reviews ?? [];
  const avg = rs.length ? rs.reduce((a, r) => a + r.rating, 0) / rs.length : 0;
  const offered = (skills ?? []).filter((s) => s.type === "offer").length;
  const wanted = (skills ?? []).filter((s) => s.type === "want").length;

  const stats = [
    { icon: CalendarClock, label: "Active sessions", value: active },
    { icon: CheckCircle2, label: "Completed", value: completed },
    { icon: Star, label: "Avg rating", value: avg ? avg.toFixed(1) : "—" },
    { icon: GraduationCap, label: "Skills offered / wanted", value: `${offered} / ${wanted}` },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">
          Welcome back{user?.user_metadata?.full_name ? `, ${user.user_metadata.full_name}` : ""}
        </h1>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/settings">Edit profile</Link>
          </Button>
          <Button variant="hero" asChild>
            <Link to="/marketplace">Explore mentors</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-5 shadow-elegant">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
              <s.icon size={20} />
            </div>
            <div className="mt-3 font-display text-2xl font-bold">{s.value}</div>
            <div className="text-sm text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      <section>
        <h2 className="font-display text-xl font-semibold">Recent reviews</h2>
        {rs.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No reviews yet — complete sessions to earn ratings.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {rs.slice(0, 6).map((r) => (
              <div key={r.id} className="rounded-2xl border border-border bg-card p-5 shadow-elegant">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={people?.[r.reviewer_id]?.full_name ?? "?"}
                    url={people?.[r.reviewer_id]?.avatar_url}
                    className="h-9 w-9"
                  />
                  <div className="font-medium">{people?.[r.reviewer_id]?.full_name || "Member"}</div>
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
