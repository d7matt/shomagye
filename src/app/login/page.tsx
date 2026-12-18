import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const redirectTo = params.next || "/dashboard";

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <LoginForm redirectTo={redirectTo} />
    </div>
  );
}
