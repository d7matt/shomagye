"use client";

import { useActionState, useState } from "react";
import { signIn } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const [state, action, isPending] = useActionState(signIn, null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });

  const emailError = touched.email && !email ? "Email address is required." : "";
  const passwordError = touched.password && !password ? "Password is required." : "";

  return (
    <div className="w-full max-w-md mx-auto px-4">
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground font-semibold text-lg px-3.5 py-1.5 shadow-sm mb-3">
          Shomagye
        </div>
        <p className="text-sm text-muted-foreground">Thriving Schools. Connected Parents. Guided Learners.</p>
      </div>

      <Card className="border border-border/60 shadow-sm bg-card">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-xl font-semibold tracking-tight">Sign in to your account</CardTitle>
          <CardDescription>Enter your credential details to access your portal session.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={action} className="space-y-4">
            <input type="hidden" name="redirectTo" value={redirectTo} />
            
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Email Address
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                placeholder="bursar@school.ac.ug"
                required
                disabled={isPending}
                aria-invalid={!!emailError}
              />
              <p className="text-[0.7rem] text-muted-foreground">Use your institutional or registered email.</p>
              {emailError && <p className="text-xs text-destructive font-medium" role="alert">{emailError}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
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
              <p className="text-[0.7rem] text-muted-foreground">Minimum 8 characters securely encrypted.</p>
              {passwordError && <p className="text-xs text-destructive font-medium" role="alert">{passwordError}</p>}
            </div>

            {state?.error && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive" role="alert">
                <p className="font-medium">Authentication Failed</p>
                <p className="text-xs mt-0.5">{state.error}</p>
              </div>
            )}

            <Button className="w-full font-medium" disabled={isPending || !email || !password} type="submit">
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Authenticating session...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col items-center justify-center gap-2 border-t bg-muted/30 py-4 text-xs text-muted-foreground">
          <p>
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="font-medium text-primary hover:underline">
              Create school account
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
