import { Redirect, router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { SvgXml } from "react-native-svg";

import { Action } from "@/components/kit";
import { Screen } from "@/components/Screen";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { lovable } from "@/integrations/lovable";
import { tempo, useReduceMotion } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme";
import { signUpWithName } from "@/lib/sign-up";
import { signIn, useSession } from "@/lib/supabase-auth";

const GOOGLE_G = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;

function friendly(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/invalid login/i.test(message)) return "That email and password don't match.";
  if (/not confirmed/i.test(message))
    return "Confirm your email first, using the link we sent you.";
  if (/already registered/i.test(message))
    return "That email already has an account. Sign in instead.";
  if (/password/i.test(message)) return "Use a stronger password of at least 8 characters.";
  if (/rate|too many/i.test(message)) return "Too many tries. Wait a minute and try again.";
  return "That didn't work. Check your connection and try again.";
}

export default function SignInScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const { session } = useSession();
  const reduce = useReduceMotion();
  const c = useThemeColors();
  const [creating, setCreating] = useState(params.mode === "up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  // The red panel and the form trade places: the form sits on top to sign in, underneath to create an account.
  const [formHeight, setFormHeight] = useState(0);
  const [panelHeight, setPanelHeight] = useState(0);
  const swap = useSharedValue(creating ? 1 : 0);
  useEffect(() => {
    swap.value = reduce
      ? creating
        ? 1
        : 0
      : withSpring(creating ? 1 : 0, { dampingRatio: 0.9, duration: tempo.screen });
  }, [creating, reduce, swap]);
  const formStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: swap.value * (panelHeight + 12) }],
  }));
  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -swap.value * (formHeight + 12) }],
  }));

  if (session) return <Redirect href="/" />;

  const submit = async () => {
    const address = email.trim().toLowerCase();
    if (creating && !name.trim()) return setError("Enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(address)) return setError("Enter your email address.");
    if (password.length < (creating ? 8 : 1)) {
      return setError(
        creating ? "Choose a password of at least 8 characters." : "Enter your password.",
      );
    }
    setError(null);
    setBusy("email");
    try {
      if (creating) {
        await signUpWithName(address, password, name.trim());
        setSentTo(address);
      } else {
        await signIn(address, password);
      }
    } catch (e) {
      setError(friendly(e));
    } finally {
      setBusy(null);
    }
  };

  const google = async () => {
    setError(null);
    setBusy("google");
    try {
      const result = await lovable.auth.signInWithOAuth("google");
      const cancelled = result.error && "code" in result.error && result.error.code === "cancelled";
      if (result.error && !cancelled) setError("Google sign-in didn't finish. Try again.");
    } catch {
      setError("Google sign-in didn't finish. Try again.");
    } finally {
      setBusy(null);
    }
  };

  if (sentTo) {
    return (
      <Screen>
        <Stack.Screen options={{ title: "Check your email" }} />
        <View className="gap-item px-margin pt-inset">
          <Text className="font-display text-[28px] leading-[34px]">Check your email</Text>
          <Text>We sent a confirmation link to {sentTo}. Open it, then come back and sign in.</Text>
          <Action
            label="Back to sign in"
            onPress={() => {
              setSentTo(null);
              setCreating(false);
            }}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: "" }} />
      <View className="gap-item px-margin pt-stack">
        <Animated.View
          style={formStyle}
          onLayout={(e) => setFormHeight(e.nativeEvent.layout.height)}
        >
          <View className="gap-item rounded-hero bg-card p-inset">
            <Text accessibilityRole="header" className="font-display text-[34px] leading-[40px]">
              {creating ? "Create account" : "Sign in"}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={busy !== null}
              onPress={google}
              className="min-h-[50px] flex-row items-center justify-center rounded-control active:opacity-80"
              style={{
                backgroundColor: "#131314",
                borderWidth: 1,
                borderColor: "#8E918F",
                gap: 10,
                paddingHorizontal: 12,
              }}
            >
              <View accessible={false}>
                <SvgXml xml={GOOGLE_G} width={18} height={18} />
              </View>
              <Text className="font-medium text-[15px]" style={{ color: "#E3E3E3" }}>
                {busy === "google" ? "Opening Google" : "Continue with Google"}
              </Text>
            </Pressable>
            <Text variant="caption" className="text-center text-[13px]">
              or with email
            </Text>
            {creating ? (
              <Input
                accessibilityLabel="Your name"
                placeholder="Your name"
                value={name}
                onChangeText={setName}
                maxLength={80}
                textContentType="name"
                autoComplete="name"
              />
            ) : null}
            <Input
              accessibilityLabel="Email"
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
            />
            <Input
              accessibilityLabel="Password"
              placeholder={creating ? "Password, 8 characters or more" : "Password"}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              textContentType={creating ? "newPassword" : "password"}
              autoComplete={creating ? "new-password" : "current-password"}
              onSubmitEditing={submit}
            />
            {error ? (
              <Text accessibilityLiveRegion="polite" className="text-[15px] text-destructive">
                {error}
              </Text>
            ) : null}
            <Action
              label={creating ? "Create account" : "Sign in"}
              busy={busy === "email"}
              onPress={submit}
            />
          </View>
        </Animated.View>

        <Animated.View
          style={panelStyle}
          onLayout={(e) => setPanelHeight(e.nativeEvent.layout.height)}
        >
          <View className="items-center gap-stack rounded-hero bg-primary px-inset py-group">
            <Text className="font-display text-[28px] leading-[34px] text-primary-foreground">
              {creating ? "Welcome back" : "New to AutomatA?"}
            </Text>
            <Text className="text-center text-[15px] text-primary-foreground">
              {creating
                ? "Already have an account? Your garage is waiting."
                : "Park your vehicle and track its health."}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setCreating(!creating);
                setError(null);
              }}
              className="mt-stack min-h-[44px] min-w-[160px] items-center justify-center rounded-control px-inset active:opacity-70"
              style={{ borderWidth: 1.5, borderColor: c.primaryForeground }}
            >
              <Text className="font-semi text-[17px] text-primary-foreground">
                {creating ? "Sign in" : "Create account"}
              </Text>
            </Pressable>
          </View>
        </Animated.View>

        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("/privacy")}
          className="min-h-[44px] items-center justify-center active:opacity-70"
        >
          <Text className="text-[13px] text-muted-foreground">How your data is used</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
