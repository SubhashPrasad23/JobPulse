import mongoose from "mongoose";

const { model, models, Schema } = mongoose;

const gmailMessageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    messageId: { type: String, required: true },
    sender: { type: String, trim: true },
    subject: { type: String, trim: true },
    snippet: { type: String },
    source: { type: String, trim: true },
    receivedAt: { type: Date },
    jobCount: { type: Number, default: 0 },
    jobs: { type: [Schema.Types.Mixed], default: [] },
    rawMessage: { type: Schema.Types.Mixed },
    lastFetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

gmailMessageSchema.index({ userId: 1, messageId: 1 }, { unique: true });

export const GmailMessage = models.GmailMessage || model("GmailMessage", gmailMessageSchema);
