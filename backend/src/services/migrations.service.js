import { User } from '../models/User.model.js';

/**
 * Small one-off database fixes run on every start (each is a no-op once applied).
 * Failures are logged and never stop the server.
 */

/**
 * Accounts created through Telegram have no email. The original users.email
 * index was unique but not sparse, so a second account without an email
 * would collide with the first. Rebuild it as sparse (schema now says so).
 */
const makeEmailIndexSparse = async () => {
  const indexes = await User.collection.indexes();
  const emailIndex = indexes.find((i) => i.name === 'email_1');
  if (emailIndex && !emailIndex.sparse && !emailIndex.partialFilterExpression) {
    await User.collection.dropIndex('email_1');
    // eslint-disable-next-line no-console
    console.log('🔧 users.email index rebuilt as sparse (accounts without email via Telegram)');
  }
  // Creates any index from the schema that is missing (email_1 sparse, telegramId_1, ...).
  await User.createIndexes();
};

export const runMigrations = async () => {
  try {
    await makeEmailIndexSparse();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`⚠️  Database migration failed: ${err.message}`);
  }
};
