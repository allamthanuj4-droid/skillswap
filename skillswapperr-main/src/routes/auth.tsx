import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Repeat2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>) => ({
    redirect: typeof s.redirect === "string" ? s.redirect : "/marketplace",
  }),
  component: AuthPage,
});

const schema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(6, "Password must be at least 6 characters").max(72),
  name: z.string().trim().max(80).optional(),
});

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate({ to: redirect });
  }, [user, navigate, redirect]);

  const submit = async (mode: "login" | "signup", form: HTMLFormElement) => {
    const fd = new FormData(form);
    const parsed = schema.safeParse({
      email: fd.get("email"),
      password: fd.get("password"),
      name: fd.get("name") ?? undefined,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: parsed.data.name || "" },
          },
        });
        if (error) throw error;
        toast.success("Welcome to SkillSwap!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) throw error;
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Google sign-in failed");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-soft px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-elevated">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow">
            <Repeat2 size={24} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold">Welcome to SkillSwap</h1>
          <p className="mt-1 text-sm text-muted-foreground">Teach, learn, and grow together.</p>
        </div>

        <Button variant="outline" className="w-full" onClick={google} disabled={loading}>
          Continue with Google
        </Button>
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
        </div>

        <Tabs defaultValue="login">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Log in</TabsTrigger>
            <TabsTrigger value="signup">Sign up</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <form
              className="mt-4 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                submit("login", e.currentTarget);
              }}
            >
              <Field id="email" label="Email" type="email" />
              <Field id="password" label="Password" type="password" />
              <Button variant="hero" className="w-full" disabled={loading}>
                {loading && <Loader2 className="animate-spin" size={16} />} Log in
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form
              className="mt-4 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                submit("signup", e.currentTarget);
              }}
            >
              <Field id="name" label="Full name" type="text" />
              <Field id="email" label="Email" type="email" />
              <Field id="password" label="Password" type="password" />
              <Button variant="hero" className="w-full" disabled={loading}>
                {loading && <Loader2 className="animate-spin" size={16} />} Create account
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function Field({ id, label, type }: { id: string; label: string; type: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} type={type} required={id !== "name"} />
    </div>
  );
}
