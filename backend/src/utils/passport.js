import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { config } from "../config/config.js";
import { User } from "../models/User.js";

export function configurePassport() {
  if (!config.googleConfigured) {
    return;
  }

  passport.use(
    new GoogleStrategy(
      {
        clientID: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET,
        callbackURL: config.googleCallbackUrl,
        accessType: "offline",
        prompt: "consent",
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase();

          if (!email) {
            done(new Error("Google did not return an email address."));
            return;
          }

          const nameParts = (profile.name?.givenName || profile.displayName).split(" ");
          const updateData = {
            email,
            displayName: profile.displayName || email,
            firstName: profile.name?.givenName || nameParts[0],
            lastName: profile.name?.familyName || nameParts.slice(1).join(" ") || undefined,
            avatarUrl: profile.photos?.[0]?.value,
            accessToken,
          };

          if (refreshToken) {
            updateData.refreshToken = refreshToken;
          }

          const user = await User.findOneAndUpdate(
            { googleId: profile.id },
            {
              $set: updateData,
              $setOnInsert: { googleId: profile.id },
            },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
          );

          done(null, user);
        } catch (error) {
          done(error);
        }
      },
    ),
  );

  passport.serializeUser((user, done) => {
    done(null, user._id.toString());
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id);
      done(null, user ?? false);
    } catch (error) {
      done(error);
    }
  });
}

export default passport;
