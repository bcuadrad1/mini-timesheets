import { useCallback, useLayoutEffect, useState } from "react";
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
          style={{ marginRight: 16 }}
        >
          <Text style={{ fontSize: 24, color: "#2563eb", fontWeight: "700" }}>
            +
          </Text>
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
        <TextInput
          style={styles.searchInput}
          placeholder={t.employee.searchPlaceholder}
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={setSearch}
        />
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
                item.deactivatedAt ? { color: "#rgba(228, 37, 37, 0.59)" } : { color: "#059669" }]
              }>
                {item.deactivatedAt ? t.employee.inactive : t.employee.active}
              </Text>
            </View>

            <View style={styles.cardActions}>
              <Pressable
                style={styles.iconButton}
                onPress={() => openEdit(item)}
              >
                <Ionicons name="create-outline" size={18} color="#6b7280" />
              </Pressable>
              <Pressable
                style={styles.iconButton}
                onPress={() => handleToggleActive(item)}
              >
                <Ionicons
                  name={item.deactivatedAt ? "checkmark-circle-outline" : "close-circle-outline"}
                  size={18}
                  color="#6b7280"
                />
              </Pressable>
            </View>
          </View>
        )}
      />

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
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
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  searchContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: "#111827",
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  filterToggle: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#d1d5db",
    backgroundColor: "#fff",
    justifyContent: "center",
  },
  filterToggleActive: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  filterToggleText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
  },
  filterToggleTextActive: {
    color: "#fff",
  },
  langToggle: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#d1d5db",
    backgroundColor: "#fff",
    justifyContent: "center",
    minWidth: 40,
    alignItems: "center",
  },
  langToggleActive: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  langToggleText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  langToggleTextActive: {
    color: "#fff",
  },
  card: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardInactive: {
    borderLeftWidth: 3,
    borderLeftColor: "rgba(220, 38, 38, 0.2)",
    backgroundColor: "rgba(220, 38, 38, 0.03)",
  },
  cardBody: {
    flex: 1,
  },
  name: {
    fontSize: 17,
    fontWeight: "600",
    color: "#111827",
  },
  rate: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 2,
  },
  status: {
    fontSize: 12,
    color: "#9ca3af",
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
    backgroundColor: "#f3f4f6",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.6)",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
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
    backgroundColor: "#f3f4f6",
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
  },
  saveButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#2563eb",
  },
  saveText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
  },
});
