import { google } from "googleapis";
import { config } from "../config/config.js";
import { saveRawGmailMessages } from "../utils/gmail-storage.js";

function createGmailClient(user) {
  const oauthClient = new google.auth.OAuth2(
    config.GOOGLE_CLIENT_ID,
    config.GOOGLE_CLIENT_SECRET,
    config.googleCallbackUrl,
  );

  oauthClient.setCredentials({
    access_token: user.accessToken,
    refresh_token: user.refreshToken,
  });

  return google.gmail({ version: "v1", auth: oauthClient });
}

function getMessageLimit(value) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return 20;
  return Math.min(Math.max(number, 1), 100);
}

async function getRawGmailMessage(gmail, messageId) {
  const response = await gmail.users.messages.get({
    userId: "me",
    id: messageId,
    format: "full",
  });

  return response.data;
}

export async function getRawGmailMessages(req, res) {
  try {
    const user = req.user;

    if (!user.accessToken && !user.refreshToken) {
      return res.status(400).json({ error: "No Gmail access token found. Please sign in again." });
    }

    const gmail = createGmailClient(user);
    const limit = getMessageLimit(req.query.limit);
    const searchQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const pageToken = typeof req.query.pageToken === "string" ? req.query.pageToken : "";

    const listResponse = await gmail.users.messages.list({
      userId: "me",
      ...(searchQuery ? { q: searchQuery } : {}),
      maxResults: limit,
      ...(pageToken ? { pageToken } : {}),
      includeSpamTrash: true,
    });

    const messageIds = listResponse.data.messages || [];

    const messageResults = await Promise.allSettled(
      messageIds.map((message) =>
        getRawGmailMessage(gmail, message.id),
      ),
    );

    const messages = messageResults
      .filter((result) => result.status === "fulfilled")
      .map((result) => result.value);

    await saveRawGmailMessages(user._id, messages);

    return res.json({
      messages,
      total: messages.length,
      nextPageToken: listResponse.data.nextPageToken || null,
      searchQuery,
    });
  } catch (error) {
    console.error("Error reading raw Gmail messages:", error.message);

    if (error.code === 401 || error.message?.includes("invalid_grant")) {
      return res.status(401).json({ error: "Gmail access expired. Please sign in again." });
    }

    return res.status(500).json({ error: "Failed to read raw Gmail messages." });
  }
}

export async function getRawGmailMessageById(req, res) {
  try {
    const user = req.user;

    if (!user.accessToken && !user.refreshToken) {
      return res.status(400).json({ error: "No Gmail access token found. Please sign in again." });
    }

    const gmail = createGmailClient(user);
    const message = await getRawGmailMessage(gmail, req.params.messageId);
    await saveRawGmailMessages(user._id, [message]);

    return res.json(message);
  } catch (error) {
    console.error("Error reading one raw Gmail message:", error.message);

    if (error.code === 401 || error.message?.includes("invalid_grant")) {
      return res.status(401).json({ error: "Gmail access expired. Please sign in again." });
    }

    return res.status(500).json({ error: "Failed to read this Gmail message." });
  }
}
