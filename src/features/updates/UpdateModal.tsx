import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowDownToLine, Sparkles } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { mimikExpressions } from "@/features/mimik/expressions";
import { buttonShadow, overlayShadow } from "@/theme/shadow";

import { getInstalledAppVersion } from "./appVersion";
import { openHttpsUrl, type ExternalUrlOpener } from "./httpsUrl";
import { getLocalizedNotes, type UpdateRelease } from "./updateService";

const PRIMARY_GRADIENT = ["#FF9A6B", "#FF7A45", "#E8552A"] as const;

export interface UpdateModalProps {
  visible: boolean;
  release: UpdateRelease | null;
  onLater: () => void;
  onSkip: () => void;
  /** Optional custom opener for unit/UI tests. */
  urlOpener?: ExternalUrlOpener;
}

export function UpdateModal({
  visible,
  release,
  onLater,
  onSkip,
  urlOpener,
}: UpdateModalProps) {
  const { t, i18n } = useTranslation();
  const [downloadError, setDownloadError] = useState(false);

  if (!release) return null;

  const installed = getInstalledAppVersion();
  const notes = getLocalizedNotes(release, i18n.language || "es");

  const handleDownload = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setDownloadError(false);
    const opened = await openHttpsUrl(release.apkUrl, urlOpener);
    if (opened) {
      onLater();
    } else {
      setDownloadError(true);
    }
  };

  const handleLater = () => {
    Haptics.selectionAsync().catch(() => {});
    setDownloadError(false);
    onLater();
  };

  const handleSkip = () => {
    Haptics.selectionAsync().catch(() => {});
    setDownloadError(false);
    onSkip();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleLater}>
      <View style={styles.backdrop}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleLater} />
        </BlurView>

        <View style={[styles.card, overlayShadow]}>
          <View style={styles.header}>
            <Image
              source={mimikExpressions.celebration}
              resizeMode="contain"
              style={styles.mascot}
            />
            <View style={styles.badge}>
              <Sparkles size={13} color="#FF9A6B" strokeWidth={2.4} />
              <Text style={styles.badgeText}>
                v{installed.versionName} → v{release.versionName}
              </Text>
            </View>
            <Text style={styles.title}>{t("updates.modalTitle")}</Text>
          </View>

          {notes ? (
            <View style={styles.notesBox}>
              <Text style={styles.notesLabel}>{t("updates.whatsNew")}</Text>
              <ScrollView
                style={styles.notesScroll}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.notesText}>{notes}</Text>
              </ScrollView>
            </View>
          ) : null}

          {downloadError ? (
            <Text style={styles.errorText}>{t("updates.invalidLink")}</Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={handleDownload}
            style={[styles.primaryButton, buttonShadow]}
          >
            <LinearGradient
              colors={PRIMARY_GRADIENT}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.primaryGradient}
            >
              <ArrowDownToLine size={18} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={styles.primaryText}>{t("updates.download")}</Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={handleLater}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryText}>{t("updates.later")}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={handleSkip}
            style={styles.skipButton}
          >
            <Text style={styles.skipText}>{t("updates.skipVersion")}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  card: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "#14111E",
    padding: 22,
  },
  header: {
    alignItems: "center",
  },
  mascot: {
    width: 76,
    height: 76,
    marginBottom: 8,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,122,69,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,122,69,0.35)",
  },
  badgeText: {
    fontFamily: "Urbanist_700Bold",
    fontSize: 12,
    color: "#FF9A6B",
    letterSpacing: 0.4,
  },
  title: {
    marginTop: 12,
    textAlign: "center",
    fontFamily: "Urbanist_700Bold",
    fontSize: 22,
    lineHeight: 26,
    color: "#FFFFFF",
  },
  notesBox: {
    marginTop: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(255,255,255,0.04)",
    padding: 14,
  },
  notesLabel: {
    fontFamily: "Urbanist_700Bold",
    fontSize: 11,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: "rgba(255,255,255,0.45)",
    marginBottom: 6,
  },
  notesScroll: {
    maxHeight: 140,
  },
  notesText: {
    fontFamily: "Urbanist_400Regular",
    fontSize: 14,
    lineHeight: 20,
    color: "rgba(255,255,255,0.82)",
  },
  errorText: {
    marginTop: 12,
    textAlign: "center",
    fontFamily: "Urbanist_600SemiBold",
    fontSize: 13,
    color: "#FF6B6B",
  },
  primaryButton: {
    marginTop: 20,
    borderRadius: 999,
    overflow: "hidden",
  },
  primaryGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  primaryText: {
    fontFamily: "Urbanist_700Bold",
    fontSize: 16,
    color: "#FFFFFF",
  },
  secondaryButton: {
    marginTop: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    paddingVertical: 12,
  },
  secondaryText: {
    fontFamily: "Urbanist_600SemiBold",
    fontSize: 15,
    color: "rgba(255,255,255,0.85)",
  },
  skipButton: {
    marginTop: 8,
    alignItems: "center",
    paddingVertical: 8,
  },
  skipText: {
    fontFamily: "Urbanist_600SemiBold",
    fontSize: 13,
    color: "rgba(255,255,255,0.45)",
  },
});
