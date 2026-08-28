import mongoose from "mongoose";

const { model, models, Schema } = mongoose;

const userSchema = new Schema(
  {
    googleId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    displayName: { type: String, required: true, trim: true },
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    avatarUrl: { type: String, trim: true },
    accessToken: { type: String },
    refreshToken: { type: String },
  },
  { timestamps: true },
);

export const User = models.User || model("User", userSchema);
