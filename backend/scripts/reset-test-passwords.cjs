const path = require('path');
const dotenv = require('dotenv');
const argon2 = require('argon2');
const mariadb = require('mariadb');

dotenv.config({
  path: path.resolve(__dirname, '../.env'),
});

async function main() {
  const password = process.env.SPOTFOUND_TEST_PASSWORD;

  if (!password || password.length < 12) {
    throw new Error('Password must contain at least 12 characters.');
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not configured.');
  }

  const url = new URL(databaseUrl);

  const connection = await mariadb.createConnection({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
  });

  const emails = [
    'test.landlord@example.com',
    'test.tenant@example.com',
  ];

  try {
    const hash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    await connection.beginTransaction();

    const accounts = await connection.query(
      'SELECT id, email FROM `user` WHERE email IN (?, ?) FOR UPDATE',
      emails,
    );

    if (accounts.length !== emails.length) {
      throw new Error('Both expected test accounts must exist.');
    }

    for (const account of accounts) {
      await connection.query(
        'UPDATE `user` SET passwordHash = ?, updatedAt = NOW(3) WHERE id = ?',
        [hash, account.id],
      );
    }

    await connection.commit();

    console.log('Both test account passwords were updated successfully.');
    console.log('Account 1: test.landlord@example.com');
    console.log('Account 2: test.tenant@example.com');
    console.log('Both accounts now use the same password you entered.');
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Password reset failed:', error.message);
  process.exitCode = 1;
});
