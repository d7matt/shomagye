"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function AttendanceClient() {
  const [tab, setTab] = useState<"roll-call" | "staff" | "gate-pass">("roll-call");

  return (
    <div className="space-y-6">
      <div className="flex gap-2 border-b pb-2">
        <Button
          variant={tab === "roll-call" ? "default" : "outline"}
          onClick={() => setTab("roll-call")}
        >
          Roll Call
        </Button>
        <Button
          variant={tab === "staff" ? "default" : "outline"}
          onClick={() => setTab("staff")}
        >
          Staff Clock-In
        </Button>
        <Button
          variant={tab === "gate-pass" ? "default" : "outline"}
          onClick={() => setTab("gate-pass")}
        >
          Gate Pass
        </Button>
      </div>

      {tab === "roll-call" && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Student Class Roll-Call</h2>
          <Button>Mark All Present</Button>
          {/* Add more Roll-Call elements */}
        </div>
      )}

      {tab === "staff" && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">EAT Staff Clock-In</h2>
          {/* Add Staff Clock-In elements */}
        </div>
      )}

      {tab === "gate-pass" && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Boarding Gate Pass</h2>
          {/* Add Gate Pass elements */}
        </div>
      )}
    </div>
  );
}
