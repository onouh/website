import { browserEvents, projectName, recordEvent } from "@/lib/funnel";

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return new Response(null, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const event = browserEvents.find((name) => name === body?.event);
  if (!event) return new Response(null, { status: 400 });
  recordEvent(event, projectName(body.project));
  return new Response(null, { status: 204 });
}
