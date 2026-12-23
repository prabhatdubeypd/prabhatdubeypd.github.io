import { db } from "./api";

/** Calls the admin's own server function (supabase/functions/admin-tools). */
export async function tools(body) {
  const { data, error } = await db.functions.invoke("admin-tools", { body });
  if (!error) return data;
  const status = error.context?.status;
  const said = await error.context?.json?.().catch(() => null);
  if (said?.error) throw new Error(said.error);
  if (!status || status === 404) throw Object.assign(new Error(navigator.onLine ? "The helper is not switched on yet. It needs one step in Supabase: deploy the admin-tools function." : "You are offline."), { off: true });
  throw new Error("The helper did not answer. Try again in a minute.");
}

export const askAI = async (action, body) => (await tools({ action, ...body })).text;
