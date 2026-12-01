import { buildSummary } from "@/lib/summary";

export const dynamic = "force-dynamic";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  // Data changes at most a few times a day; let the CDN serve it for 5 minutes.
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
};

/** Public read-only API: prices, dealer rates, risk, forecast and 22K history. */
export function GET(request) {
  const { searchParams } = new URL(request.url);
  const days = Math.min(Math.max(Number(searchParams.get("days")) || 365, 7), 1500);
  return Response.json(buildSummary({ historyDays: days }), { headers: CORS });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
