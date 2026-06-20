import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ApiTimeEntry | null>(null);
  const [entryEmployeeId, setEntryEmployeeId] = useState("");
  const [entryDate, setEntryDate] = useState("");
  const [entryHours, setEntryHours] = useState("");
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);

  const employeeMap = Object.fromEntries(
    employees.map((e) => [e.id, e]),
  );

  const filtered = search
    ? entries.filter((entry) => {
        const emp = employeeMap[entry.employeeId];
        const name = emp
          ? `${emp.firstName} ${emp.lastName}`.toLowerCase()
          : "";
        return name.includes(search.toLowerCase());
      })
    : entries;

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const [empData, entryData] = await Promise.all([
        api.employees.list(),
        api.timeEntries.list(),
      ]);
      setEmployees(empData);
      setEntries(entryData);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  if (employees.length === 0 && loading) return <LoadingState />;

  function openCreate() {
    setEditingEntry(null);
    setEntryEmployeeId(employees[0]?.id ?? "");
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

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by employee name..."
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={setSearch}
        />
        <Pressable
          style={[
            styles.filterToggle,
            showAll && styles.filterToggleActive,
          ]}
          onPress={() => setShowAll((v) => !v)}
        >
          <Text
            style={[
              styles.filterToggleText,
              showAll && styles.filterToggleTextActive,
            ]}
          >
            All
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={showAll ? entries : filtered}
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
                  style={styles.iconButton}
                  onPress={() => openEdit(item)}
                >
                  <Text style={styles.iconText}>✎</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleDelete(item.id)}
                >
                  <Text style={styles.iconText}>✕</Text>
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
  searchRow: {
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
