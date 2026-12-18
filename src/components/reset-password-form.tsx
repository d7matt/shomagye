"use client";

import { useActionState, useState } from "react";
import { updatePassword } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export function ResetPasswordForm() {
  const [state, action, isPending] = useActionState(updatePassword, null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState({ password: false, confirmPassword: false });

  const passwordError = touched.password && password.length < 8 ? "Password must be at least 8 characters." : "";
  const matchError = touched.confirmPassword && password !== confirmPassword ? "Passwords do not match." : "";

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
          <CardTitle className="text-xl font-semibold tracking-tight">Set new password</CardTitle>
          <CardDescription>Ensure your new password is strong and secure.</CardDescription>
        </CardHeader>
        <CardContent>
          {state?.message ? (
            <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-sm text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-200">
              <p className="font-medium mb-1">Password updated</p>
              <p className="text-xs">{state.message}</p>
            </div>
          ) : (
            <form action={action} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  New Password
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  placeholder="••••••••"
                  required
                  disabled={isPending}
                  aria-invalid={!!passwordError}
                />
                {passwordError && <p className="text-xs text-destructive font-medium" role="alert">{passwordError}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="confirmPassword" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Confirm Password
                </label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, confirmPassword: true }))}
                  placeholder="••••••••"
                  required
                  disabled={isPending}
                  aria-invalid={!!matchError}
                />
                {matchError && <p className="text-xs text-destructive font-medium" role="alert">{matchError}</p>}
              </div>

              {state?.error && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive" role="alert">
                  <p className="font-medium">Update Error</p>
                  <p className="text-xs mt-0.5">{state.error}</p>
                </div>
              )}

              <Button className="w-full font-medium" disabled={isPending || !!passwordError || !!matchError || !password || !confirmPassword} type="submit">
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating password...
                  </>
                ) : (
                  "Update Password"
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
