import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Describes a connection string for the logs without revealing the
 * password: user name, host, database, password length and the usual
 * copy-paste mistakes (placeholders left in, <brackets>, spaces,
 * characters that must be URL-encoded).
 */
export function describeMongoUri(uri = '') {
  const m = /^(mongodb(?:\+srv)?):\/\/(.*)$/s.exec(uri);
  if (!m) return 'does not start with mongodb+srv:// or mongodb://';
  const rest = m[2];
  const at = rest.lastIndexOf('@');
  if (at === -1) return 'no "user:password@" part before the host';
  const creds = rest.slice(0, at);
  const hostPart = rest.slice(at + 1);
  const colon = creds.indexOf(':');
  const user = colon === -1 ? creds : creds.slice(0, colon);
  const pass = colon === -1 ? '' : creds.slice(colon + 1);
  const [hostAndDb] = hostPart.split('?');
  const slash = hostAndDb.indexOf('/');
  const host = slash === -1 ? hostAndDb : hostAndDb.slice(0, slash);
  const db = slash === -1 ? '' : hostAndDb.slice(slash + 1);

  const problems = [];
  if (!pass) problems.push('password is empty');
  if (/[<>]/.test(creds)) problems.push('user or password contains < or > (remove the brackets)');
  if (/\s/.test(creds)) problems.push('user or password contains spaces');
  if (/^<?\s*(?:имя|user(?:name)?|db_?user(?:name)?)\s*>?$/iu.test(user)) {
    problems.push('user name is still a placeholder');
  }
  if (/^<?\s*(?:пароль|password|db_?password)\s*>?$/iu.test(pass)) {
    problems.push('password is still a placeholder');
  }
  if (/[@:/?#[\]]/.test(pass) || /%(?![0-9A-Fa-f]{2})/.test(pass)) {
    problems.push('password has characters that must be URL-encoded (@ : / ? # [ ] %)');
  }
  if (creds.includes('@')) problems.push('more than one @ before the host');

  return [
    `user="${user}"`,
    `password length=${pass.length}`,
    `host="${host}"`,
    `db="${db || '(none)'}"`,
    problems.length ? `problems: ${problems.join('; ')}` : 'format looks fine',
  ].join(', ');
}

/**
 * Connects to MongoDB. Exits the process on failure since the API
 * is useless without a database — better to fail loudly at boot
 * than to silently serve 500s on every request.
 */
export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.mongoUri);
    // eslint-disable-next-line no-console
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(`❌ MongoDB connection error: ${error.message}`);
    // eslint-disable-next-line no-console
    console.error(`   MONGO_URI: ${describeMongoUri(env.mongoUri)}`);
    if (/auth/i.test(error.message)) {
      // eslint-disable-next-line no-console
      console.error(
        '   The user name or password does not match a database user of the project that owns this cluster (Atlas → Database Access).'
      );
    }
    process.exit(1);
  }
};
