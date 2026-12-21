import React from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { SlipCaptureViewModel } from "../hooks/useSlipCapture";
import type { SlipDocumentTypeOption } from "../types/slip";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";
import { BottomSheet } from "./BottomSheet";
import { AppButton, AppCard, AppChip } from "./common";

interface SlipCaptureSheetProps {
  vm: SlipCaptureViewModel;
  theme: ThemePalette;
  t: Translations;
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function SlipCaptureSheet({ vm, theme, t }: SlipCaptureSheetProps) {
  const visible =
    vm.step === "picking" || vm.step === "analyzing" || vm.step === "error";
  const analyzing = vm.step === "analyzing";
  const isWeb = Platform.OS === "web";
  const rateLimited = vm.rateLimitRemainingSec > 0;
  const countdownText = rateLimited
    ? t.slipRetryCountdownTemplate.replace(
        "{time}",
        formatCountdown(vm.rateLimitRemainingSec),
      )
    : null;
  const pickDisabled = !vm.isOnline || vm.serviceDisabled;
  const analyzeDisabled = !vm.isOnline || rateLimited;

  const docTypeOptions: { value: SlipDocumentTypeOption; label: string }[] = [
    { value: "auto", label: t.docTypeAuto },
    { value: "slip", label: t.docTypeSlip },
    { value: "receipt", label: t.docTypeReceipt },
    { value: "app_screenshot", label: t.docTypeAppScreenshot },
  ];

  return (
    <BottomSheet
      visible={visible}
      title={t.scanSlipReceiptOrAppScreenshot}
      closeLabel={t.cancel}
      theme={theme}
      onClose={vm.reset}
    >
      {!vm.isOnline && (
        <AppCard
          theme={theme}
          style={[styles.alertCard, { borderColor: theme.warning }]}
        >
          <View style={styles.alertRow}>
            <Feather name="wifi-off" size={16} color={theme.warning} />
            <Text style={[styles.alertText, { color: theme.warning }]}>
              {t.slipNeedsConnection}
            </Text>
          </View>
        </AppCard>
      )}

      {countdownText && (
        <AppCard
          theme={theme}
          style={[styles.alertCard, { borderColor: theme.warning }]}
        >
          <View style={styles.alertRow}>
            <Feather name="clock" size={16} color={theme.warning} />
            <Text
              style={[
                styles.alertText,
                { color: theme.warning, fontVariant: ["tabular-nums"] },
              ]}
            >
              {countdownText}
            </Text>
          </View>
        </AppCard>
      )}

      {vm.error && (
        <AppCard
          theme={theme}
          style={[styles.alertCard, { borderColor: theme.expense }]}
        >
          <View style={styles.alertRow}>
            <Feather name="alert-triangle" size={16} color={theme.expense} />
            <Text style={[styles.alertText, { color: theme.expense }]}>
              {vm.error}
            </Text>
          </View>
        </AppCard>
      )}

      {analyzing ? (
        <View style={styles.analyzingBox}>
          <ActivityIndicator size="large" color={theme.actionInk} />
          <Text style={[styles.analyzingText, { color: theme.text }]}>
            {t.analyzingLabel}
          </Text>
        </View>
      ) : (
        <View style={styles.body}>
          <View style={styles.docTypeSection}>
            <Text style={[styles.docTypeLabel, { color: theme.textSecondary }]}>
              {t.documentTypeLabel}
            </Text>
            <View style={styles.docTypeChips}>
              {docTypeOptions.map((opt) => (
                <AppChip
                  key={opt.value}
                  label={opt.label}
                  active={vm.documentType === opt.value}
                  theme={theme}
                  onPress={() => vm.setDocumentType(opt.value)}
                />
              ))}
            </View>
          </View>

          {vm.selectedImage ? (
            <AppCard theme={theme} style={styles.thumbCard}>
              {vm.selectedImage.previewUrl ? (
                <Image
                  source={{ uri: vm.selectedImage.previewUrl }}
                  style={styles.thumbImage}
                  resizeMode="contain"
                />
              ) : null}
              <Text
                numberOfLines={1}
                style={[styles.fileName, { color: theme.textSecondary }]}
              >
                {vm.selectedImage.name}
              </Text>
            </AppCard>
          ) : null}

          <View style={styles.pickerButtons}>
            {isWeb ? (
              <AppButton
                label={t.chooseSlipImage}
                accessibilityLabel={t.chooseSlipImage}
                variant="soft"
                size="lg"
                icon="image"
                fullWidth
                disabled={pickDisabled}
                theme={theme}
                onPress={() => void vm.pickFromGallery()}
              />
            ) : (
              <>
                <AppButton
                  label={t.takePhoto}
                  accessibilityLabel={t.takePhoto}
                  variant="soft"
                  size="lg"
                  icon="camera"
                  fullWidth
                  disabled={pickDisabled}
                  theme={theme}
                  onPress={() => void vm.pickFromCamera()}
                />
                <AppButton
                  label={t.chooseFromGallery}
                  accessibilityLabel={t.chooseFromGallery}
                  variant="outline"
                  size="lg"
                  icon="image"
                  fullWidth
                  disabled={pickDisabled}
                  theme={theme}
                  onPress={() => void vm.pickFromGallery()}
                />
              </>
            )}
          </View>

          <AppButton
            label={t.slipPrivacyInlineNotice}
            variant="ghost"
            size="sm"
            icon="info"
            theme={theme}
            onPress={vm.openPrivacyNotice}
            style={styles.privacyLink}
          />

          <View style={styles.primaryActions}>
            {vm.selectedImage && !vm.serviceDisabled ? (
              vm.lastErrorCode === "offline" ? (
                <AppButton
                  label={t.retryAnalysis}
                  variant="primary"
                  size="lg"
                  icon="refresh-cw"
                  fullWidth
                  disabled={analyzeDisabled}
                  theme={theme}
                  onPress={() => void vm.retry()}
                />
              ) : (
                <AppButton
                  label={t.analyzeLabel}
                  variant="primary"
                  size="lg"
                  icon="zap"
                  fullWidth
                  disabled={analyzeDisabled}
                  theme={theme}
                  onPress={() => void vm.analyze()}
                />
              )
            ) : null}
            <AppButton
              label={t.enterManually}
              variant="outline"
              size="lg"
              fullWidth
              theme={theme}
              onPress={vm.enterManually}
            />
          </View>
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 12,
  },
  alertCard: {
    marginBottom: 12,
    borderWidth: 1,
  },
  alertRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  alertText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
  },
  analyzingBox: {
    paddingVertical: 32,
    alignItems: "center",
    gap: 12,
  },
  analyzingText: {
    fontSize: 15,
    fontWeight: "700",
  },
  thumbCard: {
    alignItems: "center",
    gap: 8,
  },
  thumbImage: {
    width: "100%",
    height: 180,
    borderRadius: 10,
  },
  fileName: {
    fontSize: 12,
    fontWeight: "600",
  },
  pickerButtons: {
    gap: 8,
  },
  docTypeSection: {
    gap: 6,
  },
  docTypeLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  docTypeChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  privacyLink: {
    alignSelf: "flex-start",
  },
  primaryActions: {
    gap: 8,
    marginTop: 4,
  },
});
