import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import type { LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { buttonShadow } from "@/theme/shadow";

interface PrimaryButtonProps {
  label: string;
  /** "ink" (default) for the warm screens, "accent" for the dark stage. */
  tone?: "ink" | "accent";
  icon?: LucideIcon;
  disabled?: boolean;
  onPress: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING_CONFIG = { damping: 14, stiffness: 260 };

const GRADIENTS = {
  ink: ["#3D2F23", "#2B2118", "#1A140F"],
  accent: ["#FF9F68", "#FF6D3B", "#EA4C26"],
} as const;

export function PrimaryButton({ label, icon: Icon, disabled, onPress, tone = "ink" }: PrimaryButtonProps) {
  const scale = useSharedValue(1);
  const isAccent = tone === "accent";

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      onPressIn={() => {
        scale.value = withSpring(0.96, SPRING_CONFIG);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, SPRING_CONFIG);
      }}
      style={[
        animatedStyle,
        disabled ? undefined : isAccent ? styles.accentShadow : buttonShadow,
      ]}
      className={`rounded-full ${disabled ? "opacity-40" : ""}`}
    >
      <View
        style={[
          styles.inner,
          isAccent ? styles.accentBorder : styles.inkBorder,
        ]}
      >
        <LinearGradient
          colors={GRADIENTS[tone]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {Icon ? <Icon size={20} color="#FFFFFF" strokeWidth={2.3} /> : null}
          <Text style={styles.label}>{label}</Text>
        </LinearGradient>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  inner: {
    overflow: "hidden",
    borderRadius: 999,
    borderWidth: 1,
  },
  accentBorder: {
    borderColor: "rgba(255,255,255,0.22)",
  },
  inkBorder: {
    borderColor: "rgba(255,255,255,0.10)",
  },
  accentShadow: {
    shadowColor: "#FF6D3B",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  gradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 22,
  },
  label: {
    fontFamily: "Urbanist_700Bold",
    fontSize: 16,
    letterSpacing: 0.2,
    color: "#FFFFFF",
  },
});
