// _layout.tsx
// The root layout of the app. It does two jobs:
// 1. It finds out if the user is signed in (Supabase saves the login on the phone).
// 2. It shows the sign in screen to signed out users, and the app screens to signed in users.

import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { Stack } from "expo-router";
import type { Session } from "@supabase/supabase-js";

import { colors } from "@/constants/colors";
import { supabase } from "@/lib/supabase";

export default function RootLayout() {
  // the current login, or null when signed out
  const [session, setSession] = useState<Session | null>(null);

  // true until I know if there is a saved login
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // ask Supabase for the login saved on the phone
    async function loadSession() {
      const { data } = await supabase.auth.getSession();
      setSession(data.session);
      setChecking(false);
    }
    loadSession();

    // run again whenever the user signs in or out
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    // stop listening when this layout goes away
    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // while checking for a saved login, show a spinner
  if (checking) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.white }}>
        <ActivityIndicator color={colors.orange} />
      </View>
    );
  }

  // each screen draws its own title, so the default header is hidden
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* signed in users can open the app screens */}
      <Stack.Protected guard={session !== null}>
        <Stack.Screen name="index" />
        <Stack.Screen name="task-form" />
        <Stack.Screen name="extract" />
      </Stack.Protected>

      {/* signed out users only get the sign in screen */}
      <Stack.Protected guard={session === null}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}
