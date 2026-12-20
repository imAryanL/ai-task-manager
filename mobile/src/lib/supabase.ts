// supabase.ts
// Creates the one Supabase connection that the whole app uses.
// It also saves the login on the phone, so the user stays signed in after closing the app.

// makes web addresses work on phones
import "react-native-url-polyfill/auto";

import { createClient } from "@supabase/supabase-js";

// gives the app a place to save the login on the phone (a local storage)
import "expo-sqlite/localStorage/install";

// the two public settings from my .env.local file
// the ! tells TypeScript that I know these values are there
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// create the connection and export it so other files can use it
export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    // save the login in the phone's local storage
    storage: localStorage,
    // get a fresh login token before the old one runs out
    autoRefreshToken: true,
    // keep the user signed in between app launches
    persistSession: true,
    // phones have no web address to read a login from, so this is off
    detectSessionInUrl: false,
  },
});
