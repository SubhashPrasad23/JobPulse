import passport from "../utils/passport.js";
import { config } from "../config/config.js";

const GOOGLE_SCOPES = [
  "openid",
  "profile",
  "email",
  "https://www.googleapis.com/auth/gmail.readonly",
];

export function googleLogin(req, res, next) {
  if (!config.googleConfigured) {
    res.status(503).json({ error: "Google OAuth is not configured on this server." });
    return;
  }

  passport.authenticate("google", {
    scope: GOOGLE_SCOPES,
    accessType: "offline",
    prompt: "consent",
  })(req, res, next);
}

export function googleCallback(req, res, next) {
  if (!config.googleConfigured) {
    res.redirect(`${config.CLIENT_URL}/login?error=oauth_not_configured`);
    return;
  }

  passport.authenticate("google", {
    failureRedirect: `${config.CLIENT_URL}/login?error=google_auth_failed`,
  })(req, res, next);
}

export function googleCallbackSuccess(_req, res) {
  res.redirect(`${config.CLIENT_URL}/auth/callback`);
}

export function getCurrentUser(req, res) {
  res.set("Cache-Control", "no-store");

  if (!req.isAuthenticated() || !req.user) {
    res.json({ authenticated: false, user: null });
    return;
  }

  const user = req.user;
  res.json({
    authenticated: true,
    user: {
      id: user._id.toString(),
      email: user.email,
      displayName: user.displayName,
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl,
    },
  });
}

export function logout(req, res) {
  req.logout((error) => {
    if (error) {
      console.error("Logout session error:", error.message);
    }

    req.session.destroy((sessionError) => {
      if (sessionError) {
        console.error("Logout store error:", sessionError.message);
      }

      res.clearCookie("jobmail.sid.v2", {
        path: "/",
        httpOnly: true,
        secure: config.isProduction,
        sameSite: config.isProduction ? "none" : "lax",
      });
      res.json({ message: "Signed out successfully." });
    });
  });
}
