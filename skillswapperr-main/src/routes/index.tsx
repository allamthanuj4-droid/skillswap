import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Repeat2, Compass, CalendarClock, Star, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { SKILL_CATEGORIES } from "@/lib/constants";
import heroImg from "@/assets/hero.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SkillSwap — Trade skills, learn together" },
      {
        name: "description",
        content:
          "Teach what you know, learn what you want. Match with peers and book short 1:1 micro-learning sessions on SkillSwap.",
      },
      { property: "og:title", content: "SkillSwap — Trade skills, learn together" },
      {
        property: "og:description",
        content: "A peer-to-peer platform to exchange skills through micro-learning sessions.",
      },
    ],
  }),
  component: Landing,
});

const STEPS = [
  { icon: Repeat2, title: "Offer & request", text: "List skills you can teach and the ones you want to learn." },
  { icon: Compass, title: "Find your match", text: "Browse mentors by category, level and rating." },
  { icon: CalendarClock, title: "Book a session", text: "Pick a time and meet for a focused micro-lesson." },
  { icon: Star, title: "Rate & grow", text: "Leave reviews and build a trusted reputation." },
];

function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const go = () => navigate({ to: user ? "/marketplace" : "/auth" });

  return (
    <div className="min-h-screen bg-gradient-soft">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-hero text-primary-foreground shadow-glow">
            <Repeat2 size={20} />
          </span>
          <span className="font-display text-lg font-bold">SkillSwap</span>
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <Button variant="hero" onClick={() => navigate({ to: "/marketplace" })}>
              Open app
            </Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => navigate({ to: "/auth" })}>Log in</Button>
              <Button variant="hero" onClick={() => navigate({ to: "/auth" })}>Get started</Button>
            </>
          )}
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
            <Sparkles size={14} className="text-accent" /> Peer-to-peer micro-learning
          </span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] md:text-6xl">
            Trade what you know for <span className="text-gradient">what you want to learn</span>.
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted-foreground">
            Teach Python, learn graphic design. Share public speaking, pick up video editing.
            SkillSwap connects you with peers for short, focused learning sessions.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="hero" size="xl" onClick={go}>
              Start swapping <ArrowRight size={18} />
            </Button>
            <Button variant="outline" size="xl" onClick={go}>
              Browse skills
            </Button>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -inset-4 rounded-3xl bg-gradient-hero opacity-20 blur-2xl" />
          <img
            src={heroImg}
            alt="People teaching and learning skills together"
            width={1024}
            height={1024}
            className="relative rounded-3xl border border-border shadow-elevated"
          />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center font-display text-3xl font-bold">How it works</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.title} className="rounded-2xl border border-border bg-card p-6 shadow-elegant">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                <s.icon size={22} />
              </div>
              <div className="mt-4 text-xs font-bold text-accent">STEP {i + 1}</div>
              <h3 className="mt-1 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="rounded-3xl bg-gradient-hero p-8 text-center text-primary-foreground shadow-elevated md:p-14">
          <h2 className="font-display text-3xl font-bold md:text-4xl">Hundreds of skills to explore</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {SKILL_CATEGORIES.map((c) => (
              <span key={c} className="rounded-full bg-primary-foreground/15 px-4 py-1.5 text-sm font-medium">
                {c}
              </span>
            ))}
          </div>
          <Button variant="accent" size="xl" className="mt-8" onClick={go}>
            Join SkillSwap free
          </Button>
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <Link to="/" className="font-display font-semibold text-foreground">SkillSwap</Link> — learn from
        each other.
      </footer>
    </div>
  );
}
