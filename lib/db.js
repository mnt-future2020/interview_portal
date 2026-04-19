import { MongoClient } from "mongodb";

const URI = process.env.MONGODB_URI;
const DB_NAME = process.env.MONGODB_DB || "interview";

// Cache the client across hot-reloads in dev so we don't exhaust the
// Atlas connection pool.
const globalForMongo = globalThis;
if (!globalForMongo.__mnt_mongo) {
  globalForMongo.__mnt_mongo = { clientPromise: null };
}

function getClientPromise() {
  if (!globalForMongo.__mnt_mongo.clientPromise) {
    if (!URI) {
      throw new Error("MONGODB_URI is not configured (.env.local).");
    }
    const client = new MongoClient(URI, { serverSelectionTimeoutMS: 10_000 });
    globalForMongo.__mnt_mongo.clientPromise = client.connect();
  }
  return globalForMongo.__mnt_mongo.clientPromise;
}

export async function getDb() {
  const client = await getClientPromise();
  return client.db(DB_NAME);
}

export async function getResultsCollection() {
  const db = await getDb();
  return db.collection("results");
}
