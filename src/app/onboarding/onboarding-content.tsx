import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function OnboardingContent() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Check if profile already exists and is complete
  const { data: profile } = await supabase
    .from("profiles")
    .select("school_id, role")
    .eq("id", user.id)
    .single();

  if (profile?.school_id && profile?.role) {
    redirect("/dashboard");
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-muted/20">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground font-semibold text-lg px-3.5 py-1.5 shadow-sm mb-3">
              Shomagye Ledger
            </div>
            <p className="text-sm text-muted-foreground">Institutional Finance & Student Accounts</p>
        </div>

        <Card className="border border-border/60 shadow-sm bg-card">
          <CardHeader className="space-y-1 pb-4">
            <div className="flex items-center gap-2 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span className="bg-primary/10 text-primary px-1.5 py-0.5 rounded">Step 1</span>
                <span>Account Verification</span>
            </div>
            <CardTitle className="text-xl font-semibold tracking-tight">Complete your account setup</CardTitle>
            <CardDescription>Finalizing your profile details before you access the dashboard.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-muted/50 p-4 border border-border">
                <h4 className="font-medium text-sm mb-1">Administrator Action Required</h4>
                <p className="text-sm text-muted-foreground">Your account has been created, but profile association is pending. Please contact your school administrator to link your profile to the correct school institution.</p>
            </div>
            
            <Link href="/onboarding" className="w-full">
                <Button className="w-full font-medium" variant="outline">
                    Check Status Again
                </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
