import { getResultsCollection } from "./db";

const PROJECTION = { _id: 0 };

export async function readResults() {
  const col = await getResultsCollection();
  return col.find({}, { projection: PROJECTION }).sort({ submittedAt: -1 }).toArray();
}

export async function appendResult(result) {
  const col = await getResultsCollection();
  await col.insertOne({ ...result });
  return result;
}

export async function findResultById(id) {
  if (!id) return null;
  const col = await getResultsCollection();
  return col.findOne({ id }, { projection: PROJECTION });
}

export async function hasSubmissionForEmail(email) {
  if (!email) return false;
  const col = await getResultsCollection();
  const e = String(email).trim().toLowerCase();
  const found = await col.findOne({ "candidate.email": e }, { projection: { _id: 1 } });
  return !!found;
}

export async function deleteResultById(id) {
  if (!id) return false;
  const col = await getResultsCollection();
  const res = await col.deleteOne({ id });
  return res.deletedCount > 0;
}

export async function updateResultFields(id, fields) {
  if (!id) return null;
  const col = await getResultsCollection();
  const res = await col.findOneAndUpdate(
    { id },
    { $set: fields },
    { returnDocument: "after", projection: PROJECTION }
  );
  return res?.value ?? res ?? null;
}
