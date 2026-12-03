import React, { useMemo, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import {
  CATEGORY_ICON_PRESETS,
  CategoryIcon,
  type CategoryIconName,
} from "../components/CategoryIcon";
import { SkeletonRows } from "../components/SkeletonRows";
import {
  CATEGORY_COLOR_PRESETS,
  categoryTintPair,
  resolveCategoryColor,
} from "../utils/categoryColors";
import type { CategoriesViewModel } from "../hooks/useCategoriesViewModel";
import type { CategoryDTO } from "../types/category";
import type { TransactionType } from "../types/transaction";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface CategoriesViewProps {
  vm: CategoriesViewModel;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
}

export function CategoriesView({
  vm,
  theme,
  t,
  isDesktop,
}: CategoriesViewProps) {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<CategoryIconName>("utensils");
  const [color, setColor] = useState<string>(CATEGORY_COLOR_PRESETS[0]);
  const [type, setType] = useState<TransactionType>("expense");
  const [filterType, setFilterType] = useState<"all" | TransactionType>("all");
  const [submitting, setSubmitting] = useState(false);

  const visibleCategories = useMemo(
    () =>
      filterType === "all"
        ? vm.categories
        : vm.categories.filter((c) => c.type === filterType),
    [vm.categories, filterType],
  );

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setIcon("utensils");
    setColor(CATEGORY_COLOR_PRESETS[0]);
    setType("expense");
  };

  const startEdit = (cat: CategoryDTO) => {
    setEditingId(cat.id);
    setName(cat.name);
    setType(cat.type);
    const preset = CATEGORY_ICON_PRESETS.includes(cat.icon as CategoryIconName)
      ? (cat.icon as CategoryIconName)
      : "tag";
    setIcon(preset);
    setColor(resolveCategoryColor(cat.color, cat.icon, cat.name, cat.type));
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setSubmitting(true);
    const ok = editingId
      ? await vm.editCategory(editingId, { name, type, icon, color })
      : await vm.addCategory({ name, type, icon, color });
    setSubmitting(false);
    if (ok) resetForm();
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        isDesktop && styles.contentDesktop,
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          {t.customCategories}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {t.categoriesSubtitle}
        </Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={[styles.segmented, { backgroundColor: theme.surface }]}>
          {(["expense", "income"] as const).map((opt) => {
            const active = type === opt;
            return (
              <Pressable
                key={opt}
                style={[
                  styles.segBtn,
                  active && {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    borderWidth: 1,
                  },
                ]}
                onPress={() => setType(opt)}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: active ? theme.text : theme.textMuted },
                  ]}
                >
                  {opt === "expense" ? t.expense : t.income}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.ground,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
          placeholder={t.categoryNamePlaceholder}
          placeholderTextColor={theme.textMuted}
          value={name}
          onChangeText={setName}
        />

        <View style={styles.iconPickerBlock}>
          <Text style={[styles.smallLabel, { color: theme.textSecondary }]}>
            {t.iconLabel}
          </Text>
          <View style={styles.iconGrid}>
            {CATEGORY_ICON_PRESETS.map((preset) => {
              const active = icon === preset;
              return (
                <Pressable
                  key={preset}
                  onPress={() => setIcon(preset)}
                  style={[
                    styles.iconOption,
                    {
                      backgroundColor: active
                        ? theme.actionSoft
                        : theme.surface,
                      borderColor: active ? theme.actionInk : theme.border,
                    },
                  ]}
                >
                  <CategoryIcon
                    icon={preset}
                    categoryName=""
                    type={type}
                    size={17}
                    color={active ? color : theme.textSecondary}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.iconPickerBlock}>
          <Text style={[styles.smallLabel, { color: theme.textSecondary }]}>
            {t.colorLabel}
          </Text>
          <View style={styles.colorRow}>
            {CATEGORY_COLOR_PRESETS.map((hex) => {
              const active = color.toUpperCase() === hex.toUpperCase();
              return (
                <Pressable
                  key={hex}
                  accessibilityRole="button"
                  accessibilityLabel={hex}
                  onPress={() => setColor(hex)}
                  style={[
                    styles.colorSwatch,
                    {
                      backgroundColor: hex,
                      borderColor: active ? theme.text : "transparent",
                    },
                  ]}
                >
                  {active && <Feather name="check" size={14} color="#FFFFFF" />}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.formActions}>
          {editingId && (
            <Pressable style={styles.cancelBtn} onPress={resetForm}>
              <Text style={[styles.cancelText, { color: theme.textSecondary }]}>
                {t.cancel}
              </Text>
            </Pressable>
          )}
          <Pressable
            style={[
              styles.submitBtn,
              {
                backgroundColor: theme.action,
                opacity: submitting || !name.trim() ? 0.55 : 1,
              },
            ]}
            disabled={submitting || !name.trim()}
            onPress={() => void handleSubmit()}
          >
            <Text style={[styles.submitText, { color: theme.actionText }]}>
              {editingId ? t.updateCategory : t.addCategory}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.filterRow}>
        {(
          [
            { key: "all", label: t.all },
            { key: "expense", label: t.expense },
            { key: "income", label: t.income },
          ] as const
        ).map((f) => {
          const active = filterType === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilterType(f.key)}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active ? theme.actionSoft : theme.card,
                  borderColor: active ? theme.actionInk : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? theme.actionInk : theme.textSecondary },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {vm.error && (
        <View
          style={[styles.errorBanner, { backgroundColor: theme.expenseSoft }]}
        >
          <Feather name="alert-circle" size={16} color={theme.expense} />
          <Text style={[styles.errorText, { color: theme.expense }]}>
            {vm.error}
          </Text>
        </View>
      )}

      {vm.loading ? (
        <SkeletonRows count={5} theme={theme} variant="actions" />
      ) : visibleCategories.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View
            style={[styles.emptyIconWell, { backgroundColor: theme.surface }]}
          >
            <Feather name="tag" size={22} color={theme.textSecondary} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            {t.emptyCategoriesTitle}
          </Text>
          <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
            {t.emptyCategoriesBody}
          </Text>
        </View>
      ) : (
        <View
          style={[
            styles.listCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          {visibleCategories.map((item, idx) => {
            const isInc = item.type === "income";
            const tint = categoryTintPair(
              resolveCategoryColor(item.color, item.icon, item.name, item.type),
              theme.mode,
            );
            return (
              <View
                key={item.id}
                style={[
                  styles.catRow,
                  idx < visibleCategories.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: theme.border,
                  },
                ]}
              >
                <View
                  style={[styles.catIconWell, { backgroundColor: tint.bg }]}
                >
                  <CategoryIcon
                    icon={item.icon}
                    categoryName={item.name}
                    type={item.type}
                    size={18}
                    color={tint.fg}
                  />
                </View>

                <View style={styles.catMeta}>
                  <Text style={[styles.catName, { color: theme.text }]}>
                    {item.name}
                  </Text>
                  <Text
                    style={[
                      styles.catType,
                      { color: isInc ? theme.income : theme.textMuted },
                    ]}
                  >
                    {isInc ? t.income : t.expense}
                  </Text>
                </View>

                <View style={styles.rowActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.edit}
                    style={[
                      styles.iconActionBtn,
                      { backgroundColor: theme.surface },
                    ]}
                    onPress={() => startEdit(item)}
                  >
                    <Feather
                      name="edit-2"
                      size={15}
                      color={theme.textSecondary}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.delete}
                    style={[
                      styles.iconActionBtn,
                      { backgroundColor: theme.expenseSoft },
                    ]}
                    onPress={() => void vm.deleteCategory(item.id)}
                  >
                    <Feather name="trash-2" size={15} color={theme.expense} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 16 },
  contentDesktop: { paddingHorizontal: 32, paddingVertical: 24 },
  header: { gap: 4 },
  title: { fontSize: 23, fontWeight: "800", letterSpacing: -0.4 },
  subtitle: { fontSize: 14 },
  card: { borderRadius: 16, borderWidth: 1, padding: 18, gap: 14 },
  segmented: { flexDirection: "row", borderRadius: 12, padding: 4, gap: 4 },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
    minHeight: 40,
    justifyContent: "center",
  },
  segText: { fontSize: 14, fontWeight: "700" },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    minHeight: 46,
  },
  iconPickerBlock: { gap: 8 },
  smallLabel: { fontSize: 12, fontWeight: "600" },
  iconGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
  },
  iconOption: {
    width: 40,
    height: 40,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  formActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: "center",
  },
  cancelText: { fontSize: 14, fontWeight: "600" },
  submitBtn: {
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    minHeight: 44,
    justifyContent: "center",
  },
  submitText: { fontSize: 14, fontWeight: "700" },
  filterRow: { flexDirection: "row", gap: 8 },
  filterPill: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 38,
    justifyContent: "center",
  },
  filterText: { fontSize: 13, fontWeight: "700" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { fontSize: 13, fontWeight: "600", flex: 1 },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 32,
    alignItems: "center",
    gap: 8,
  },
  emptyIconWell: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  emptyBody: {
    fontSize: 14,
    textAlign: "center",
    maxWidth: 320,
    lineHeight: 20,
  },
  listCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
    minHeight: 62,
  },
  catIconWell: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  catMeta: { flex: 1, gap: 2 },
  catName: { fontSize: 15, fontWeight: "700" },
  catType: { fontSize: 12, fontWeight: "600" },
  rowActions: { flexDirection: "row", gap: 8 },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
