import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { OnboardingForm } from "@/components/onboarding-form";

export default async function OnboardingContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Check if profile already exists and is complete
  const { data: profile } = await supabase
    .from("profiles")
    .select("school_id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.school_id && profile?.role) {
    redirect("/dashboard");
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-muted/20">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground font-semibold text-lg px-3.5 py-1.5 shadow-sm mb-3">
            Shomagye
          </div>
          <p className="text-sm text-muted-foreground">
            Thriving Schools. Connected Parents. Guided Learners.
          </p>
        </div>

        <Card className="border border-border/60 shadow-sm bg-card">
          <CardHeader className="space-y-1 pb-4">
            <div className="flex items-center gap-2 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="bg-primary/10 text-primary px-1.5 py-0.5 rounded">Step 1</span>
              <span>Institution Setup</span>
            </div>
            <CardTitle className="text-xl font-semibold tracking-tight">
              Set up your school workspace
            </CardTitle>
            <CardDescription>
              Create your multi-tenant school ledger, wallets, and Director profile in UGX.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <OnboardingForm defaultEmail={user.email} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
