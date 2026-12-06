import validator from 'validator';
import { User } from '../models/User.model.js';
import { env } from '../config/env.js';

/**
 * Makes sure the admin from ADMIN_EMAIL / ADMIN_PASSWORD exists, so a fresh
 * (empty) production database has someone who can open /admin.
 *
 * - No account with that email → created as admin with ADMIN_PASSWORD.
 * - Account exists but isn't admin → promoted to admin (password untouched).
 * - Already admin → nothing changes; the password is never overwritten.
 *
 * Never stops the server: problems are logged.
 */
export const ensureAdminFromEnv = async () => {
  if (!env.adminEmail || !env.adminPassword) return;

  // Same normalization as the login form, so the admin can actually sign in.
  const email = validator.normalizeEmail(env.adminEmail.trim()) || env.adminEmail.trim().toLowerCase();

  try {
    const existing = await User.findOne({ email });
    if (!existing) {
      await User.create({ name: env.adminName, email, password: env.adminPassword, role: 'admin' });
      // eslint-disable-next-line no-console
      console.log(`👤 Admin account created: ${email}`);
    } else if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
      // eslint-disable-next-line no-console
      console.log(`👤 Existing account promoted to admin: ${email}`);
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`⚠️  Could not set up the admin account (${email}): ${err.message}`);
  }
};
