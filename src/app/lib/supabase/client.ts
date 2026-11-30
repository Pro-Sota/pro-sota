
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./models";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let persistentClient: ReturnType<typeof createBrowserClient<Database>> | null =
  null;

let sessionClient: ReturnType<typeof createBrowserClient<Database>> | null =
  null;

export const createClient = (rememberMe = false) => {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase environment variables.");
  }

  if (rememberMe && persistentClient) {
    return persistentClient;
  }

  if (!rememberMe && sessionClient) {
    return sessionClient;
  }

  const client = createBrowserClient<Database>(
    supabaseUrl,
    supabaseKey,
    {
      cookieOptions: {
        maxAge: rememberMe
          ? 60 * 60 * 24 * 30
          : undefined,
      },
    },
  );

  if (rememberMe) {
    persistentClient = client;
  } else {
    sessionClient = client;
  }

  return client;
};
