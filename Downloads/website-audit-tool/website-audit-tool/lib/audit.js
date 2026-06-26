import axios from "axios";
import * as cheerio from "cheerio";
import tls from "tls";
import { URL } from "url";

/**
 * 1. PageSpeed Insights - Performance, SEO, Accessibility, Best Practices
 * Free tier: 25,000 requests/day
 * Docs: https://developers.google.com/speed/docs/insights/v5/get-started
 */
export async function getPageSpeedScores(url) {
  const apiKey = process.env.PAGESPEED_API_KEY;
  const endpoint = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

  // Google's API requires repeated `category=` params, not array/bracket notation.
  // Build the query string manually so axios doesn't serialize it as category[]=...
  const params = new URLSearchParams();
  params.append("url", url);
  params.append("key", apiKey);
  ["PERFORMANCE", "SEO", "ACCESSIBILITY", "BEST_PRACTICES"].forEach((c) => params.append("category", c));

  try {
    const { data } = await axios.get(`${endpoint}?${params.toString()}`, {
      timeout: 90000,
    });

    const categories = data.lighthouseResult?.categories;

    if (!categories) {
      throw new Error("No lighthouseResult.categories in response");
    }

    return {
      performance: Math.round((categories?.performance?.score || 0) * 100),
      seo: Math.round((categories?.seo?.score || 0) * 100),
      accessibility: Math.round((categories?.accessibility?.score || 0) * 100),
      bestPractices: Math.round((categories?.["best-practices"]?.score || 0) * 100),
    };
  } catch (err) {
    const detail = err.response?.data?.error?.message || err.message;
    throw new Error(`PageSpeed API failed: ${detail}`);
  }
}

/**
 * 2. SSL Check - using Node's native TLS module (fast, free, no API key needed)
 * For a deeper scan later, SSL Labs API (ssllabs.com/ssltest) can be swapped in.
 */
export function checkSSL(urlString) {
  return new Promise((resolve) => {
    try {
      const parsed = new URL(urlString);
      if (parsed.protocol !== "https:") {
        return resolve({ valid: false, grade: "N/A", daysUntilExpiry: null, note: "Site not using HTTPS" });
      }

      const socket = tls.connect(
        { host: parsed.hostname, port: 443, servername: parsed.hostname, timeout: 8000 },
        () => {
          const cert = socket.getPeerCertificate();
          const validTo = new Date(cert.valid_to);
          const daysUntilExpiry = Math.ceil((validTo - new Date()) / (1000 * 60 * 60 * 24));

          resolve({
            valid: socket.authorized,
            grade: socket.authorized ? "Valid" : "Invalid",
            daysUntilExpiry,
          });
          socket.end();
        }
      );

      socket.on("error", () => {
        resolve({ valid: false, grade: "Error", daysUntilExpiry: null, note: "Could not establish SSL connection" });
      });

      socket.on("timeout", () => {
        socket.destroy();
        resolve({ valid: false, grade: "Timeout", daysUntilExpiry: null });
      });
    } catch (err) {
      resolve({ valid: false, grade: "Error", daysUntilExpiry: null, note: err.message });
    }
  });
}

/**
 * 3. Crawl homepage HTML - check meta tags, alt tags, and sample broken links
 * Kept lightweight: only checks first 15 links to stay fast for bulk processing.
 */
export async function crawlPage(url) {
  const issues = [];

  let html;
  try {
    const { data } = await axios.get(url, {
      timeout: 15000,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; AuditBot/1.0)" },
    });
    html = data;
  } catch (err) {
    issues.push({ type: "crawl", severity: "high", message: "Homepage could not be fetched (site may be down)" });
    return { issues, brokenLinks: [], wordpress: false };
  }

  const $ = cheerio.load(html);

  // Meta tag checks
  const title = $("title").text().trim();
  const metaDescription = $('meta[name="description"]').attr("content");

  if (!title) issues.push({ type: "seo", severity: "high", message: "Missing <title> tag" });
  if (!metaDescription) issues.push({ type: "seo", severity: "medium", message: "Missing meta description" });

  // Alt tag checks
  const imagesWithoutAlt = $("img")
    .filter((i, el) => !$(el).attr("alt"))
    .map((i, el) => $(el).attr("src") || $(el).attr("data-src") || "(no src found)")
    .get();

  if (imagesWithoutAlt.length > 0) {
    issues.push({
      type: "accessibility",
      severity: "medium",
      message: `${imagesWithoutAlt.length} image(s) missing alt attributes`,
      details: imagesWithoutAlt.slice(0, 30),
    });
  }

  // WordPress detection
  const isWordpress =
    html.includes("wp-content") || html.includes("wp-json") || $('meta[name="generator"]').attr("content")?.includes("WordPress");

  // Sample broken link check (max 15 links, to keep bulk processing fast)
  const links = $("a[href]")
    .map((i, el) => $(el).attr("href"))
    .get()
    .filter((href) => href.startsWith("http"))
    .slice(0, 15);

  const brokenLinks = [];
  await Promise.all(
    links.map(async (link) => {
      try {
        const res = await axios.head(link, { timeout: 6000, validateStatus: () => true });
        if (res.status >= 400) brokenLinks.push({ link, status: res.status });
      } catch {
        brokenLinks.push({ link, status: "unreachable" });
      }
    })
  );

  if (brokenLinks.length > 0) {
    issues.push({
      type: "broken_link",
      severity: "high",
      message: `${brokenLinks.length} broken link(s) found (sampled from first 15)`,
      details: brokenLinks.map((b) => `${b.link} (status: ${b.status})`),
    });
  }

  return { issues, brokenLinks, wordpress: isWordpress };
}

/**
 * 4. Combine everything into one issue report
 */
export async function runFullAudit(url) {
  const report = {
    url,
    scores: { performance: null, seo: null, accessibility: null, bestPractices: null },
    ssl: { valid: null, grade: null, daysUntilExpiry: null },
    issues: [],
    overallHealthScore: null,
  };

  // Run all three checks in parallel for speed
  const [pageSpeedResult, sslResult, crawlResult] = await Promise.allSettled([
    getPageSpeedScores(url),
    checkSSL(url),
    crawlPage(url),
  ]);

  if (pageSpeedResult.status === "fulfilled") {
    report.scores = pageSpeedResult.value;
    if (report.scores.performance < 50) {
      report.issues.push({ type: "speed", severity: "high", message: `Low performance score: ${report.scores.performance}/100` });
    }
    if (report.scores.seo < 70) {
      report.issues.push({ type: "seo", severity: "medium", message: `SEO score needs improvement: ${report.scores.seo}/100` });
    }
  } else {
    console.error("PageSpeed fetch failed:", pageSpeedResult.reason?.message);
    report.issues.push({
      type: "speed",
      severity: "medium",
      message: `Could not fetch PageSpeed data (${pageSpeedResult.reason?.message || "unknown error"})`,
    });
  }

  if (sslResult.status === "fulfilled") {
    report.ssl = sslResult.value;
    if (!report.ssl.valid) {
      report.issues.push({ type: "ssl", severity: "high", message: "SSL certificate invalid or missing" });
    } else if (report.ssl.daysUntilExpiry !== null && report.ssl.daysUntilExpiry < 15) {
      report.issues.push({ type: "ssl", severity: "high", message: `SSL certificate expires in ${report.ssl.daysUntilExpiry} days` });
    }
  }

  if (crawlResult.status === "fulfilled") {
    report.issues.push(...crawlResult.value.issues);
    report.wordpress = crawlResult.value.wordpress;
  }

  // Simple overall health score: average of available scores, penalized per issue
  const scoreValues = Object.values(report.scores).filter((v) => v !== null);
  const avgScore = scoreValues.length ? scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length : 50;
  const penalty = report.issues.filter((i) => i.severity === "high").length * 8 + report.issues.filter((i) => i.severity === "medium").length * 4;
  report.overallHealthScore = Math.max(0, Math.round(avgScore - penalty));

  return report;
}
