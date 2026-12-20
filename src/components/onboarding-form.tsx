"use client";

import { useActionState } from "react";
import { completeSchoolOnboarding } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function OnboardingForm({ defaultEmail }: { defaultEmail?: string }) {
  const [state, action, isPending] = useActionState(completeSchoolOnboarding, null);

  return (
    <form action={action} className="space-y-4">
      {state?.error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {state.error}
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="schoolName" className="text-sm font-medium leading-none">
          School Name *
        </label>
        <Input
          id="schoolName"
          name="schoolName"
          placeholder="e.g., St. Jude Model Secondary School"
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="schoolCode" className="text-sm font-medium leading-none">
            School Code (Optional)
          </label>
          <Input
            id="schoolCode"
            name="schoolCode"
            placeholder="e.g., SJMSS-01"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="region" className="text-sm font-medium leading-none">
            Region
          </label>
          <select
            id="region"
            name="region"
            defaultValue="Central"
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="Central">Central</option>
            <option value="Eastern">Eastern</option>
            <option value="Northern">Northern</option>
            <option value="Western">Western</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="district" className="text-sm font-medium leading-none">
            District
          </label>
          <Input
            id="district"
            name="district"
            placeholder="e.g., Wakiso / Kampala / Mbarara"
            defaultValue="Kampala"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="phone" className="text-sm font-medium leading-none">
            Director Phone (Uganda)
          </label>
          <Input
            id="phone"
            name="phone"
            placeholder="e.g., 0762900282"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="fullName" className="text-sm font-medium leading-none">
          Director Full Name *
        </label>
        <Input
          id="fullName"
          name="fullName"
          placeholder="e.g., Daniel Nuwamanya"
          defaultValue={defaultEmail ? defaultEmail.split("@")[0] : ""}
          required
        />
      </div>

      <Button type="submit" className="w-full font-medium" disabled={isPending}>
        {isPending ? "Provisioning School Workspace..." : "Create School & Launch Dashboard"}
      </Button>
    </form>
  );
}
