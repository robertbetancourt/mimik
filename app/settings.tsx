import * as Haptics from "expo-haptics";
import { useFocusEffect, useRouter } from "expo-router";
import * as ScreenOrientation from "expo-screen-orientation";
import { StatusBar } from "expo-status-bar";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Hand,
  Headphones,
  Music,
  PauseCircle,
  type LucideIcon,
  Zap,
} from "lucide-react-native";
import { type ReactNode, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KineticText } from "@/components/stage/KineticText";
import { StageSegmented } from "@/components/stage/StageSegmented";
import { withAlpha } from "@/components/stage/StageGlow";
import { MIX_CATEGORY_ID } from "@/features/categories/mix";
import { getStageAccent, STAGE_BASE } from "@/features/gameplay/stage/palette";
import { StageBackground } from "@/features/gameplay/stage/StageBackground";
import {
  getStageMusicTrack,
  STAGE_MUSIC_TRACKS,
  type StageMusicTrackId,
} from "@/features/gameplay/stageMusicTracks";
import { useSoundPreview } from "@/features/gameplay/useSoundPreview";
import { mimikExpressions } from "@/features/mimik/expressions";
import { OnboardingSheet } from "@/features/onboarding/OnboardingSheet";
import {
  type AppLanguage,
  TILT_THRESHOLDS,
  type TiltSensitivity,
  useSettingsStore,
} from "@/features/settings/settingsStore";
import { TiltTester } from "@/features/settings/TiltTester";
import { formatAppVersion, getInstalledAppVersion } from "@/features/updates/appVersion";
import { useUpdateStore } from "@/features/updates/updateStore";
import { useLockOrientation } from "@/lib/useLockOrientation";

const ACCENT = getStageAccent(MIX_CATEGORY_ID);
const ON_COLOR = "#FF7A45";
const TRACK_PREVIEW_MS = 7000;

function SectionLabel({ label, delay }: { label: string; delay: number }) {
  return (
    <Animated.Text entering={FadeIn.delay(delay).duration(300)} style={styles.sectionLabel}>
      {label}
    </Animated.Text>
  );
}

function Panel({ children, delay }: { children: ReactNode; delay: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).springify().damping(16)} style={styles.panel}>
      {children}
    </Animated.View>
  );
}

function ToggleRow({
  icon: Icon,
  color,
  label,
  description,
  value,
  onChange,
}: {
  icon: LucideIcon;
  color: string;
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View className="flex-row items-center gap-3">
      <View style={[styles.iconWrap, { backgroundColor: withAlpha(color, 0.18), borderColor: withAlpha(color, 0.4) }]}>
        <Icon size={18} color={color} strokeWidth={2.2} />
      </View>
      <View className="flex-1">
        <Text style={styles.rowTitle}>{label}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={(v) => {
          Haptics.selectionAsync();
          onChange(v);
        }}
        trackColor={{ false: "rgba(255,255,255,0.16)", true: ON_COLOR }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

type UpdateFeedback = "idle" | "up-to-date" | "error";

export default function Settings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  useLockOrientation(ScreenOrientation.OrientationLock.PORTRAIT_UP);

  const tiltSensitivity = useSettingsStore((s) => s.tiltSensitivity);
  const setTiltSensitivity = useSettingsStore((s) => s.setTiltSensitivity);
  const touchControls = useSettingsStore((s) => s.touchControls);
  const setTouchControls = useSettingsStore((s) => s.setTouchControls);
  const pauseTimerWhenNotCentered = useSettingsStore((s) => s.pauseTimerWhenNotCentered);
  const setPauseTimerWhenNotCentered = useSettingsStore((s) => s.setPauseTimerWhenNotCentered);
  const uiMusicEnabled = useSettingsStore((s) => s.uiMusicEnabled);
  const setUiMusicEnabled = useSettingsStore((s) => s.setUiMusicEnabled);
  const musicEnabled = useSettingsStore((s) => s.musicEnabled);
  const setMusicEnabled = useSettingsStore((s) => s.setMusicEnabled);
  const stageMusicTrack = useSettingsStore((s) => s.stageMusicTrack);
  const setStageMusicTrack = useSettingsStore((s) => s.setStageMusicTrack);
  const roadtripMode = useSettingsStore((s) => s.roadtripMode);
  const setRoadtripMode = useSettingsStore((s) => s.setRoadtripMode);
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  const { play: previewTrack, stop: stopPreview } = useSoundPreview();

  useFocusEffect(
    useCallback(() => {
      return () => {
        stopPreview();
      };
    }, [stopPreview]),
  );

  const isCheckingUpdates = useUpdateStore((s) => s.isChecking);
  const checkManually = useUpdateStore((s) => s.checkManually);
  const [updateFeedback, setUpdateFeedback] = useState<UpdateFeedback>("idle");
  const [tutorialVisible, setTutorialVisible] = useState(false);

  const installedVersion = getInstalledAppVersion();
  const versionLabel = formatAppVersion(installedVersion);

  const handleSelectStageTrack = (trackId: StageMusicTrackId) => {
    setStageMusicTrack(trackId);
    const track = getStageMusicTrack(trackId);
    previewTrack(track.file, {
      volume: track.volume,
      maxDurationMs: TRACK_PREVIEW_MS,
      duckUiMusic: true,
    });
  };

  const handleToggleTurnMusic = (enabled: boolean) => {
    setMusicEnabled(enabled);
    if (!enabled) {
      stopPreview();
    }
  };

  const handleCheckUpdates = async () => {
    if (isCheckingUpdates) return;
    Haptics.selectionAsync().catch(() => {});
    setUpdateFeedback("idle");
    const result = await checkManually();
    if (result.status === "up-to-date") {
      setUpdateFeedback("up-to-date");
    } else if (result.status === "error") {
      setUpdateFeedback("error");
    }
  };

  const sensitivityOptions: { label: string; value: TiltSensitivity }[] = [
    { label: t("settings.sensitivityLow"), value: "low" },
    { label: t("settings.sensitivityMedium"), value: "medium" },
    { label: t("settings.sensitivityHigh"), value: "high" },
  ];

  const trackOptions: { label: string; value: StageMusicTrackId }[] = STAGE_MUSIC_TRACKS.map((track) => ({
    label: track.labelKey ? t(track.labelKey) : track.defaultLabel,
    value: track.id,
  }));

  const languageOptions: { label: string; value: AppLanguage }[] = [
    { label: t("settings.languageAuto"), value: "system" },
    { label: t("settings.languageEs"), value: "es" },
    { label: t("settings.languageEn"), value: "en" },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: STAGE_BASE }}>
      <StatusBar style="light" />
      <StageBackground accent={ACCENT} dim={0.85} />

      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32, paddingHorizontal: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            Haptics.selectionAsync();
            stopPreview();
            router.back();
          }}
          style={styles.backButton}
        >
          <ChevronLeft size={22} color="#FFFFFF" />
        </Pressable>

        <View className="mt-5">
          <KineticText text={t("settings.title")} style={styles.title} delay={60} />
        </View>

        {/* ── Controls ───────────────────────────────────────────────────── */}
        <SectionLabel label={t("settings.controls")} delay={150} />
        <Panel delay={180}>
          <Text style={styles.rowTitle}>{t("settings.tiltSensitivity")}</Text>
          <View className="mt-3">
            <StageSegmented options={sensitivityOptions} value={tiltSensitivity} onChange={setTiltSensitivity} />
          </View>
          <View style={styles.divider} />
          <TiltTester active threshold={TILT_THRESHOLDS[tiltSensitivity]} />
        </Panel>
        <Panel delay={220}>
          <ToggleRow
            icon={PauseCircle}
            color="#38BDF8"
            label={t("settings.pauseTimerWhenNotCentered")}
            description={t("settings.pauseTimerWhenNotCenteredDesc")}
            value={pauseTimerWhenNotCentered}
            onChange={setPauseTimerWhenNotCentered}
          />
        </Panel>
        <Panel delay={250}>
          <ToggleRow
            icon={Hand}
            color="#22D3EE"
            label={t("settings.touchControls")}
            description={t("settings.touchControlsDesc")}
            value={touchControls}
            onChange={setTouchControls}
          />
        </Panel>

        {/* ── Sound ──────────────────────────────────────────────────────── */}
        <SectionLabel label={t("settings.sound")} delay={290} />
        <Panel delay={320}>
          <ToggleRow
            icon={Headphones}
            color="#34D399"
            label={t("settings.uiMusic")}
            description={t("settings.uiMusicDesc")}
            value={uiMusicEnabled}
            onChange={setUiMusicEnabled}
          />
        </Panel>
        <Panel delay={350}>
          <ToggleRow
            icon={Music}
            color={ACCENT.b}
            label={t("settings.music")}
            description={t("settings.musicDesc")}
            value={musicEnabled}
            onChange={handleToggleTurnMusic}
          />
          {musicEnabled ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.rowTitle}>{t("settings.musicTrack")}</Text>
              <View className="mt-3">
                <StageSegmented
                  options={trackOptions}
                  value={stageMusicTrack}
                  onChange={handleSelectStageTrack}
                />
              </View>
            </>
          ) : null}
        </Panel>

        {/* ── Performance ────────────────────────────────────────────────── */}
        <SectionLabel label={t("settings.performance")} delay={390} />
        <Panel delay={410}>
          <ToggleRow
            icon={Zap}
            color="#FFC531"
            label={t("settings.roadtripMode")}
            description={t("settings.roadtripModeDesc")}
            value={roadtripMode}
            onChange={setRoadtripMode}
          />
        </Panel>

        {/* ── General (Language + Tutorial) ─────────────────────────────── */}
        <SectionLabel label={t("settings.general")} delay={440} />
        <Panel delay={460}>
          <Text style={styles.rowTitle}>{t("settings.language")}</Text>
          <View className="mt-3">
            <StageSegmented options={languageOptions} value={language} onChange={setLanguage} />
          </View>
        </Panel>
        <Panel delay={490}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setTutorialVisible(true);
            }}
            className="flex-row items-center gap-3"
          >
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: withAlpha("#A855F7", 0.18), borderColor: withAlpha("#A855F7", 0.4) },
              ]}
            >
              <BookOpen size={18} color="#C084FC" strokeWidth={2.2} />
            </View>
            <View className="flex-1">
              <Text style={styles.rowTitle}>{t("settings.replayTutorial")}</Text>
              <Text style={styles.rowDescription}>{t("settings.replayTutorialDesc")}</Text>
            </View>
            <ChevronRight size={18} color="rgba(255,255,255,0.45)" />
          </Pressable>
        </Panel>

        {/* ── Updates ────────────────────────────────────────────────────── */}
        <SectionLabel label={t("updates.section")} delay={520} />
        <Panel delay={540}>
          <Pressable
            accessibilityRole="button"
            disabled={isCheckingUpdates}
            onPress={handleCheckUpdates}
            className="flex-row items-center gap-3"
          >
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: withAlpha(ON_COLOR, 0.18), borderColor: withAlpha(ON_COLOR, 0.4) },
              ]}
            >
              <Download size={18} color={ON_COLOR} strokeWidth={2.2} />
            </View>
            <View className="flex-1">
              <Text style={styles.rowTitle}>{t("updates.checkTitle")}</Text>
              <Text style={styles.rowDescription}>
                {isCheckingUpdates ? t("updates.checking") : t("updates.checkDesc")}
              </Text>
            </View>
            {isCheckingUpdates ? (
              <ActivityIndicator size="small" color={ON_COLOR} />
            ) : (
              <ChevronRight size={18} color="rgba(255,255,255,0.45)" />
            )}
          </Pressable>

          {updateFeedback === "up-to-date" ? (
            <Text style={styles.updateStatusOk}>{t("updates.upToDate")}</Text>
          ) : null}
          {updateFeedback === "error" ? (
            <Text style={styles.updateStatusError}>{t("updates.checkError")}</Text>
          ) : null}
        </Panel>

        <Animated.View entering={FadeIn.delay(570).duration(400)} className="mt-10 items-center">
          <Image source={mimikExpressions.lookingAtYou} resizeMode="contain" style={{ width: 72, height: 72 }} />
          <Text style={styles.version}>Mimik · {versionLabel}</Text>
        </Animated.View>
      </ScrollView>

      <OnboardingSheet visible={tutorialVisible} onComplete={() => setTutorialVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  title: { fontFamily: "Urbanist_700Bold", fontSize: 40, lineHeight: 44, letterSpacing: -1.2, color: "#FFFFFF" },
  sectionLabel: {
    marginTop: 26,
    marginBottom: 10,
    marginLeft: 4,
    fontFamily: "Urbanist_700Bold",
    fontSize: 12,
    letterSpacing: 3,
    textTransform: "uppercase",
    color: "rgba(255,255,255,0.5)",
  },
  panel: {
    marginBottom: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    backgroundColor: "#14111E",
    padding: 16,
  },
  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.08)", marginVertical: 16 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { fontFamily: "Urbanist_700Bold", fontSize: 16, color: "#FFFFFF" },
  rowDescription: { marginTop: 2, fontFamily: "Urbanist_400Regular", fontSize: 13, color: "rgba(255,255,255,0.55)" },
  updateStatusOk: {
    marginTop: 12,
    fontFamily: "Urbanist_600SemiBold",
    fontSize: 13,
    color: "#34D399",
  },
  updateStatusError: {
    marginTop: 12,
    fontFamily: "Urbanist_600SemiBold",
    fontSize: 13,
    color: "#FF9A6B",
  },
  version: { marginTop: 8, fontFamily: "Urbanist_600SemiBold", fontSize: 12, color: "rgba(255,255,255,0.4)" },
});
