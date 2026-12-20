// sign-in.tsx
// The sign in and sign up screen.
// The user types an email and a password, then signs in or creates an account with Supabase.
// When it works, the login is saved and the app moves to the task list on its own (see _layout.tsx).

import { useState } from "react";
import { KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/constants/colors";
import { supabase } from "@/lib/supabase";

export default function SignIn() {
  // what the user typed
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // true when the screen is in "create an account" mode
  const [isSignUp, setIsSignUp] = useState(false);

  // true while I wait for Supabase to answer
  const [loading, setLoading] = useState(false);

  // an error message to show under the form
  const [message, setMessage] = useState("");

  // runs when the user taps the main button
  async function handleSubmit() {
    // check both boxes are filled in
    if (email.trim() === "" || password === "") {
      setMessage("Please enter your email and password.");
      return;
    }

    setLoading(true);
    setMessage("");

    if (isSignUp) {
      // create a new account
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password,
      });
      if (error) {
        setMessage(error.message);
      } else if (!data.session) {
        // no login came back, so the project still wants the email confirmed
        setMessage("Account created, but no login came back. Confirm your email, then sign in.");
      }
    } else {
      // sign in to an existing account
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });
      if (error) {
        setMessage(error.message);
      }
    }

    setLoading(false);
  }

  // switch between sign in and create account
  function switchMode() {
    setIsSignUp(!isSignUp);
    setMessage("");
  }

  // the words on the screen change, so it is clear which mode the user is in
  let titleText = "AI Task Manager";
  let subtitleText = "Sign in to manage your tasks, or paste messy text and let AI pull the tasks out.";
  let mainLabel = "Sign in";
  let switchLabel = "Create an account";
  if (isSignUp) {
    titleText = "Create your account";
    subtitleText = "Pick an email and a password. Then you can add tasks and extract them with AI.";
    mainLabel = "Create account";
    switchLabel = "I already have an account";
  }
  if (loading) {
    mainLabel = "Please wait...";
  }

  // the main button looks faded while loading
  let mainButtonStyle = styles.mainButton;
  if (loading) {
    mainButtonStyle = styles.mainButtonLoading;
  }

  return (
    // SafeAreaView keeps the content away from the notch and the home bar
    <SafeAreaView style={styles.safeArea}>
      {/* moves the content up when the keyboard opens, so it does not cover the buttons */}
      <KeyboardAvoidingView style={styles.screen} behavior="padding">
        {/* the title and the short text under it */}
        <View style={styles.header}>
          <Text style={styles.title}>{titleText}</Text>
          <Text style={styles.subtitle}>{subtitleText}</Text>
        </View>

        {/* the email box */}
        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
        </View>

        {/* the password box, secureTextEntry hides the letters */}
        <View style={styles.field}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />
          <Text style={styles.hint}>At least 6 characters.</Text>
        </View>

        {/* the error message, only shown when there is one */}
        {message !== "" && <Text style={styles.error}>{message}</Text>}

        {/* the main button, disabled while loading */}
        <Pressable style={mainButtonStyle} onPress={handleSubmit} disabled={loading}>
          <Text style={styles.mainButtonText}>{mainLabel}</Text>
        </Pressable>

        {/* the button that switches between sign in and create account */}
        <Pressable style={styles.switchButton} onPress={switchMode} disabled={loading}>
          <Text style={styles.switchButtonText}>{switchLabel}</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  screen: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
    gap: 20,
  },
  header: {
    gap: 8,
  },
  title: {
    fontSize: 30,
    fontWeight: "700",
    color: colors.ink,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    color: colors.muted,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  hint: {
    fontSize: 13,
    color: colors.muted,
  },
  error: {
    fontSize: 14,
    color: colors.red,
  },
  mainButton: {
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
  },
  mainButtonLoading: {
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.6,
  },
  mainButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.white,
  },
  switchButton: {
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  switchButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
});
