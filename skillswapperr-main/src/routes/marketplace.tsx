import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Loader2, MapPin } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { fetchMentors } from "@/lib/api";
import { SKILL_CATEGORIES, EXPERIENCE_LEVELS, EXPERIENCE_LABELS } from "@/lib/constants";
import { UserAvatar } from "@/components/UserAvatar";
import { StarRating } from "@/components/StarRating";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/marketplace")({
  head: () => ({ meta: [{ title: "Explore mentors — SkillSwap" }] }),
  component: () => (
    <AppShell>
      <Marketplace />
    </AppShell>
  ),
});

function Marketplace() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [level, setLevel] = useState("all");
  const [minRating, setMinRating] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["mentors", user?.id],
    queryFn: () => fetchMentors(user?.id),
  });

  const results = useMemo(() => {
    let list = data ?? [];
    const term = q.trim().toLowerCase();
    if (term)
      list = list.filter(
        (m) =>
          m.profile.full_name.toLowerCase().includes(term) ||
          m.offered.some((s) => s.name.toLowerCase().includes(term)),
      );
    if (cat !== "all") list = list.filter((m) => m.offered.some((s) => s.category === cat));
    if (level !== "all") list = list.filter((m) => m.profile.experience_level === level);
    if (minRating !== "all") list = list.filter((m) => m.rating.avg >= Number(minRating));
    return list.filter((m) => m.offered.length > 0 || m.wanted.length > 0);
  }, [data, q, cat, level, minRating]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Explore mentors</h1>
        <p className="text-muted-foreground">Find people to learn from and swap skills with.</p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-elegant md:grid-cols-4">
        <div className="relative md:col-span-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or skill…"
            className="pl-9"
          />
        </div>
        <FilterSelect value={cat} onChange={setCat} placeholder="Category" options={SKILL_CATEGORIES} />
        <FilterSelect
          value={level}
          onChange={setLevel}
          placeholder="Experience"
          options={EXPERIENCE_LEVELS.map((l) => ({ value: l, label: EXPERIENCE_LABELS[l] }))}
        />
        <FilterSelect
          value={minRating}
          onChange={setMinRating}
          placeholder="Min rating"
          options={[
            { value: "4", label: "4★ & up" },
            { value: "3", label: "3★ & up" },
          ]}
        />
        <Button
          variant="ghost"
          onClick={() => {
            setQ("");
            setCat("all");
            setLevel("all");
            setMinRating("all");
          }}
        >
          Clear filters
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center text-muted-foreground">
          No mentors match your filters yet. Encourage friends to join SkillSwap!
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((m) => (
            <button
              key={m.profile.id}
              onClick={() => navigate({ to: "/profile/$id", params: { id: m.profile.id } })}
              className="flex flex-col rounded-2xl border border-border bg-card p-5 text-left shadow-elegant transition-all hover:-translate-y-1 hover:shadow-elevated"
            >
              <div className="flex items-center gap-3">
                <UserAvatar name={m.profile.full_name} url={m.profile.avatar_url} className="h-12 w-12" />
                <div className="min-w-0">
                  <div className="truncate font-display font-semibold">
                    {m.profile.full_name || "SkillSwap member"}
                  </div>
                  <div className="flex items-center gap-1 text-xs capitalize text-muted-foreground">
                    {m.profile.location && (
                      <>
                        <MapPin size={12} /> {m.profile.location} ·{" "}
                      </>
                    )}
                    {EXPERIENCE_LABELS[m.profile.experience_level]}
                  </div>
                </div>
              </div>
              <StarRating value={m.rating.avg} count={m.rating.count} className="mt-3" />
              {m.profile.bio && (
                <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{m.profile.bio}</p>
              )}
              <div className="mt-4">
                <div className="text-xs font-semibold text-muted-foreground">TEACHES</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {m.offered.slice(0, 4).map((s) => (
                    <Badge key={s.id} className="bg-secondary text-secondary-foreground hover:bg-secondary">
                      {s.name}
                    </Badge>
                  ))}
                  {m.offered.length === 0 && (
                    <span className="text-xs text-muted-foreground">No skills offered yet</span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  placeholder,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: readonly (string | { value: string; label: string })[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All {placeholder.toLowerCase()}</SelectItem>
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          const l = typeof o === "string" ? o : o.label;
          return (
            <SelectItem key={v} value={v}>
              {l}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
