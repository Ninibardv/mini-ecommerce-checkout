import 'dotenv/config';

export function getTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;

  // Tests delete data, so refuse to run against any other database.
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error(
      'TEST_DATABASE_URL must point to a database whose name ends with "_test"',
    );
  }

  return url;
}
