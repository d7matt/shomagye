"use client";

import { useActionState, useState } from "react";
import { requestPasswordReset } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export function ForgotPasswordForm() {
  const [state, action, isPending] = useActionState(requestPasswordReset, null);
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState({ email: false });

  const emailError = touched.email && !email ? "Email address is required." : "";

  return (
    <div className="w-full max-w-md mx-auto px-4">
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground font-semibold text-lg px-3.5 py-1.5 shadow-sm mb-3">
          Shomagye Ledger
        </div>
        <p className="text-sm text-muted-foreground">Institutional Finance & Student Accounts</p>
      </div>

      <Card className="border border-border/60 shadow-sm bg-card">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-xl font-semibold tracking-tight">Recover your account</CardTitle>
          <CardDescription>We will send instructions to your registered email address.</CardDescription>
        </CardHeader>
        <CardContent>
          {state?.message ? (
            <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-sm text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-200">
              <p className="font-medium mb-1">Check your inbox</p>
              <p className="text-xs">{state.message}</p>
            </div>
          ) : (
            <form action={action} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Registered Email
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  placeholder="admin@school.ac.ug"
                  required
                  disabled={isPending}
                  aria-invalid={!!emailError}
                />
                <p className="text-[0.7rem] text-muted-foreground">Reset link will be sent to this address.</p>
                {emailError && <p className="text-xs text-destructive font-medium" role="alert">{emailError}</p>}
              </div>

              {state?.error && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive" role="alert">
                  <p className="font-medium">Reset Request Error</p>
                  <p className="text-xs mt-0.5">{state.error}</p>
                </div>
              )}

              <Button className="w-full font-medium" disabled={isPending || !!emailError || !email} type="submit">
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending instructions...
                  </>
                ) : (
                  "Send Reset Link"
                )}
              </Button>
            </form>
          )}
        </CardContent>
        <CardFooter className="flex flex-col items-center justify-center gap-2 border-t bg-muted/30 py-4 text-xs text-muted-foreground">
          <p>
            Remembered your password?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Sign in instead
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
