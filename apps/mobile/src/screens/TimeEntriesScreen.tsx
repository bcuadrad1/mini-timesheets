import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { api } from "../api/client";
import { LoadingState } from "../components/LoadingState";
import { ErrorMessage } from "../components/ErrorMessage";
import { Field } from "../components/Field";
import type { ApiEmployee, ApiTimeEntry } from "../types/api";
import { formatDisplayDate } from "../utils/dates";

export function TimeEntriesScreen() {
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [entries, setEntries] = useState<ApiTimeEntry[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ApiTimeEntry | null>(null);
  const [entryEmployeeId, setEntryEmployeeId] = useState("");
  const [entryDate, setEntryDate] = useState("");
  const [entryHours, setEntryHours] = useState("");

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const [empData, entryData] = await Promise.all([
        api.employees.list(),
        api.timeEntries.list(selectedEmployeeId ?? undefined),
      ]);
      setEmployees(empData);
      setEntries(entryData);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [selectedEmployeeId]);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  if (employees.length === 0 && loading) return <LoadingState />;

  function openCreate() {
    setEditingEntry(null);
    setEntryEmployeeId(selectedEmployeeId ?? employees[0]?.id ?? "");
    setEntryDate(new Date().toISOString().slice(0, 10));
    setEntryHours("");
    setModalVisible(true);
  }

  function openEdit(entry: ApiTimeEntry) {
    setEditingEntry(entry);
    setEntryEmployeeId(entry.employeeId);
    setEntryDate(entry.date);
    setEntryHours(String(entry.hours));
    setModalVisible(true);
  }

  async function handleSave() {
    try {
      const data = {
        employeeId: entryEmployeeId,
        date: entryDate,
        hours: parseFloat(entryHours),
      };

      if (editingEntry) {
        await api.timeEntries.update(editingEntry.id, data);
      } else {
        await api.timeEntries.create(data);
      }

      setModalVisible(false);
      fetchData();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save time entry");
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.timeEntries.delete(id);
      fetchData();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to delete time entry");
    }
  }

  if (error && entries.length === 0) return <ErrorMessage message={error} onRetry={fetchData} />;

  const employeeMap = Object.fromEntries(
    employees.map((e) => [e.id, e]),
  );

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        <Pressable
          style={[
            styles.filterChip,
            !selectedEmployeeId && styles.filterChipActive,
          ]}
          onPress={() => setSelectedEmployeeId(null)}
        >
          <Text
            style={[
              styles.filterChipText,
              !selectedEmployeeId && styles.filterChipTextActive,
            ]}
          >
            All
          </Text>
        </Pressable>
        {employees.map((emp) => (
          <Pressable
            key={emp.id}
            style={[
              styles.filterChip,
              selectedEmployeeId === emp.id && styles.filterChipActive,
            ]}
            onPress={() => setSelectedEmployeeId(emp.id)}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedEmployeeId === emp.id && styles.filterChipTextActive,
              ]}
            >
              {emp.firstName}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const emp = employeeMap[item.employeeId];
          return (
            <View style={styles.card}>
              <View style={styles.cardBody}>
                <Text style={styles.employeeName}>
                  {emp ? `${emp.firstName} ${emp.lastName}` : "Unknown"}
                </Text>
                <Text style={styles.date}>
                  {formatDisplayDate(item.date)}
                </Text>
                <Text style={styles.hours}>{item.hours}h</Text>
              </View>
              <View style={styles.cardActions}>
                <Pressable
                  style={styles.editButton}
                  onPress={() => openEdit(item)}
                >
                  <Text style={styles.buttonText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => handleDelete(item.id)}
                >
                  <Text style={styles.buttonText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />

      <Pressable style={styles.fab} onPress={openCreate}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>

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
              {editingEntry ? "Edit Time Entry" : "New Time Entry"}
            </Text>
            <Field
              label="Date"
              value={entryDate}
              onChangeText={setEntryDate}
              placeholder="YYYY-MM-DD"
            />
            <Field
              label="Hours"
              value={entryHours}
              onChangeText={setEntryHours}
              keyboardType="numeric"
              placeholder="0.25 - 24"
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
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  filterChipActive: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  filterChipText: {
    fontSize: 13,
    color: "#374151",
  },
  filterChipTextActive: {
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
  cardBody: {
    flex: 1,
  },
  employeeName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },
  date: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 2,
  },
  hours: {
    fontSize: 13,
    color: "#2563eb",
    fontWeight: "700",
    marginTop: 2,
  },
  cardActions: {
    flexDirection: "row",
    gap: 8,
  },
  editButton: {
    backgroundColor: "#2563eb",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  deleteButton: {
    backgroundColor: "#dc2626",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#2563eb",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 6,
  },
  fabText: {
    color: "#fff",
    fontSize: 28,
    lineHeight: 30,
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
