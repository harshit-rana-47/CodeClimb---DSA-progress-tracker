import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '..', 'data');
const storeFile = path.join(dataDir, 'store.json');

let store;
let writeQueue = Promise.resolve();

function blankStore() {
  return {
    users: [],
    progress: {},
    preferences: {},
    activity: []
  };
}

async function ensureStore() {
  if (store) return store;

  await fs.mkdir(dataDir, { recursive: true });
  try {
    const raw = await fs.readFile(storeFile, 'utf8');
    store = { ...blankStore(), ...JSON.parse(raw) };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    store = blankStore();
    await saveStore();
  }

  return store;
}

async function saveStore() {
  await fs.mkdir(dataDir, { recursive: true });
  const tempFile = `${storeFile}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(store, null, 2));
  await fs.rename(tempFile, storeFile);
}

export async function readStore() {
  return ensureStore();
}

export async function updateStore(mutator) {
  await ensureStore();
  writeQueue = writeQueue.then(async () => {
    const result = await mutator(store);
    await saveStore();
    return result;
  });
  return writeQueue;
}

export function createId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
