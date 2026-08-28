import { GmailMessage } from "../models/GmailMessage.js";

async function saveMessage(userId, messageId, data) {
  await GmailMessage.findOneAndUpdate(
    { userId, messageId },
    { $set: { ...data, lastFetchedAt: new Date() } },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
}

export async function saveJobEmails(userId, emails) {
  try {
    await Promise.all(
      emails.map((email) =>
        saveMessage(userId, email.id, {
          sender: email.sender,
          subject: email.subject,
          snippet: email.snippet,
          source: email.source,
          receivedAt: email.receivedAt,
          jobCount: email.jobCount,
          jobs: email.jobs,
        }),
      ),
    );
  } catch (error) {
    console.error("Could not save job emails to MongoDB:", error.message);
  }
}

export async function saveRawGmailMessages(userId, messages) {
  try {
    await Promise.all(
      messages.map((message) =>
        saveMessage(userId, message.id, {
          rawMessage: message,
        }),
      ),
    );
  } catch (error) {
    console.error("Could not save raw Gmail messages to MongoDB:", error.message);
  }
}
