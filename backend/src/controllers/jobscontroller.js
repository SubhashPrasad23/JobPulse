import { google } from "googleapis";
import { config } from "../config/config.js";
import { extractJobListings, getAllowedSourceQuery, getSafeLimit, getSourceName, isLikelyJobAlert } from "../utils/job-email-extractor.js";
import { saveJobEmails } from "../utils/gmail-storage.js";

function createOAuth2Client(user) {
  const oauth2Client = new google.auth.OAuth2(
    config.GOOGLE_CLIENT_ID,
    config.GOOGLE_CLIENT_SECRET,
    config.googleCallbackUrl,
  );

  oauth2Client.setCredentials({
    access_token: user.accessToken,
    refresh_token: user.refreshToken,
  });

  return oauth2Client;
}

function getHeader(headers, name) {
  return headers?.find((header) => header.name?.toLowerCase() === name.toLowerCase())?.value || "";
}

async function listMessageIds(gmail, query, limit, pageToken, includeSpamTrash = false) {
  const response = await gmail.users.messages.list({
    userId: "me",
    ...(query ? { q: query } : {}),
    maxResults: Math.min(100, limit),
    ...(pageToken ? { pageToken } : {}),
    includeSpamTrash,
  });

  return {
    messages: response.data.messages || [],
    nextPageToken: response.data.nextPageToken || null,
  };
}

function normalizeEmailMessage(message) {
  const jobs = extractJobListings(message).filter((job) => {
    return !/^(security advice|security alert|account security)$/i.test(job.title?.trim() || "");
  });
  const sender = getHeader(message.payload?.headers, "From").trim();
  const subject = getHeader(message.payload?.headers, "Subject").trim();
  const snippet = message.snippet || "";

  if (jobs.length === 0 && !isLikelyJobAlert(subject, snippet, sender)) return null;

  return {
    id: message.id,
    sender,
    subject,
    snippet,
    source: jobs[0]?.source || getSourceName(sender) || "Job platform",
    receivedAt: Number(message.internalDate) ? new Date(Number(message.internalDate)).toISOString() : null,
    jobCount: jobs.length,
    jobs,
  };
}

export async function getJobEmails(req, res) {
  try {
    const user = req.user;

    if (!user.accessToken && !user.refreshToken) {
      return res.status(400).json({ error: "No Gmail access token found. Please sign in again." });
    }

    const gmail = google.gmail({
      version: "v1",
      auth: createOAuth2Client(user),
    });
    const limit = getSafeLimit(req.query.limit);
    const pageToken = typeof req.query.pageToken === "string" ? req.query.pageToken : undefined;
    const page = await listMessageIds(gmail, getAllowedSourceQuery(), limit, pageToken);
    const details = await Promise.allSettled(
      page.messages.map((message) =>
        gmail.users.messages.get({
          userId: "me",
          id: message.id,
          format: "full",
        }),
      ),
    );

    const emails = details
      .filter((result) => result.status === "fulfilled")
      .map((result) => normalizeEmailMessage(result.value.data))
      .filter(Boolean)
      .sort((left, right) => new Date(right.receivedAt || 0) - new Date(left.receivedAt || 0));

    const jobs = emails.flatMap((email) => email.jobs);

    await saveJobEmails(user._id, emails);

    return res.json({
      emails,
      jobs,
      total: jobs.length,
      emailTotal: emails.length,
      nextPageToken: page.nextPageToken,
    });
  } catch (error) {
    console.error("Error extracting job emails:", error.message);

    if (error.code === 401 || error.message?.includes("invalid_grant")) {
      return res.status(401).json({ error: "Gmail access expired. Please sign in again." });
    }

    return res.status(500).json({ error: "Failed to extract job emails from Gmail." });
  }
}

export async function getJobEmail(req, res) {
  try {
    const user = req.user;

    if (!user.accessToken && !user.refreshToken) {
      return res.status(400).json({ error: "No Gmail access token found. Please sign in again." });
    }

    const gmail = google.gmail({
      version: "v1",
      auth: createOAuth2Client(user),
    });
    const response = await gmail.users.messages.get({
      userId: "me",
      id: req.params.messageId,
      format: "full",
    });
    const email = normalizeEmailMessage(response.data);

    if (!email) {
      return res.status(404).json({ error: "This Gmail message is not a supported job alert." });
    }

    await saveJobEmails(user._id, [email]);

    return res.json(email);
  } catch (error) {
    console.error("Error loading one job email:", error.message);

    if (error.code === 401 || error.message?.includes("invalid_grant")) {
      return res.status(401).json({ error: "Gmail access expired. Please sign in again." });
    }

    return res.status(500).json({ error: "Failed to load this job email." });
  }
}
