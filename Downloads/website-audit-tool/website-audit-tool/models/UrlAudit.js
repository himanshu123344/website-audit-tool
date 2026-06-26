import mongoose from "mongoose";

const IssueSchema = new mongoose.Schema(
  {
    type: { type: String, required: true }, // e.g. "speed", "ssl", "seo", "broken_link", "meta"
    severity: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    message: { type: String, required: true },
    details: { type: [String], default: undefined }, // e.g. list of image URLs or broken link URLs
  },
  { _id: false }
);

const UrlAuditSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["pending", "processing", "audited", "failed", "invalid"],
      default: "pending",
    },
    scores: {
      performance: { type: Number, default: null },
      seo: { type: Number, default: null },
      accessibility: { type: Number, default: null },
      bestPractices: { type: Number, default: null },
    },
    ssl: {
      valid: { type: Boolean, default: null },
      grade: { type: String, default: null },
      daysUntilExpiry: { type: Number, default: null },
    },
    issues: [IssueSchema],
    overallHealthScore: { type: Number, default: null },
    errorMessage: { type: String, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.UrlAudit || mongoose.model("UrlAudit", UrlAuditSchema);
