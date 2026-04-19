import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const RESULTS_FILE = path.join(DATA_DIR, "results.json");

// Single-process write lock to serialize read-modify-write operations.
let writeChain = Promise.resolve();

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(RESULTS_FILE)) {
    fs.writeFileSync(RESULTS_FILE, "[]", "utf-8");
  }
}

function writeAllSync(list) {
  ensureFile();
  fs.writeFileSync(RESULTS_FILE, JSON.stringify(list, null, 2), "utf-8");
}

export function readResults() {
  ensureFile();
  try {
    const raw = fs.readFileSync(RESULTS_FILE, "utf-8");
    return JSON.parse(raw || "[]");
  } catch {
    return [];
  }
}

function withLock(fn) {
  const next = writeChain.then(fn, fn);
  writeChain = next.catch(() => {});
  return next;
}

export function appendResult(result) {
  return withLock(() => {
    const list = readResults();
    list.push(result);
    writeAllSync(list);
    return result;
  });
}

export function findResultById(id) {
  return readResults().find((r) => r.id === id) || null;
}

export function hasSubmissionForEmail(email) {
  if (!email) return false;
  const e = String(email).trim().toLowerCase();
  return readResults().some((r) => r.candidate?.email?.toLowerCase() === e);
}

export function deleteResultById(id) {
  return withLock(() => {
    const list = readResults();
    const next = list.filter((r) => r.id !== id);
    if (next.length === list.length) return false;
    writeAllSync(next);
    return true;
  });
}

export function updateResultFields(id, fields) {
  return withLock(() => {
    const list = readResults();
    const idx = list.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    list[idx] = { ...list[idx], ...fields };
    writeAllSync(list);
    return list[idx];
  });
}
