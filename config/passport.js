import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import jwt from "jsonwebtoken";
import db from "../config/db.js";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0].value;

        // cek user
        const [rows] = await db.query(
          "SELECT * FROM users WHERE email = ?",
          [email]
        );

        let user;
        if (rows.length === 0) {
          // register otomatis
          const [result] = await db.query(
            `INSERT INTO users 
             (name, email, provider, role, is_verified)
             VALUES (?, ?, 'google', 'user', 1)`,
            [profile.displayName, email]
          );

          user = {
            id: result.insertId,
            name: profile.displayName,
            email,
            role: "user",
          };
        } else {
          user = rows[0];
        }

        return done(null, user);
      } catch (err) {
        done(err, null);
      }
    }
  )
);

export default passport;
