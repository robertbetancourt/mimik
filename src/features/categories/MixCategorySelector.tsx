import * as Haptics from "expo-haptics";
import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { withAlpha } from "@/components/stage/StageGlow";
import { getStageAccent } from "@/features/gameplay/stage/palette";
import type { Category } from "@/types/category";

import { FAMILY_MIX_CATEGORY_IDS } from "./mix";

interface MixCategorySelectorProps {
  categories: readonly Category[];
  selectedIds: readonly string[];
  onChange: (nextIds: string[]) => void;
}

function sameIdSet(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((id) => setA.has(id));
}

export function MixCategorySelector({
  categories,
  selectedIds,
  onChange,
}: MixCategorySelectorProps) {
  const { t } = useTranslation();
  const allIds = categories.map((c) => c.id);
  const familyIds = FAMILY_MIX_CATEGORY_IDS.filter((id) => allIds.includes(id));

  const isAllSelected = sameIdSet(selectedIds, allIds);
  const isFamilySelected = sameIdSet(selectedIds, familyIds);

  const toggleCategory = (categoryId: string) => {
    const exists = selectedIds.includes(categoryId);
    if (exists) {
      // Keep at least one category selected so Mix always has words.
      if (selectedIds.length <= 1) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        return;
      }
      Haptics.selectionAsync().catch(() => {});
      onChange(selectedIds.filter((id) => id !== categoryId));
    } else {
      Haptics.selectionAsync().catch(() => {});
      onChange([...selectedIds, categoryId]);
    }
  };

  return (
    <View>
      <View style={styles.headerRow}>
        <Text style={styles.counterText}>
          {t("mix.selectedCount", {
            selected: selectedIds.length,
            total: categories.length,
          })}
        </Text>
        <View style={styles.presetsRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange([...familyIds]);
            }}
            style={[
              styles.presetPill,
              isFamilySelected && styles.presetPillActive,
            ]}
          >
            <Text
              style={[
                styles.presetText,
                isFamilySelected && styles.presetTextActive,
              ]}
            >
              {t("mix.presetFamily")}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange([...allIds]);
            }}
            style={[
              styles.presetPill,
              isAllSelected && styles.presetPillActive,
            ]}
          >
            <Text
              style={[
                styles.presetText,
                isAllSelected && styles.presetTextActive,
              ]}
            >
              {t("mix.presetAll")}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.chipsWrap}>
        {categories.map((category) => {
          const active = selectedIds.includes(category.id);
          const accent = getStageAccent(category.id);
          return (
            <Pressable
              key={category.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active }}
              onPress={() => toggleCategory(category.id)}
              style={[
                styles.chip,
                active
                  ? {
                      backgroundColor: withAlpha(accent.a, 0.2),
                      borderColor: withAlpha(accent.a, 0.65),
                    }
                  : styles.chipInactive,
              ]}
            >
              {active ? (
                <Check size={14} color={accent.a} strokeWidth={2.8} />
              ) : (
                <View style={[styles.inactiveDot, { backgroundColor: withAlpha(accent.a, 0.45) }]} />
              )}
              <Text
                style={[
                  styles.chipText,
                  active ? styles.chipTextActive : styles.chipTextInactive,
                ]}
              >
                {category.titulo}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.hint}>{t("mix.customizeHint")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 14,
  },
  counterText: {
    fontFamily: "Urbanist_600SemiBold",
    fontSize: 13,
    color: "rgba(255,255,255,0.65)",
  },
  presetsRow: {
    flexDirection: "row",
    gap: 6,
  },
  presetPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  presetPillActive: {
    borderColor: "rgba(255,122,69,0.7)",
    backgroundColor: "rgba(255,122,69,0.2)",
  },
  presetText: {
    fontFamily: "Urbanist_700Bold",
    fontSize: 12,
    color: "rgba(255,255,255,0.65)",
  },
  presetTextActive: {
    color: "#FF9A6B",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipInactive: {
    borderColor: "rgba(255,255,255,0.10)",
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  inactiveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  chipText: {
    fontFamily: "Urbanist_600SemiBold",
    fontSize: 13,
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  chipTextInactive: {
    color: "rgba(255,255,255,0.42)",
  },
  hint: {
    marginTop: 12,
    fontFamily: "Urbanist_400Regular",
    fontSize: 12,
    color: "rgba(255,255,255,0.45)",
  },
});
