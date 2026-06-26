import { connectDB } from "@/lib/mongodb";
import UrlAudit from "@/models/UrlAudit";
import { runFullAudit } from "@/lib/audit";

// Very basic URL validation
function isValidUrl(str) {
  try {
    const u = new URL(str);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(req) {
  try {
    const { url } = await req.json();

    if (!url || !isValidUrl(url)) {
      return Response.json({ error: "Invalid URL. Must include http:// or https://" }, { status: 400 });
    }

    await connectDB();

    // Create record with "processing" status
    const record = await UrlAudit.create({ url, status: "processing" });

    // Run the audit (synchronous for single URL — bulk version will queue this)
    const report = await runFullAudit(url);

    record.status = "audited";
    record.scores = report.scores;
    record.ssl = report.ssl;
    record.issues = report.issues;
    record.overallHealthScore = report.overallHealthScore;
    await record.save();

    return Response.json({ success: true, report: record }, { status: 200 });
  } catch (err) {
    console.error("Audit error:", err);
    return Response.json({ error: "Audit failed", details: err.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    await connectDB();
    const audits = await UrlAudit.find().sort({ createdAt: -1 }).limit(50);
    return Response.json({ audits }, { status: 200 });
  } catch (err) {
    return Response.json({ error: "Failed to fetch audits", details: err.message }, { status: 500 });
  }
}
