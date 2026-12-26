"use client";
import { useState } from "react"; import { createClient } from "@/lib/supabase/client";
export function LogoutButton() { const [loading, setLoading] = useState(false); return <button disabled={loading} onClick={async () => { setLoading(true); await createClient().auth.signOut(); window.location.assign("/login"); }} className="text-sm font-medium text-[#728092] hover:text-[#b13f3f] disabled:opacity-60">{loading ? "Saindo..." : "Sair"}</button>; }
