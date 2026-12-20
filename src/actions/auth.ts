"use server";

import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

export async function signIn(prevState: unknown, formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const redirectTo = (formData.get("redirectTo") as string) || "/dashboard";

  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  redirect(redirectTo);
}

export async function signUp(prevState: unknown, formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const headersList = await headers();
  const origin = headersList.get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.session) {
    redirect("/onboarding");
  }

  return { message: "Check your email for the confirmation link to complete school setup." };
}

export async function completeSchoolOnboarding(prevState: unknown, formData: FormData) {
  const schoolName = (formData.get("schoolName") as string)?.trim();
  const rawCode = (formData.get("schoolCode") as string)?.trim().toUpperCase();
  const region = (formData.get("region") as string)?.trim() || "Central";
  const district = (formData.get("district") as string)?.trim() || "Kampala";
  const fullName = (formData.get("fullName") as string)?.trim();
  const phone = (formData.get("phone") as string)?.trim() || null;

  if (!schoolName || !fullName) {
    return { error: "School name and Director full name are required." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    return {
      error: "Server configuration missing SUPABASE_SERVICE_ROLE_KEY. Please add it in Vercel & .env.local.",
    };
  }

  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  // Check if already onboarded
  const { data: existingProfile } = await admin
    .from("profiles")
    .select("school_id")
    .eq("id", user.id)
    .maybeSingle();

  if (existingProfile?.school_id) {
    redirect("/dashboard");
  }

  const fallbackSuffix = Math.floor(100 + Math.random() * 900);
  const baseSlug = schoolName
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 6)
    .toUpperCase() || "SCH";
  const schoolCode = rawCode || `${baseSlug}-${fallbackSuffix}`;

  const { data: school, error: schoolError } = await admin
    .from("schools")
    .insert({
      name: schoolName,
      code: schoolCode,
      region,
      district,
      country: "Uganda",
      currency: "UGX",
    })
    .select("id")
    .single();

  if (schoolError || !school) {
    return { error: schoolError?.message || "Failed to create school record." };
  }

  const { error: profileError } = await admin.from("profiles").upsert({
    id: user.id,
    school_id: school.id,
    full_name: fullName,
    role: "director",
    phone,
    is_active: true,
  });

  if (profileError) {
    return { error: profileError.message };
  }

  // Seed default Uganda school wallets (ignore errors if table/trigger differs)
  await admin.from("finance_wallets").insert([
    { school_id: school.id, name: "Cash Office", balance: 0 },
    { school_id: school.id, name: "School Bank Account", balance: 0 },
    { school_id: school.id, name: "MTN MoMo Merchant", balance: 0 },
  ]);

  // Seed default academic settings if table exists
  await admin.from("school_academic_settings").upsert({
    school_id: school.id,
    current_year: new Date().getFullYear(),
    current_term: "Term 1",
  });

  redirect("/dashboard");
}

export async function requestPasswordReset(prevState: unknown, formData: FormData) {
  const email = formData.get("email") as string;
  const headersList = await headers();
  const origin = headersList.get("origin");

  if (!email) {
    return { error: "Email is required" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/reset-password`,
  });

  if (error) {
    return { error: error.message };
  }

  return { message: "Check your email for the password reset link." };
}

export async function updatePassword(prevState: unknown, formData: FormData) {
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!password || !confirmPassword) {
    return { error: "Password and confirm password are required" };
  }

  if (password !== confirmPassword) {
    return { error: "Passwords do not match" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password,
  });

  if (error) {
    return { error: error.message };
  }

  return { message: "Password updated successfully." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
