import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

async function LoginHandler({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const redirectTo = params.next || "/dashboard";
  return <LoginForm redirectTo={redirectTo} />;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Suspense fallback={<div>Loading...</div>}>
        <LoginHandler searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
