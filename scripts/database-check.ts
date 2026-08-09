import 'dotenv/config';
import { createDatabase } from '../src/server/db/factory';

const connection = createDatabase();
try {
  const integrity = connection.sqlite.pragma('integrity_check') as Array<{
    integrity_check: string;
  }>;
  const foreignKeys = connection.sqlite.pragma('foreign_key_check') as Array<
    Record<string, unknown>
  >;

  const integrityOk =
    integrity.length === 1 && integrity[0].integrity_check === 'ok';
  if (!integrityOk || foreignKeys.length > 0) {
    console.error('Database integrity check failed.', {
      integrity,
      foreignKeys,
    });
    process.exitCode = 1;
  } else {
    console.log(`Database OK: ${connection.path}`);
    console.log('PRAGMA integrity_check: ok');
    console.log('PRAGMA foreign_key_check: no violations');
  }
} finally {
  connection.sqlite.close();
}
