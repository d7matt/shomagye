"use client";

import { useActionState } from "react";
import { signUp } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

export function SignupForm() {
  const [state, action, isPending] = useActionState(signUp, null);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Sign Up</CardTitle>
      </CardHeader>
      <CardContent>
        {state?.message ? (
          <p className="text-sm text-green-600">{state.message}</p>
        ) : (
          <form action={action} className="space-y-4">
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
              {isPending ? "Signing up..." : "Sign up"}
            </Button>
          </form>
        )}
        <div className="mt-4 text-center text-sm">
          Already have an account? <Link href="/login" className="underline">Login</Link>
        </div>
      </CardContent>
    </Card>
  );
}
