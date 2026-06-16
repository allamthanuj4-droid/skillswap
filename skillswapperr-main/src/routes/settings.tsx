import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { fetchProfile, fetchSkillsForUser, type Skill } from "@/lib/api";
import {
  SKILL_CATEGORIES,
  EXPERIENCE_LEVELS,
  EXPERIENCE_LABELS,
  type ExperienceLevel,
} from "@/lib/constants";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "My profile — SkillSwap" }] }),
  component: () => (
    <AppShell>
      <Settings />
    </AppShell>
  ),
});

function Settings() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const uid = user!.id;

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", uid],
    queryFn: () => fetchProfile(uid),
  });
  const { data: skills } = useQuery({
    queryKey: ["skills", uid],
    queryFn: () => fetchSkillsForUser(uid),
  });

  const [form, setForm] = useState({
    full_name: "",
    bio: "",
    location: "",
    avatar_url: "",
    experience_level: "beginner" as ExperienceLevel,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile)
      setForm({
        full_name: profile.full_name,
        bio: profile.bio,
        location: profile.location,
        avatar_url: profile.avatar_url ?? "",
        experience_level: profile.experience_level,
      });
  }, [profile]);

  const save = async () => {
    if (!form.full_name.trim()) {
      toast.error("Please add your name");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ ...form, avatar_url: form.avatar_url || null })
      .eq("id", uid);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile saved");
    qc.invalidateQueries({ queryKey: ["profile", uid] });
  };

  if (isLoading)
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold">My profile</h1>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-elegant">
        <div className="flex items-center gap-4">
          <UserAvatar name={form.full_name} url={form.avatar_url} className="h-16 w-16" />
          <div className="flex-1">
            <Label htmlFor="avatar_url">Profile photo URL</Label>
            <Input
              id="avatar_url"
              value={form.avatar_url}
              onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
              placeholder="https://…"
            />
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="full_name">Full name</Label>
            <Input
              id="full_name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="City, Country"
            />
          </div>
          <div>
            <Label>Experience level</Label>
            <Select
              value={form.experience_level}
              onValueChange={(v) => setForm({ ...form, experience_level: v as ExperienceLevel })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EXPERIENCE_LEVELS.map((l) => (
                  <SelectItem key={l} value={l}>
                    {EXPERIENCE_LABELS[l]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={form.bio}
              maxLength={500}
              rows={3}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Tell others what you love teaching and learning…"
            />
          </div>
        </div>
        <Button variant="hero" className="mt-5" onClick={save} disabled={saving}>
          {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} Save profile
        </Button>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <SkillManager
          uid={uid}
          type="offer"
          title="Skills I can teach"
          skills={(skills ?? []).filter((s) => s.type === "offer")}
        />
        <SkillManager
          uid={uid}
          type="want"
          title="Skills I want to learn"
          skills={(skills ?? []).filter((s) => s.type === "want")}
        />
      </div>
    </div>
  );
}

function SkillManager({
  uid,
  type,
  title,
  skills,
}: {
  uid: string;
  type: "offer" | "want";
  title: string;
  skills: Skill[];
}) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(SKILL_CATEGORIES[0]);

  const add = async () => {
    if (!name.trim()) return;
    const { error } = await supabase
      .from("skills")
      .insert({ user_id: uid, name: name.trim().slice(0, 60), category, type });
    if (error) return toast.error(error.message);
    setName("");
    qc.invalidateQueries({ queryKey: ["skills", uid] });
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("skills").delete().eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["skills", uid] });
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-elegant">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        {skills.length === 0 && <span className="text-sm text-muted-foreground">None yet.</span>}
        {skills.map((s) => (
          <span
            key={s.id}
            className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground"
          >
            {s.name}
            <button onClick={() => remove(s.id)} aria-label="Remove">
              <Trash2 size={13} className="text-muted-foreground hover:text-destructive" />
            </button>
          </span>
        ))}
      </div>
      <div className="mt-4 space-y-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Python, Guitar…"
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <div className="flex gap-2">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SKILL_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="accent" onClick={add}>
            <Plus size={16} /> Add
          </Button>
        </div>
      </div>
    </section>
  );
}
