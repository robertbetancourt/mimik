import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeInLeft,
  FadeInRight,
  FadeOutLeft,
  FadeOutRight,
  runOnJS,
} from "react-native-reanimated";

import { StageGlow, withAlpha } from "@/components/stage/StageGlow";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PrimaryButton } from "@/components/ui/PrimaryButton";

interface OnboardingSheetProps {
  visible: boolean;
  onComplete: () => void;
}

const PAGE_COUNT = 3;
// Pages 1-2 are a single illustration + short text; page 3 stacks two gesture
// cards, so it needs extra height without leaving pages 1-2 with dead space.
const PAGE_HEIGHT_RATIOS = [0.64, 0.64, 0.80];
const PAGE_TRANSITION_MS = 240;
const SWIPE_DISTANCE_THRESHOLD = 60;
const SWIPE_VELOCITY_THRESHOLD = 500;

const ACCENT_CORAL = "#FF7A45";
const ACCENT_CYAN = "#22D3EE";
const ACCENT_PASS = "#FF6B6B";
const ACCENT_CORRECT = "#4ADE80";

function PageDots({
  count,
  activeIndex,
  onSelect,
}: {
  count: number;
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: count }, (_, index) => {
        const active = index === activeIndex;
        return (
          <Pressable
            key={index}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => onSelect(index)}
            style={[styles.dot, active ? styles.dotActive : styles.dotInactive]}
          />
        );
      })}
    </View>
  );
}

// First-launch walkthrough — matches Mimik's dark stage aesthetic while keeping
// the original illustrations. Uses directional fade+slide transitions and
// subtle stage spotlights behind each illustration.
export function OnboardingSheet({ visible, onComplete }: OnboardingSheetProps) {
  const { t } = useTranslation();
  const [pageIndex, setPageIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");

  useEffect(() => {
    if (visible) {
      setPageIndex(0);
      setDirection("forward");
    }
  }, [visible]);

  const isFirstPage = pageIndex === 0;
  const isLastPage = pageIndex === PAGE_COUNT - 1;

  function goNext() {
    if (isLastPage) {
      onComplete();
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    setDirection("forward");
    setPageIndex((current) => current + 1);
  }

  function goPrevious() {
    if (isFirstPage) return;
    Haptics.selectionAsync().catch(() => {});
    setDirection("back");
    setPageIndex((current) => current - 1);
  }

  function goToPage(index: number) {
    if (index === pageIndex) return;
    Haptics.selectionAsync().catch(() => {});
    setDirection(index > pageIndex ? "forward" : "back");
    setPageIndex(index);
  }

  const entering =
    direction === "forward"
      ? FadeInRight.duration(PAGE_TRANSITION_MS).easing(Easing.out(Easing.cubic))
      : FadeInLeft.duration(PAGE_TRANSITION_MS).easing(Easing.out(Easing.cubic));
  const exiting =
    direction === "forward"
      ? FadeOutLeft.duration(180).easing(Easing.in(Easing.cubic))
      : FadeOutRight.duration(180).easing(Easing.in(Easing.cubic));

  // Horizontal-only: activeOffsetX claims the gesture as soon as the drag
  // reads as sideways, failOffsetY releases it immediately on a vertical
  // drag so it never fights the sheet's own drag-to-dismiss or the
  // scroll view underneath.
  const swipe = Gesture.Pan()
    .activeOffsetX([-15, 15])
    .failOffsetY([-15, 15])
    .onEnd((event) => {
      const isSwipeLeft =
        event.translationX < -SWIPE_DISTANCE_THRESHOLD ||
        event.velocityX < -SWIPE_VELOCITY_THRESHOLD;
      const isSwipeRight =
        event.translationX > SWIPE_DISTANCE_THRESHOLD || event.velocityX > SWIPE_VELOCITY_THRESHOLD;

      if (isSwipeLeft) runOnJS(goNext)();
      else if (isSwipeRight) runOnJS(goPrevious)();
    });

  return (
    <BottomSheet
      visible={visible}
      onClose={onComplete}
      tone="stage"
      heightRatio={PAGE_HEIGHT_RATIOS[pageIndex]}
      footer={
        <View style={styles.footerWrap}>
          <PageDots count={PAGE_COUNT} activeIndex={pageIndex} onSelect={goToPage} />
          <View style={styles.actionsRow}>
            {!isFirstPage ? (
              <Pressable
                accessibilityRole="button"
                onPress={goPrevious}
                style={styles.previousButton}
              >
                <Text style={styles.previousText}>{t("onboarding.previous")}</Text>
              </Pressable>
            ) : null}
            <View style={{ flex: 1 }}>
              <PrimaryButton
                tone="accent"
                label={isLastPage ? t("onboarding.letsPlay") : t("onboarding.next")}
                onPress={goNext}
              />
            </View>
          </View>
        </View>
      }
    >
      <GestureDetector gesture={swipe}>
        <View style={styles.contentWrap}>
          {pageIndex === 0 ? (
            <Animated.View
              key="page-1"
              entering={entering}
              exiting={exiting}
              style={styles.page}
            >
              <View style={styles.heroWrap}>
                <View style={styles.heroGlow}>
                  <StageGlow color={ACCENT_CORAL} width={280} intensity={0.45} />
                </View>
                <Image
                  source={require("../../../branding/mimik/say-hi.png")}
                  resizeMode="contain"
                  style={styles.heroImage}
                />
              </View>
              <Text style={styles.title}>{t("onboarding.page1.title")}</Text>
              <Text style={styles.description}>{t("onboarding.page1.description")}</Text>
            </Animated.View>
          ) : null}

          {pageIndex === 1 ? (
            <Animated.View
              key="page-2"
              entering={entering}
              exiting={exiting}
              style={styles.page}
            >
              <View style={styles.heroWrap}>
                <View style={styles.heroGlow}>
                  <StageGlow color={ACCENT_CYAN} width={280} intensity={0.42} />
                </View>
                <Image
                  source={require("../../../assets/images/ui/foward-phone.png")}
                  resizeMode="contain"
                  style={styles.heroImage}
                />
              </View>
              <Text style={styles.title}>{t("onboarding.page2.title")}</Text>
              <Text style={styles.description}>{t("onboarding.page2.description")}</Text>
            </Animated.View>
          ) : null}

          {pageIndex === 2 ? (
            <Animated.View
              key="page-3"
              entering={entering}
              exiting={exiting}
              style={styles.gesturesPage}
            >
              <View
                style={[
                  styles.gestureCard,
                  {
                    backgroundColor: withAlpha(ACCENT_PASS, 0.09),
                    borderColor: withAlpha(ACCENT_PASS, 0.28),
                  },
                ]}
              >
                <Image
                  source={require("../../../assets/images/ui/pass.png")}
                  resizeMode="contain"
                  style={styles.gestureImage}
                />
                <Text style={styles.gestureText}>{t("onboarding.page3.passText")}</Text>
              </View>

              <View
                style={[
                  styles.gestureCard,
                  {
                    backgroundColor: withAlpha(ACCENT_CORRECT, 0.09),
                    borderColor: withAlpha(ACCENT_CORRECT, 0.28),
                  },
                ]}
              >
                <Image
                  source={require("../../../assets/images/ui/correct.png")}
                  resizeMode="contain"
                  style={styles.gestureImage}
                />
                <Text style={styles.gestureText}>{t("onboarding.page3.correctText")}</Text>
              </View>
            </Animated.View>
          ) : null}
        </View>
      </GestureDetector>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  footerWrap: {
    gap: 16,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 999,
  },
  dotActive: {
    width: 24,
    backgroundColor: ACCENT_CORAL,
  },
  dotInactive: {
    width: 8,
    backgroundColor: "rgba(255,255,255,0.22)",
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  previousButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    backgroundColor: "rgba(255,255,255,0.06)",
    paddingVertical: 14,
  },
  previousText: {
    fontFamily: "Urbanist_700Bold",
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
  },
  contentWrap: {
    alignItems: "center",
    paddingTop: 8,
  },
  page: {
    width: "100%",
    alignItems: "center",
  },
  heroWrap: {
    width: 220,
    height: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  heroGlow: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  heroImage: {
    width: 210,
    height: 210,
  },
  title: {
    marginTop: 20,
    textAlign: "center",
    fontFamily: "Urbanist_700Bold",
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.5,
    color: "#FFFFFF",
  },
  description: {
    marginTop: 10,
    textAlign: "center",
    fontFamily: "Urbanist_400Regular",
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(255,255,255,0.68)",
    paddingHorizontal: 8,
  },
  gesturesPage: {
    width: "100%",
    gap: 14,
    paddingTop: 4,
  },
  gestureCard: {
    width: "100%",
    alignItems: "center",
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  gestureImage: {
    width: 128,
    height: 128,
  },
  gestureText: {
    marginTop: 12,
    textAlign: "center",
    fontFamily: "Urbanist_700Bold",
    fontSize: 16,
    lineHeight: 22,
    color: "#FFFFFF",
  },
});
