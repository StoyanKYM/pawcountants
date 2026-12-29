/**
 * Tests run on the computer, where the phone's SQLite is not available.
 * This stand-in runs the same SQL on the SQLite built into Node.js, in memory.
 */
const { createContext, createElement, useContext, useEffect, useState } = require('react');
const { DatabaseSync } = require('node:sqlite');

function openTestDatabase() {
  // On the phone SQLite checks these only after the app asks for it. Node.js does it by itself.
  const sqlite = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });

  return {
    execAsync: async (sql) => sqlite.exec(sql),
    runAsync: async (sql, ...params) => {
      const { changes, lastInsertRowid } = sqlite.prepare(sql).run(...params);
      return { changes, lastInsertRowId: lastInsertRowid };
    },
    getAllAsync: async (sql, ...params) =>
      sqlite
        .prepare(sql)
        .all(...params)
        .map((row) => ({ ...row })),
    getFirstAsync: async (sql, ...params) => sqlite.prepare(sql).get(...params) ?? null,
    withTransactionAsync: async (task) => {
      sqlite.exec('BEGIN');
      try {
        await task();
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

const DatabaseContext = createContext(null);

function SQLiteProvider({ children, onInit }) {
  const [db, setDb] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const opened = openTestDatabase();
    onInit(opened).then(() => setDb(opened), setError);
  }, [onInit]);

  // The real one also throws while drawing, so that an error screen can take over.
  if (error) {
    throw error;
  }
  return db && createElement(DatabaseContext.Provider, { value: db }, children);
}

module.exports = {
  SQLiteProvider,
  openTestDatabase,
  useSQLiteContext: () => useContext(DatabaseContext),
};
