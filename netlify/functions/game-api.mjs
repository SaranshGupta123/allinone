// Netlify Functions v2 adapter for /api/game/:action
// Shares the exact same logic as Cloudflare Pages Functions (functions/api/game/[action].js)
// backed by Netlify Blobs for persistent global cloud accounts & progression.

import { getStore } from "@netlify/blobs";
import { onRequest } from "../../functions/api/game/[action].js";

function createBlobsKvAdapter(context) {
  try {
    const blobs = context?.blobs?.getStore
      ? context.blobs.getStore("battamizdill-game-cloud-v1")
      : getStore("battamizdill-game-cloud-v1");
    return {
      async get(key) {
        try {
          const val = await blobs.get(key, { type: "text" });
          return val ?? null;
        } catch {
          return null;
        }
      },
      async put(key, value) {
        await blobs.set(key, String(value));
      },
      async delete(key) {
        try {
          await blobs.delete(key);
        } catch { }
      },
    };
  } catch {
    return null;
  }
}

export default async (request, context) => {
  const url = new URL(request.url);
  const parts = url.pathname.replace(/\/+$/, "").split("/");
  const action = parts[parts.length - 1] || "";

  const kv = createBlobsKvAdapter(context);
  const env = {
    GAME_KV: kv,
    GAME_AUTH_SECRET: process.env.GAME_AUTH_SECRET || undefined,
  };

  return onRequest({
    request,
    env,
    params: { action },
  });
};

export const config = {
  path: "/api/game/:action",
};
