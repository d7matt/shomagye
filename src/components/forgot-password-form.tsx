"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

export function ForgotPasswordForm() {
  const [state, action, isPending] = useActionState(requestPasswordReset, null);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Forgot Password</CardTitle>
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
            {state?.error && (
              <p className="text-sm text-destructive">{state.error}</p>
            )}
            <Button className="w-full" disabled={isPending}>
              {isPending ? "Sending link..." : "Send Reset Link"}
            </Button>
          </form>
        )}
        <div className="mt-4 text-center text-sm">
          Remembered your password? <Link href="/login" className="underline">Login</Link>
        </div>
      </CardContent>
    </Card>
  );
}
