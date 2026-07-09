"use client";

import { openDB } from "idb";

const DB_NAME = "crease-db";
const DB_VERSION = 1;
const STORE_MATCHES = "matches";

async function getDb() {
  if (typeof window === "undefined") return null;
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_MATCHES)) {
        const store = db.createObjectStore(STORE_MATCHES, {
          keyPath: "id",
          autoIncrement: true,
        });
        store.createIndex("date", "date");
      }
    },
  });
}

export async function saveMatchRecord(record) {
  const db = await getDb();
  if (!db) return;
  await db.add(STORE_MATCHES, { ...record, date: Date.now() });
}

export async function getAllMatchRecords() {
  const db = await getDb();
  if (!db) return [];
  return db.getAllFromIndex(STORE_MATCHES, "date");
}

export async function clearMatchHistory() {
  const db = await getDb();
  if (!db) return;
  await db.clear(STORE_MATCHES);
}
