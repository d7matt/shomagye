"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const router = useRouter();
  const [profile, setProfile] = useState<{ full_name?: string | null; phone?: string | null; avatar_url?: string | null; role?: string | null } | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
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
    
    let avatarUrl = profile.avatar_url;
    if (avatarFile) {
        if (avatarFile.size > 2 * 1024 * 1024) return alert("File too large");
        const { data: uploadData } = await supabase.storage.from("avatars").upload(`${user.id}/avatar.${avatarFile.name.split('.').pop()}`, avatarFile, { upsert: true });
        if (uploadData) avatarUrl = supabase.storage.from("avatars").getPublicUrl(uploadData.path).data.publicUrl;
    }

    await supabase.from("profiles").update({
      full_name: profile.full_name,
      phone: profile.phone,
      avatar_url: avatarUrl
    }).eq("id", user.id);
    setIsEditing(false);
    router.refresh();
  }

  if (loading) return <div>Loading...</div>;

  return isEditing ? (
    <form onSubmit={updateProfile} className="space-y-4 max-w-md p-6">
      <h1 className="text-xl font-bold">Edit Profile</h1>
      <Input value={profile?.full_name ?? ""} onChange={(e) => setProfile((prev) => ({ ...(prev ?? {}), full_name: e.target.value } as { full_name?: string | null; phone?: string | null; avatar_url?: string | null; role?: string | null }))} placeholder="Full Name" />
      <Input type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} />
      <div className="flex gap-2">
        <Button type="submit">Save Changes</Button>
        <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
      </div>
    </form>
  ) : (
    <div className="space-y-4 max-w-md p-6">
      <h1 className="text-xl font-bold">Profile</h1>
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center font-bold text-2xl">
          {profile?.full_name?.split(' ').map(n => n[0]).join('') || 'U'}
        </div>
        <div>
          <p className="font-semibold text-lg">{profile?.full_name}</p>
          <p className="text-sm text-muted-foreground">{profile?.role}</p>
        </div>
      </div>
      <p><strong>Phone:</strong> {profile?.phone || 'Not set'}</p>
      <Button onClick={() => setIsEditing(true)}>Edit Profile</Button>
    </div>
  );
}
