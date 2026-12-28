import { NextResponse } from "next/server";
import { resolvePostLoginPath } from "@/lib/auth/authorization";

export async function GET(request: Request) {
  const destination = await resolvePostLoginPath();
  return NextResponse.redirect(new URL(destination, request.url));
}
