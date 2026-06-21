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
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { api } from "../api/client";
import { LoadingState } from "../components/LoadingState";
import { ErrorMessage } from "../components/ErrorMessage";
import { Field } from "../components/Field";
import type { ApiEmployee } from "../types/api";

export function EmployeesScreen() {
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
      setError(e instanceof Error ? e.message : "Failed to load employees");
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
    setHourlyRate(String(employee.hourlyRate));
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
      const message =
        e instanceof Error ? e.message : "Failed to save employee";
      Alert.alert("Error", message);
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
      const message =
        e instanceof Error
          ? e.message
          : "Failed to update employee status";
      Alert.alert("Error", message);
    }
  }

  if (error && employees.length === 0) return <ErrorMessage message={error} onRetry={fetchEmployees} />;

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search employees..."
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
            All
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
              <Text style={styles.status}>
                {item.deactivatedAt ? "Inactive" : "Active"}
              </Text>
            </View>

            <View style={styles.cardActions}>
              <Pressable
                style={styles.iconButton}
                onPress={() => openEdit(item)}
              >
                <Text style={styles.iconText}>✎</Text>
              </Pressable>
              <Pressable
                onPress={() => handleToggleActive(item)}
              >
                <Text style={styles.iconText}>
                  {item.deactivatedAt ? "✓" : "⛔"}
                </Text>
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
              {editingEmployee ? "Edit Employee" : "New Employee"}
            </Text>
            <Field
              label="First Name"
              value={firstName}
              onChangeText={setFirstName}
            />
            <Field
              label="Last Name"
              value={lastName}
              onChangeText={setLastName}
            />
            <Field
              label="Hourly Rate"
              value={hourlyRate}
              onChangeText={(text) =>
                setHourlyRate(text.replace(/[^0-9.]/g, ""))
              }
              keyboardType="decimal-pad"
              placeholder="e.g. 25.00"
            />
            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveText}>Save</Text>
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
    opacity: 0.6,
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
  iconText: {
    fontSize: 16,
    color: "#6b7280",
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
