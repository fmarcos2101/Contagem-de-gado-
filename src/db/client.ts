import * as SQLite from 'expo-sqlite';

const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS propriedades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  criado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS levantamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  propriedade_id INTEGER NOT NULL,
  piquete TEXT NOT NULL,
  data TEXT NOT NULL,
  quantidade_animais INTEGER NOT NULL DEFAULT 0,
  observacao TEXT,
  FOREIGN KEY (propriedade_id) REFERENCES propriedades(id)
);

CREATE TABLE IF NOT EXISTS imagens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  levantamento_id INTEGER NOT NULL,
  caminho_arquivo TEXT NOT NULL,
  quantidade_detectada INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (levantamento_id) REFERENCES levantamentos(id)
);

CREATE TABLE IF NOT EXISTS deteccoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  imagem_id INTEGER NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  largura REAL NOT NULL,
  altura REAL NOT NULL,
  confianca REAL NOT NULL,
  FOREIGN KEY (imagem_id) REFERENCES imagens(id)
);
`;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('contagem_gado.db').then(async (db) => {
      await db.execAsync(SCHEMA);
      return db;
    });
  }
  return dbPromise;
}
