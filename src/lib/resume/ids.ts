/** Collision-resistant ids for document nodes. Client and server safe. */
export function newId(prefix = "id"): string {
  const uuid =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefix}_${uuid.replaceAll("-", "").slice(0, 20)}`;
}
