// Encodes a plain catalogue object as a Firestore REST document, for the e2e fixture server and tests.
type Wire = Record<string, unknown>;

export function toWire(v: unknown): Wire {
  if (v === null) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return { integerValue: String(v) };
  if (typeof v === 'string') return { stringValue: v };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, toWire(x)])) } };
}

export const toDocument = (catalogue: object) => ({ fields: (toWire(catalogue).mapValue as { fields: unknown }).fields });
