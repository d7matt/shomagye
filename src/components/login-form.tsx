"use client";

import { useActionState } from "react";
import { signIn } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const [state, action, isPending] = useActionState(signIn, null);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Login</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <Input id="email" name="email" type="email" required />
          </div>
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <Input id="password" name="password" type="password" required />
          </div>
          {state?.error && (
            <p className="text-sm text-destructive" role="alert">{state.error}</p>
          )}
          <Button className="w-full" disabled={isPending} type="submit">
            {isPending ? "Signing in..." : "Sign in"}
          </Button>
          <div className="text-center text-sm space-y-2 mt-4">
            <p>
              <Link href="/signup" className="underline">Sign up</Link>
            </p>
            <p>
              <Link href="/forgot-password" className="underline">Forgot password?</Link>
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
