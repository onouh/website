import { execFileSync } from "node:child_process";

const output = execFileSync("vercel", [
  "logs", "--project", "website", "--scope", "onouh",
  "--environment", "production", "--query", "portfolio-funnel",
  "--limit", "10000", "--json",
], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });

const columns = ["case_study_view", "pdf_download", "demo_open", "email_copy",
  "contact_submit", "contact_accepted", "contact_delivered"];
const rows = new Map();
const seen = new Set();
for (const line of output.trim().split("\n")) {
  const entry = JSON.parse(line);
  if (entry.type === "summary") {
    console.log("Production", entry.timeRange.start, "to", entry.timeRange.end);
    if (entry.pagination?.hasMore || entry.excludedIntervals?.length) {
      console.warn("Partial results. The log query has gaps or more pages.");
    }
    continue;
  }
  const message = entry.data?.message ?? entry.message;
  if (!message?.startsWith("portfolio-funnel ")) continue;
  const { event, project, id } = JSON.parse(message.slice("portfolio-funnel ".length));
  const key = event + ":" + id;
  if (!columns.includes(event) || !id || seen.has(key)) continue;
  seen.add(key);
  if (!rows.has(project)) rows.set(project, Object.fromEntries(columns.map(c => [c, 0])));
  rows.get(project)[event]++;
}
if (rows.size) console.table(Object.fromEntries(rows));
else console.log("No portfolio events in this window.");
