"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ProfilePage() {
  const [profile, setProfile] = useState<{ full_name?: string | null; phone?: string | null; avatar_url?: string | null } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProfile() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
        setProfile(data);
      }
      setLoading(false);
    }
    fetchProfile();
  }, []);

  async function updateProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id) return;
    await supabase.from("profiles").update({
      full_name: profile.full_name,
      phone: profile.phone,
      avatar_url: profile.avatar_url
    }).eq("id", user.id);
    alert("Profile updated!");
  }

  if (loading) return <div>Loading...</div>;

  return (
    <form onSubmit={updateProfile} className="space-y-4 max-w-md p-6">
      <h1 className="text-xl font-bold">Edit Profile</h1>
      <Input value={profile?.full_name ?? ""} onChange={(e) => setProfile((prev) => ({ ...(prev ?? {}), full_name: e.target.value } as any))} placeholder="Full Name" />
      <Input value={profile?.phone || ''} onChange={(e) => setProfile((prev) => ({ ...(prev ?? {}), phone: e.target.value } as any))} placeholder="Phone" />
      <Button type="submit">Save Changes</Button>
    </form>
  );
}
