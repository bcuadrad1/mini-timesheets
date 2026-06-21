import { useCallback, useLayoutEffect, useState } from "react";
import { colors } from "../theme/colors";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { api } from "../api/client";
import { LoadingState } from "../components/LoadingState";
import { ErrorMessage } from "../components/ErrorMessage";
import { Field } from "../components/Field";
import { getErrorMessage } from "../utils/error";
import type { ApiEmployee } from "../types/api";
import { useT, useLocale } from "../i18n/context";

export function EmployeesScreen() {
  const t = useT();
  const { locale, setLocale } = useLocale();
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<ApiEmployee | null>(
    null,
  );
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);

  const filtered = search
    ? employees.filter(
        (e) =>
          `${e.firstName} ${e.lastName}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      )
    : employees;

  const fetchEmployees = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const data = await api.employees.list(showInactive);
      setEmployees(data);
    } catch (e: unknown) {
      setError(getErrorMessage(e, t.employee.errorLoad));
    } finally {
      setLoading(false);
    }
  }, [showInactive]);

  useFocusEffect(
    useCallback(() => {
      fetchEmployees();
    }, [fetchEmployees])
  );

  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
          <Pressable
            onPress={openCreate}
            style={{ marginRight: 16, padding: 4 }}
          >
            <Ionicons name="add-circle" size={30} color={colors.primary} />
          </Pressable>
      ),
    });
  }, [navigation]);

  if (employees.length === 0 && loading) return <LoadingState />;

  function openCreate() {
    setEditingEmployee(null);
    setFirstName("");
    setLastName("");
    setHourlyRate("");
    setModalVisible(true);
  }

  function openEdit(employee: ApiEmployee) {
    setEditingEmployee(employee);
    setFirstName(employee.firstName);
    setLastName(employee.lastName);
    setHourlyRate(employee.hourlyRate.toFixed(2));
    setModalVisible(true);
  }

  async function handleSave() {
    try {
      const data = {
        firstName,
        lastName,
        hourlyRate: parseFloat(hourlyRate),
      };

      if (editingEmployee) {
        await api.employees.update(editingEmployee.id, data);
      } else {
        await api.employees.create(data);
      }

      setModalVisible(false);
      fetchEmployees();
    } catch (e: unknown) {
      Alert.alert(t.common.error, getErrorMessage(e, t.employee.errorSave));
    }
  }

  async function handleToggleActive(employee: ApiEmployee) {
    try {
      if (employee.deactivatedAt) {
        await api.employees.reactivate(employee.id);
      } else {
        await api.employees.deactivate(employee.id);
      }
      fetchEmployees();
    } catch (e: unknown) {
      Alert.alert(t.common.error, getErrorMessage(e, t.employee.errorToggle));
    }
  }

  if (error && employees.length === 0) return <ErrorMessage message={error} onRetry={fetchEmployees} />;

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            placeholder={t.employee.searchPlaceholder}
            placeholderTextColor={colors.textDisabled}
            value={search}
            onChangeText={setSearch}
          />
          <Pressable
            style={[styles.clearButton, search === "" && styles.clearButtonHidden]}
            onPress={() => setSearch("")}
          >
            <Ionicons name="close-circle" size={16} color={colors.textDisabled} />
          </Pressable>
        </View>
        <Pressable
          style={[
            styles.filterToggle,
            showInactive && styles.filterToggleActive,
          ]}
          onPress={() => setShowInactive((v) => !v)}
        >
          <Text
            style={[
              styles.filterToggleText,
              showInactive && styles.filterToggleTextActive,
            ]}
          >
            {t.common.all}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.langToggle, locale === "es" && styles.langToggleActive]}
          onPress={() => setLocale(locale === "en" ? "es" : "en")}
        >
          <Text style={[styles.langToggleText, locale === "es" && styles.langToggleTextActive]}>
            {locale === "en" ? "EN" : "ES"}
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.card, item.deactivatedAt && styles.cardInactive]}>
            <View style={styles.cardBody}>
              <Text style={styles.name}>
                {item.firstName} {item.lastName}
              </Text>
              <Text style={styles.rate}>
                ${item.hourlyRate.toFixed(2)}/hr
              </Text>
              <Text style={[
                styles.status,
                item.deactivatedAt ? { color: "#rgba(228, 37, 37, 0.59)" } : { color: colors.success }]
              }>
                {item.deactivatedAt ? t.employee.inactive : t.employee.active}
              </Text>
            </View>

            <View style={styles.cardActions}>
              <Pressable
                style={styles.iconButton}
                onPress={() => openEdit(item)}
              >
                <Ionicons name="create-outline" size={18} color={colors.textTertiary} />
              </Pressable>
              <Pressable
                style={styles.iconButton}
                onPress={() => handleToggleActive(item)}
              >
                <Ionicons
                  name={item.deactivatedAt ? "checkmark-circle-outline" : "close-circle-outline"}
                  size={18}
                  color={colors.textTertiary}
                />
              </Pressable>
            </View>
          </View>
        )}
      />

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <Pressable onPress={() => {}}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {editingEmployee ? t.employee.edit : t.employee.add}
              </Text>
              <Field
                label={t.employee.firstName}
                value={firstName}
                onChangeText={setFirstName}
              />
              <Field
                label={t.employee.lastName}
                value={lastName}
                onChangeText={setLastName}
              />
              <Field
                label={t.employee.hourlyRate}
                value={hourlyRate}
                onChangeText={(text) =>
                  setHourlyRate(text.replace(/[^0-9.]/g, ""))
                }
                keyboardType="decimal-pad"
                placeholder={t.employee.ratePlaceholder}
              />
              <View style={styles.modalActions}>
                <Pressable
                  style={styles.cancelButton}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelText}>{t.common.cancel}</Text>
                </Pressable>
                <Pressable style={styles.saveButton} onPress={handleSave}>
                  <Text style={styles.saveText}>{t.common.save}</Text>
                </Pressable>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 8,
  },
  searchRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.white,
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  clearButton: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  clearButtonHidden: {
    opacity: 0,
  },
  filterToggle: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    justifyContent: "center",
  },
  filterToggleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterToggleText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  filterToggleTextActive: {
    color: colors.white,
  },
  langToggle: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    justifyContent: "center",
    minWidth: 40,
    alignItems: "center",
  },
  langToggleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  langToggleText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  langToggleTextActive: {
    color: colors.white,
  },
  card: {
    backgroundColor: colors.white,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardInactive: {
    borderLeftWidth: 3,
    borderLeftColor: colors.inactiveBorder,
    backgroundColor: colors.inactiveBg,
  },
  cardBody: {
    flex: 1,
  },
  name: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.text,
  },
  rate: {
    fontSize: 14,
    color: colors.textTertiary,
    marginTop: 2,
  },
  status: {
    fontSize: 12,
    color: colors.textDisabled,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.loadingOverlay,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: colors.overlay,
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  saveButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  saveText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.white,
  },
});
