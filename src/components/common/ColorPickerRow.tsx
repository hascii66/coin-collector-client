import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { CATEGORY_COLOR_PRESETS, isValidHexColor } from "../../utils/categoryColors";
import { pressFeedback, type ThemePalette } from "../../utils/theme";

const WHEEL_HUES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const WHEEL_LIGHTNESS = [62, 48, 34];

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toByte = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

export interface ColorPickerRowProps {
  value: string;
  onChange: (hex: string) => void;
  theme: ThemePalette;
  customLabel: string;
  presets?: string[];
}

export function ColorPickerRow({
  value,
  onChange,
  theme,
  customLabel,
  presets = CATEGORY_COLOR_PRESETS,
}: ColorPickerRowProps) {
  const safeHex = isValidHexColor(value)
    ? value.trim().toUpperCase()
    : presets[0] ?? "#2563EB";
  const isCustomActive = !presets.some(
    (p) => p.toUpperCase() === safeHex.toUpperCase(),
  );
  const [nativeWheelOpen, setNativeWheelOpen] = useState(false);
  const [selectedHue, setSelectedHue] = useState(210);
  const [hexDraft, setHexDraft] = useState(safeHex);

  const handleHexChange = (raw: string) => {
    const cleaned = raw.startsWith("#") ? raw : `#${raw}`;
    setHexDraft(cleaned.toUpperCase());
    if (isValidHexColor(cleaned)) {
      onChange(cleaned.trim().toUpperCase());
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {presets.map((hex) => {
          const active = safeHex === hex.toUpperCase();
          return (
            <Pressable
              key={hex}
              accessibilityRole="button"
              accessibilityLabel={hex}
              onPress={() => {
                onChange(hex.toUpperCase());
                setHexDraft(hex.toUpperCase());
              }}
              style={({ pressed }) => [
                styles.swatch,
                {
                  backgroundColor: hex,
                  borderColor: active ? theme.text : "transparent",
                },
                pressFeedback(pressed),
              ]}
            >
              {active && <Feather name="check" size={14} color="#FFFFFF" />}
            </Pressable>
          );
        })}

        {Platform.OS === "web" ? (
          <View
            style={[
              styles.wheelTriggerRing,
              {
                borderColor: isCustomActive ? theme.text : "transparent",
                backgroundImage:
                  "conic-gradient(#EF4444, #F59E0B, #10B981, #06B6D4, #3B82F6, #8B5CF6, #EC4899, #EF4444)",
              } as object,
            ]}
          >
            <View
              style={[
                styles.wheelTriggerInner,
                {
                  backgroundColor: isCustomActive ? safeHex : theme.card,
                },
              ]}
            >
              <Feather
                name={isCustomActive ? "check" : "plus"}
                size={13}
                color={isCustomActive ? "#FFFFFF" : theme.text}
              />
            </View>
            {React.createElement("input", {
              type: "color",
              "aria-label": customLabel,
              title: customLabel,
              value: safeHex,
              onChange: (e: { target: { value: string } }) => {
                const next = e.target.value.toUpperCase();
                if (isValidHexColor(next)) {
                  onChange(next);
                  setHexDraft(next);
                }
              },
              style: {
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                opacity: 0,
                cursor: "pointer",
                border: 0,
                padding: 0,
              },
            })}
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={customLabel}
            onPress={() => {
              setHexDraft(safeHex);
              setNativeWheelOpen((v) => !v);
            }}
            style={({ pressed }) => [
              styles.swatch,
              {
                backgroundColor: isCustomActive ? safeHex : theme.surface,
                borderColor:
                  isCustomActive || nativeWheelOpen ? theme.text : theme.border,
              },
              pressFeedback(pressed),
            ]}
          >
            <Feather
              name={isCustomActive ? "check" : "plus"}
              size={14}
              color={isCustomActive ? "#FFFFFF" : theme.text}
            />
          </Pressable>
        )}

        {isCustomActive && (
          <View
            style={[
              styles.hexPill,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={[styles.hexDot, { backgroundColor: safeHex }]} />
            <Text style={[styles.hexText, { color: theme.textSecondary }]}>
              {safeHex}
            </Text>
          </View>
        )}
      </View>

      {Platform.OS !== "web" && nativeWheelOpen && (
        <View
          style={[
            styles.nativeWheelCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.wheelCircle}>
            {WHEEL_HUES.map((hue) => {
              const rad = ((hue - 90) * Math.PI) / 180;
              const radius = 56;
              const cx = 74 + Math.cos(rad) * radius - 12;
              const cy = 74 + Math.sin(rad) * radius - 12;
              const dotHex = hslToHex(hue, 78, 48);
              const active = selectedHue === hue;
              return (
                <Pressable
                  key={hue}
                  accessibilityRole="button"
                  accessibilityLabel={dotHex}
                  onPress={() => {
                    setSelectedHue(hue);
                    onChange(dotHex);
                    setHexDraft(dotHex);
                  }}
                  style={[
                    styles.wheelDot,
                    {
                      left: cx,
                      top: cy,
                      backgroundColor: dotHex,
                      borderColor: active ? theme.text : "transparent",
                    },
                  ]}
                />
              );
            })}
            <View
              style={[
                styles.wheelCenterPreview,
                { backgroundColor: safeHex, borderColor: theme.card },
              ]}
            />
          </View>

          <View style={styles.nativeWheelControls}>
            <View style={styles.shadeRow}>
              {WHEEL_LIGHTNESS.map((light) => {
                const shadeHex = hslToHex(selectedHue, 78, light);
                const active = safeHex === shadeHex;
                return (
                  <Pressable
                    key={light}
                    accessibilityRole="button"
                    accessibilityLabel={shadeHex}
                    onPress={() => {
                      onChange(shadeHex);
                      setHexDraft(shadeHex);
                    }}
                    style={[
                      styles.swatch,
                      {
                        backgroundColor: shadeHex,
                        borderColor: active ? theme.text : "transparent",
                      },
                    ]}
                  >
                    {active && <Feather name="check" size={14} color="#FFFFFF" />}
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              accessibilityLabel={customLabel}
              value={hexDraft}
              onChangeText={handleHexChange}
              autoCapitalize="characters"
              maxLength={7}
              placeholder="#2563EB"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.hexInput,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  wheelTriggerRing: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    padding: 2,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  wheelTriggerInner: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  hexPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  hexDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  hexText: {
    fontSize: 11,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  nativeWheelCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  wheelCircle: {
    width: 148,
    height: 148,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  wheelDot: {
    position: "absolute",
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  wheelCenterPreview: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
  },
  nativeWheelControls: {
    flex: 1,
    gap: 10,
  },
  shadeRow: {
    flexDirection: "row",
    gap: 8,
  },
  hexInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
});
