import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { authErrorMessage, logIn, signUp } from "@/services/auth";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignUp = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    if (isSignUp && !name.trim()) return setError("Please enter your name.");
    if (!email.trim() || !password)
      return setError("Enter your email and password.");
    setBusy(true);
    setError(null);
    try {
      if (isSignUp) await signUp(name, email, password);
      else await logIn(email, password);
      // The root layout redirects once the auth state updates.
    } catch (e) {
      setError(authErrorMessage(e));
      setBusy(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-[#3b6f58] bg-[#2f5646] px-4 py-3 text-lg text-[#d3e6d8]";

  return (
    <View className="flex-1 flex-row justify-center bg-[#23423a]">
      <SafeAreaView className="flex-1 max-w-[800px] px-6">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 items-center justify-center"
        >
          <View className="w-full max-w-[320px] gap-3">
            <Text className="mb-4 text-center text-4xl text-[#d3e6d8]" style={{ fontFamily: "IBMPlexSans_600SemiBold" }}>
              {isSignUp ? "Sign up" : "Log in"}
            </Text>
            {isSignUp && (
              <TextInput
                style={{ fontFamily: "IBMPlexSans_400Regular" }}
                className={inputClass}
                placeholder="Name"
                placeholderTextColor="#8fb09b"
                autoComplete="name"
                textContentType="name"
                value={name}
                onChangeText={setName}
              />
            )}
            <TextInput
                style={{ fontFamily: "IBMPlexSans_400Regular" }}
              className={inputClass}
              placeholder="Email"
              placeholderTextColor="#8fb09b"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
                style={{ fontFamily: "IBMPlexSans_400Regular" }}
              className={inputClass}
              placeholder="Password"
              placeholderTextColor="#8fb09b"
              secureTextEntry
              autoCapitalize="none"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              textContentType={isSignUp ? "newPassword" : "password"}
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={submit}
            />
            {error && (
              <Text className="text-center text-[#f2b8b5]" style={{ fontFamily: "IBMPlexSans_400Regular" }}>{error}</Text>
            )}
            <Pressable
              disabled={busy}
              onPress={submit}
              className="mt-2 w-full items-center rounded-lg border border-[#b9d6c3] bg-[#b9d6c3] px-6 py-3 active:opacity-80"
            >
              {busy ? (
                <ActivityIndicator color="#23423a" />
              ) : (
                <Text className="text-lg text-[#23423a]" style={{ fontFamily: "IBMPlexSans_600SemiBold" }}>
                  {isSignUp ? "Create account" : "Log in"}
                </Text>
              )}
            </Pressable>
            <Pressable
              onPress={() =>
                router.replace(isSignUp ? "/screens/login" : "/screens/signup")
              }
              className="items-center py-2"
            >
              <Text className="text-[#d3e6d8]" style={{ fontFamily: "IBMPlexSans_400Regular" }}>
                {isSignUp
                  ? "Already have an account? Log in"
                  : "No account yet? Sign up"}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
