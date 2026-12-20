import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function useAuthRole() {
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    async function getRole() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      if (data) setRole(data.role as string);
    }
    getRole();
  }, []);

  return role;
}
