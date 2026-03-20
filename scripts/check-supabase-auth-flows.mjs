import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

function loadEnv(filePath) {
  const env = {};
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

const envPath = path.resolve(".env");
if (!fs.existsSync(envPath)) {
  console.error("Missing .env file");
  process.exit(1);
}

const env = loadEnv(envPath);
const url = env.VITE_SUPABASE_URL;
const anonKey = env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env");
  process.exit(1);
}

const testId = `codex-${Date.now()}`;
const email = `${testId}@yopmail.com`;
const password = `Codex!${Date.now()}aA`;

const anonClient = createClient(url, anonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

function pass(name, details) {
  console.log(`PASS ${name} - ${details}`);
}

function fail(name, details) {
  console.log(`FAIL ${name} - ${details}`);
}

async function main() {
  console.log(`Using temporary test account: ${email}`);

  const signUpResult = await anonClient.auth.signUp({
    email,
    password,
    options: {
      data: {
        username: testId,
      },
    },
  });

  if (signUpResult.error) {
    fail("sign up", `${signUpResult.error.code || "error"}: ${signUpResult.error.message}`);
    process.exit(1);
  }

  pass("sign up", "user creation request accepted");

  let session = signUpResult.data.session ?? null;
  let user = signUpResult.data.user ?? null;

  if (!session) {
    const signInResult = await anonClient.auth.signInWithPassword({ email, password });
    if (signInResult.error) {
      fail(
        "sign in after sign up",
        `${signInResult.error.code || "error"}: ${signInResult.error.message} (email confirmation may be required)`,
      );
      process.exit(1);
    }
    session = signInResult.data.session;
    user = signInResult.data.user;
  }

  if (!session || !user) {
    fail("session bootstrap", "No authenticated session available");
    process.exit(1);
  }

  pass("authenticated session", `user_id=${user.id}`);

  const authedClient = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    },
  });

  const profileResult = await authedClient.from("profiles").select("*").eq("id", user.id).single();
  if (profileResult.error) {
    fail("load profile", `${profileResult.error.code || "error"}: ${profileResult.error.message}`);
  } else {
    pass("load profile", `role=${profileResult.data.role}, email=${profileResult.data.email}`);
  }

  const userProfileResult = await authedClient.from("user_profiles").upsert(
    {
      user_id: user.id,
      name: `Test ${testId}`,
      email,
      phone: "050-0000000",
      city: "Tel Aviv",
    },
    { onConflict: "user_id" },
  );
  if (userProfileResult.error) {
    fail("upsert user profile", `${userProfileResult.error.code || "error"}: ${userProfileResult.error.message}`);
  } else {
    pass("upsert user profile", "ok");
  }

  const dogInsert = await authedClient
    .from("dog_profiles")
    .insert({
      user_id: user.id,
      dog_name: `Dog ${testId}`,
      breed: "Mixed",
      age: "3",
      size: "medium",
      behavior_issues: ["barking"],
      city: "Tel Aviv",
      region: "Center",
      owner_name: `Owner ${testId}`,
    })
    .select("*")
    .single();

  if (dogInsert.error) {
    fail("insert dog profile", `${dogInsert.error.code || "error"}: ${dogInsert.error.message}`);
  } else {
    pass("insert dog profile", `dog_id=${dogInsert.data.id}`);
  }

  const ordersInsert = await authedClient
    .from("orders")
    .insert({
      user_id: user.id,
      total_price: 19.99,
      status: "pending",
    })
    .select("*")
    .single();

  if (ordersInsert.error) {
    fail("insert order", `${ordersInsert.error.code || "error"}: ${ordersInsert.error.message}`);
  } else {
    pass("insert order", `order_id=${ordersInsert.data.id}`);

    const orderItemsInsert = await authedClient.from("order_items").insert({
      order_id: ordersInsert.data.id,
      slug: `test-item-${testId}`,
      title: `Test Item ${testId}`,
      price: "19.99",
      image: "https://example.com/test.jpg",
      quantity: 1,
    });

    if (orderItemsInsert.error) {
      fail("insert order item", `${orderItemsInsert.error.code || "error"}: ${orderItemsInsert.error.message}`);
    } else {
      pass("insert order item", "ok");
    }
  }

  const ownOrdersRead = await authedClient.from("orders").select("id, total_price, status").eq("user_id", user.id);
  if (ownOrdersRead.error) {
    fail("read own orders", `${ownOrdersRead.error.code || "error"}: ${ownOrdersRead.error.message}`);
  } else {
    pass("read own orders", `count=${ownOrdersRead.data.length}`);
  }

  const analyticsInsert = await authedClient.from("analytics_events").insert({
    id: `analytics-${testId}`,
    provider_id: "test-provider",
    event_type: "view",
  });
  if (analyticsInsert.error) {
    fail("insert analytics event", `${analyticsInsert.error.code || "error"}: ${analyticsInsert.error.message}`);
  } else {
    pass("insert analytics event", "ok");
  }

  const siteContentWrite = await authedClient.from("site_content").upsert({
    key: `__auth_probe_${testId}`,
    value: { ok: true },
  });
  if (siteContentWrite.error) {
    pass("non-admin blocked from site_content write", `${siteContentWrite.error.code || "error"}: ${siteContentWrite.error.message}`);
  } else {
    fail("non-admin blocked from site_content write", "unexpectedly allowed");
  }

  const providersRead = await authedClient.from("marketplace_providers").select("id", { count: "exact", head: true });
  if (providersRead.error) {
    fail("read marketplace providers while authenticated", `${providersRead.error.code || "error"}: ${providersRead.error.message}`);
  } else {
    pass("read marketplace providers while authenticated", "ok");
  }

  const providersWrite = await authedClient.from("marketplace_providers").insert({
    id: `provider-${testId}`,
    slug: `provider-${testId}`,
    name: `Provider ${testId}`,
    category_id: "trainer",
    city: "Tel Aviv",
    region: "Center",
    short_description: "test",
    full_description: "test",
    phone: "050-0000000",
  });
  if (providersWrite.error) {
    pass("non-admin blocked from provider write", `${providersWrite.error.code || "error"}: ${providersWrite.error.message}`);
  } else {
    fail("non-admin blocked from provider write", "unexpectedly allowed");
  }

  await authedClient.auth.signOut();

  console.log("");
  console.log("Temporary account created for testing:");
  console.log(`email=${email}`);
  console.log(`password=${password}`);
  console.log("Note: test data was inserted into user-scoped tables and was not auto-cleaned.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
