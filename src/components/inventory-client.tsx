"use client";

import { useState, useTransition } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  addStoreItemAction,
  recordStoreMovementAction,
  generateParentLinkAction,
} from "@/actions/inventory-parent";

interface StoreItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  current_qty: number;
  reorder_level: number;
  unit_cost_ugx: number;
}

interface StoreMovement {
  id: string;
  item_id: string;
  movement_type: "in" | "out";
  quantity: number;
  issued_to_or_source: string;
  notes: string | null;
  created_at: string;
}

interface StudentLinkRow {
  id: string;
  admission_number: string;
  full_name: string;
  class_name: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  token?: string;
}

export function InventoryClient({
  schoolName,
  items,
  movements,
  students,
}: {
  schoolName: string;
  items: StoreItem[];
  movements: StoreMovement[];
  students: StudentLinkRow[];
}) {
  const [tab, setTab] = useState<"store" | "parents">("store");
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  // Add Item Form
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState<"Kitchen & Food" | "Stationery & Exams" | "Uniforms & Sports" | "Maintenance & Lab">("Kitchen & Food");
  const [unit, setUnit] = useState("bags");
  const [initialQty, setInitialQty] = useState(0);
  const [reorderLevel, setReorderLevel] = useState(5);
  const [unitCost, setUnitCost] = useState(0);

  // Stock Movement Form
  const [selectedItemId, setSelectedItemId] = useState(items[0]?.id || "");
  const [moveType, setMoveType] = useState<"in" | "out">("out");
  const [moveQty, setMoveQty] = useState(1);
  const [party, setParty] = useState("");

  // Parent Tokens Map
  const [tokens, setTokens] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    students.forEach((s) => {
      if (s.token) map[s.id] = s.token;
    });
    return map;
  });

  const lowStockCount = items.filter((i) => Number(i.current_qty) <= Number(i.reorder_level)).length;
  const totalStockValue = items.reduce(
    (sum, i) => sum + Number(i.current_qty) * Number(i.unit_cost_ugx),
    0
  );

  function formatUgPhone(phone: string | null) {
    if (!phone) return "";
    const digits = phone.replace(/\D/g, "");
    if (digits.startsWith("0")) return `256${digits.slice(1)}`;
    if (digits.startsWith("256")) return digits;
    return `256${digits}`;
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Store Items Tracked</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{items.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Low-Stock Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{lowStockCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Store Valuation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">USh {totalStockValue.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Parent Links</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Object.keys(tokens).length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b pb-3">
        <Button variant={tab === "store" ? "default" : "outline"} onClick={() => setTab("store")}>
          Store Inventory & Stock Movements
        </Button>
        <Button variant={tab === "parents" ? "default" : "outline"} onClick={() => setTab("parents")}>
          Parent Magic-Link Portal
        </Button>
      </div>

      {msg && <div className="text-sm px-3 py-2 rounded-md bg-muted">{msg}</div>}

      {tab === "store" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Record Stock In / Out */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Record Stock In / Issue Stock</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <select
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name} (Available: {it.current_qty} {it.unit})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className="border rounded-md px-3 py-2 text-sm bg-background"
                    value={moveType}
                    onChange={(e) => setMoveType(e.target.value as "in" | "out")}
                  >
                    <option value="out">Stock Out (Issue to Dept)</option>
                    <option value="in">Stock In (Supplier Delivery)</option>
                  </select>
                  <Input
                    type="number"
                    min="0.5"
                    step="0.5"
                    placeholder="Quantity"
                    value={moveQty}
                    onChange={(e) => setMoveQty(Number(e.target.value))}
                  />
                </div>
                <Input
                  placeholder={moveType === "out" ? "Issued to (e.g. School Kitchen / S.3 Exam)" : "Supplier / LPO No."}
                  value={party}
                  onChange={(e) => setParty(e.target.value)}
                />
                <Button
                  disabled={isPending || !selectedItemId || !party || moveQty <= 0}
                  onClick={() =>
                    startTransition(async () => {
                      try {
                        await recordStoreMovementAction({
                          itemId: selectedItemId,
                          movementType: moveType,
                          quantity: moveQty,
                          issuedToOrSource: party,
                        });
                        setParty("");
                        setMsg("Stock movement recorded.");
                      } catch (e: unknown) {
                        setMsg(e instanceof Error ? e.message : "Failed to record stock movement");
                      }
                    })
                  }
                >
                  Save Stock Movement
                </Button>
              </CardContent>
            </Card>

            {/* Add New Store Item */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Add New Store Item</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  placeholder="Item Name (e.g. Cooking Oil 20L Jerrycan)"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className="border rounded-md px-3 py-2 text-sm bg-background"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as typeof category)}
                  >
                    <option value="Kitchen & Food">Kitchen & Food</option>
                    <option value="Stationery & Exams">Stationery & Exams</option>
                    <option value="Uniforms & Sports">Uniforms & Sports</option>
                    <option value="Maintenance & Lab">Maintenance & Lab</option>
                  </select>
                  <Input
                    placeholder="Unit (bags, reams, pieces)"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs text-muted-foreground">Opening Qty</label>
                    <Input type="number" value={initialQty} onChange={(e) => setInitialQty(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Reorder Alert</label>
                    <Input type="number" value={reorderLevel} onChange={(e) => setReorderLevel(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Unit Cost (USh)</label>
                    <Input type="number" value={unitCost} onChange={(e) => setUnitCost(Number(e.target.value))} />
                  </div>
                </div>
                <Button
                  variant="outline"
                  disabled={isPending || !itemName}
                  onClick={() =>
                    startTransition(async () => {
                      await addStoreItemAction({
                        name: itemName,
                        category,
                        unit,
                        initialQty,
                        reorderLevel,
                        unitCostUgx: unitCost,
                      });
                      setItemName("");
                      setMsg("New store item added.");
                    })
                  }
                >
                  Add Store Item
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Current Stock Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Current Store Balances</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2">Item</th>
                    <th className="py-2">Category</th>
                    <th className="py-2">In Stock</th>
                    <th className="py-2">Unit Cost</th>
                    <th className="py-2">Total Value</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => {
                    const low = Number(it.current_qty) <= Number(it.reorder_level);
                    return (
                      <tr key={it.id} className="border-b">
                        <td className="py-2 font-medium">{it.name}</td>
                        <td className="py-2">{it.category}</td>
                        <td className="py-2 font-semibold">
                          {it.current_qty} {it.unit}
                        </td>
                        <td className="py-2">USh {Number(it.unit_cost_ugx).toLocaleString()}</td>
                        <td className="py-2">
                          USh {(Number(it.current_qty) * Number(it.unit_cost_ugx)).toLocaleString()}
                        </td>
                        <td className="py-2">
                          <Badge variant={low ? "destructive" : "secondary"}>
                            {low ? "Low Stock — Reorder" : "Healthy"}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Recent Movements */}
          {movements.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Stock Movements</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2">Type</th>
                      <th className="py-2">Item</th>
                      <th className="py-2">Qty</th>
                      <th className="py-2">Department / Supplier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movements.map((m) => {
                      const item = items.find((i) => i.id === m.item_id);
                      return (
                        <tr key={m.id} className="border-b">
                          <td className="py-2">
                            <Badge variant={m.movement_type === "in" ? "secondary" : "outline"}>
                              {m.movement_type === "in" ? "STOCK IN" : "ISSUED OUT"}
                            </Badge>
                          </td>
                          <td className="py-2">{item?.name || "Item"}</td>
                          <td className="py-2 font-medium">
                            {m.quantity} {item?.unit || ""}
                          </td>
                          <td className="py-2">{m.issued_to_or_source}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {tab === "parents" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Zero-Download Parent Magic Links (Fees, Attendance & Fee-Locked Report Cards)
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2">Learner</th>
                  <th className="py-2">Class</th>
                  <th className="py-2">Guardian</th>
                  <th className="py-2">Portal Link</th>
                  <th className="py-2 text-right">Share</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => {
                  const tok = tokens[st.id];
                  const origin = typeof window !== "undefined" ? window.location.origin : "https://vercel.app";
                  const portalUrl = tok ? `${origin}/parent/${tok}` : "";
                  const waPhone = formatUgPhone(st.guardian_phone);
                  const waText = encodeURIComponent(
                    `Dear ${st.guardian_name || "Parent"}, view ${st.full_name}'s live fees statement, attendance, and report card at ${schoolName} here (no app download needed): ${portalUrl}`
                  );

                  return (
                    <tr key={st.id} className="border-b">
                      <td className="py-2 font-medium">
                        {st.full_name} <span className="text-xs text-muted-foreground">({st.admission_number})</span>
                      </td>
                      <td className="py-2">{st.class_name || "-"}</td>
                      <td className="py-2">
                        {st.guardian_name || "-"} ({st.guardian_phone || "No phone"})
                      </td>
                      <td className="py-2">
                        {tok ? (
                          <a
                            href={`/parent/${tok}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs underline text-primary"
                          >
                            Open Parent View
                          </a>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() =>
                              startTransition(async () => {
                                const newTok = await generateParentLinkAction(st.id);
                                setTokens((prev) => ({ ...prev, [st.id]: newTok }));
                                setMsg(`Magic link generated for ${st.full_name}.`);
                              })
                            }
                          >
                            Generate Link
                          </Button>
                        )}
                      </td>
                      <td className="py-2 text-right space-x-2">
                        {tok && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                navigator.clipboard.writeText(portalUrl);
                                setMsg("Copied parent magic link to clipboard.");
                              }}
                            >
                              Copy Link
                            </Button>
                            {waPhone && (
                              <a
                                href={`https://wa.me{waPhone}?text=${waText}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground"
                              >
                                Send on WhatsApp
                              </a>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
