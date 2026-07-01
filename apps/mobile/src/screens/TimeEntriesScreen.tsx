import { useCallback, useLayoutEffect, useState } from "react";
import { colors } from "../theme/colors";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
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
import type { ApiApproval, ApiEmployee, ApiTimeEntry } from "../types/api";
import { formatDisplayDate, getToday, getWeekStart } from "../utils/dates";
import { useT, useLocale } from "../i18n/context";

export function TimeEntriesScreen() {
  const t = useT();
  const { locale } = useLocale();
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [entries, setEntries] = useState<ApiTimeEntry[]>([]);
  const [approvals, setApprovals] = useState<ApiApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ApiTimeEntry | null>(null);
  const [entryEmployeeId, setEntryEmployeeId] = useState("");
  const [entryDate, setEntryDate] = useState("");
  const [entryHours, setEntryHours] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [errors, setErrors] = useState<{
    employee?: string;
    date?: string;
    hours?: string;
  }>({});
  const [search, setSearch] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const employeeMap = Object.fromEntries(
    employees.map((e) => [e.id, e]),
  );

  const filtered = entries.filter((entry) => {
    if (!employeeMap[entry.employeeId]) return false;
    if (selectedEmployeeId && entry.employeeId !== selectedEmployeeId) return false;
    if (search) {
      const emp = employeeMap[entry.employeeId];
      const name = emp
        ? `${emp.firstName} ${emp.lastName}`.toLowerCase()
        : "";
      if (!name.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  const approvedKeys = new Set(
    approvals
      .filter((a) => a.status === "APPROVED")
      .map((a) => `${a.employeeId}:${a.weekStart}`),
  );

  function isWeekApproved(employeeId: string, date: string) {
    const parts = date.split("-");
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const weekStart = getWeekStart(d);
    return approvedKeys.has(`${employeeId}:${weekStart}`);
  }

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const [empData, entryData, approvalData] = await Promise.all([
        api.employees.list(),
        api.timeEntries.list(),
        api.approvals.list(),
      ]);
      setEmployees(empData);
      setEntries(entryData);
      setApprovals(approvalData);
    } catch (e: unknown) {
      setError(getErrorMessage(e, t.timeEntry.errorLoad));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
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
    setEditingEntry(null);
    setEntryEmployeeId("");
    setEmployeeSearch("");
    setEntryDate(getToday());
    setEntryHours("");
    clearForm();
    setModalVisible(true);
  }

  function openEdit(entry: ApiTimeEntry) {
    setEditingEntry(entry);
    setEntryEmployeeId(entry.employeeId);
    setEntryDate(entry.date);
    setEntryHours(String(entry.hours));
    const emp = employeeMap[entry.employeeId];
    setEmployeeSearch(emp ? `${emp.firstName} ${emp.lastName}` : "");
    clearForm();
    setModalVisible(true);
  }

  function validate(): boolean {
    const newErrors: typeof errors = {};

    if (!entryEmployeeId) {
      newErrors.employee = t.timeEntry.validateEmployee;
    }

    if (!entryDate) {
      newErrors.date = t.timeEntry.validateDate;
    } else {
      const parts = entryDate.split("-");
      const entry = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2]),
      );
      const today = new Date();
      entry.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      if (entry > today) {
        newErrors.date = t.timeEntry.validateDateFuture;
      }
    }

    const hours = parseFloat(entryHours);
    if (!entryHours || isNaN(hours)) {
      newErrors.hours = t.timeEntry.validateHours;
    } else if (hours < 0.25 || hours > 24) {
      newErrors.hours = t.timeEntry.validateHoursRange;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function clearForm() {
    setErrors({});
  }

  async function handleSave() {
    if (!validate()) return;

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
      clearForm();
      fetchData();
    } catch (e: unknown) {
      Alert.alert(t.common.error, getErrorMessage(e, t.timeEntry.errorSave));
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.timeEntries.delete(id);
      fetchData();
    } catch (e: unknown) {
      Alert.alert(t.common.error, getErrorMessage(e, t.timeEntry.errorDelete));
    }
  }

  if (error && entries.length === 0) return <ErrorMessage message={error} onRetry={fetchData} />;

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder={t.timeEntry.searchPlaceholder}
          placeholderTextColor={colors.textDisabled}
          value={search}
          onChangeText={setSearch}
        />
          <Pressable
            style={styles.chevronButton}
            onPress={() => setDropdownOpen((v) => !v)}
          >
            <Text style={styles.chevronIcon}>
              {dropdownOpen ? "▲" : "▼"}
            </Text>
          </Pressable>
          <Pressable
            style={styles.allButton}
            onPress={() => {
              setSelectedEmployeeId(null);
              setSearch("");
            }}
          >
            <Text style={styles.allButtonText}>{t.common.all}</Text>
          </Pressable>
        </View>

      {dropdownOpen && (
        <Pressable
          style={styles.dropdownBackdrop}
          onPress={() => setDropdownOpen(false)}
        >
          <View style={styles.dropdown}>
            <ScrollView>
              {employees.map((emp) => {
                const name = `${emp.firstName} ${emp.lastName}`;
                return (
              <Pressable
                key={emp.id}
                style={[
                  styles.dropdownItem,
                  selectedEmployeeId === emp.id && styles.dropdownItemSelected,
                ]}
                onPress={() => {
                  if (selectedEmployeeId === emp.id) {
                    setSelectedEmployeeId(null);
                    setSearch("");
                  } else {
                    setSelectedEmployeeId(emp.id);
                    setSearch(name);
                  }
                  setDropdownOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.dropdownItemText,
                    selectedEmployeeId === emp.id &&
                      styles.dropdownItemTextSelected,
                  ]}
                >
                  {name}
                </Text>
              </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const emp = employeeMap[item.employeeId];
          const approved = isWeekApproved(item.employeeId, item.date);
          return (
            <View style={styles.card}>
              <View style={styles.cardBody}>
                <Text style={styles.employeeName}>
                  {emp ? `${emp.firstName} ${emp.lastName}` : "Unknown"}
                </Text>
                <Text style={styles.date}>
                  {formatDisplayDate(item.date, locale)}
                </Text>
                <Text style={styles.hours}>{item.hours}h</Text>
              </View>
              <View style={styles.cardActions}>
                {!approved && (
                  <Pressable
                    style={styles.iconButton}
                    onPress={() => openEdit(item)}
                  >
                    <Ionicons name="create-outline" size={18} color={colors.textTertiary} />
                  </Pressable>
                )}
                {!approved && (
                  <Pressable
                    style={styles.iconButton}
                    onPress={() => handleDelete(item.id)}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.textTertiary} />
                  </Pressable>
                )}
              </View>
            </View>
          );
        }}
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
        onRequestClose={() => {
          setModalVisible(false);
          clearForm();
        }}
      >
        <Pressable style={styles.modalOverlay} onPress={() => { setModalVisible(false); clearForm(); }}>
          <Pressable onPress={() => {}}>
            <View style={styles.modalContent}>
              <ScrollView>
                <Text style={styles.modalTitle}>
                  {editingEntry ? t.timeEntry.edit : t.timeEntry.add}
                </Text>
                <Text style={styles.fieldLabel}>{t.timeEntry.employee}</Text>
                <View style={styles.employeePickerContainer}>
                  <View style={styles.employeeFilterRow}>
                    <TextInput
                      style={styles.employeeFilterInput}
                      placeholder={t.timeEntry.searchEmployee}
                      value={employeeSearch}
                      onChangeText={setEmployeeSearch}
                    />
                    <Pressable
                      style={[styles.clearButton, employeeSearch === "" && styles.clearButtonHidden]}
                      onPress={() => {
                        setEmployeeSearch("");
                        setEntryEmployeeId("");
                      }}
                    >
                      <Ionicons name="close-circle" size={16} color={colors.textDisabled} />
                    </Pressable>
                  </View>
                  <ScrollView
                    style={styles.employeePicker}
                    showsVerticalScrollIndicator={true}
                    nestedScrollEnabled
                  >
                    {employees
                      .filter((emp) =>
                        `${emp.firstName} ${emp.lastName}`
                          .toLowerCase()
                          .includes(employeeSearch.toLowerCase()),
                      )
                      .map((emp) => (
                        <Pressable
                          key={emp.id}
                          style={[
                            styles.employeeRow,
                            entryEmployeeId === emp.id && styles.employeeRowSelected,
                          ]}
                          onPress={() => {
                            setEntryEmployeeId(emp.id);
                            setEmployeeSearch(`${emp.firstName} ${emp.lastName}`);
                          }}
                        >
                          <Text
                            style={[
                              styles.employeeRowText,
                              entryEmployeeId === emp.id &&
                                styles.employeeRowTextSelected,
                            ]}
                          >
                            {emp.firstName} {emp.lastName}
                          </Text>
                        </Pressable>
                      ))}
                  </ScrollView>
                </View>
                {errors.employee && (
                  <Text style={styles.fieldError}>{errors.employee}</Text>
                )}
                <Field
                  label={t.timeEntry.date}
                  value={entryDate}
                  onChangeText={setEntryDate}
                  placeholder={t.timeEntry.datePlaceholder}
                  error={errors.date}
                />
                <Field
                  label={t.timeEntry.hours}
                  value={entryHours}
                  onChangeText={(text) =>
                    setEntryHours(text.replace(/[^0-9.]/g, ""))
                  }
                  keyboardType="decimal-pad"
                  placeholder={t.timeEntry.hoursPlaceholder}
                  error={errors.hours}
                />
                <View style={styles.modalActions}>
                  <Pressable
                    style={styles.cancelButton}
                    onPress={() => {
                      setModalVisible(false);
                      clearForm();
                    }}
                  >
                    <Text style={styles.cancelText}>{t.common.cancel}</Text>
                  </Pressable>
                  <Pressable style={styles.saveButton} onPress={handleSave}>
                    <Text style={styles.saveText}>{t.common.save}</Text>
                  </Pressable>
                </View>
              </ScrollView>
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
  searchRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 8,
    alignItems: "center",
  },
  searchInput: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chevronButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    justifyContent: "center",
    alignItems: "center",
  },
  chevronIcon: {
    fontSize: 10,
    color: colors.textTertiary,
  },
  allButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    justifyContent: "center",
  },
  allButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  dropdownBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
  },
  dropdown: {
    marginHorizontal: 16,
    marginTop: 60,
    backgroundColor: colors.white,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
    maxHeight: 240,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
  },
  dropdownItemSelected: {
    backgroundColor: "#eff6ff",
  },
  dropdownItemText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  dropdownItemTextSelected: {
    color: colors.primary,
    fontWeight: "600",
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
  cardBody: {
    flex: 1,
  },
  employeeName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  date: {
    fontSize: 14,
    color: colors.textTertiary,
    marginTop: 2,
  },
  hours: {
    fontSize: 13,
    color: colors.primary,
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
    height: Dimensions.get("window").height * 0.66,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 8,
  },
  fieldError: {
    fontSize: 12,
    color: colors.danger,
    marginTop: -8,
    marginBottom: 16,
  },
  employeePickerContainer: {
    marginBottom: 16,
  },
  employeeFilterRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.white,
    marginBottom: 4,
  },
  employeeFilterInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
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
  employeePicker: {
    height: 140,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.white,
  },
  employeeRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderLight,
  },
  employeeRowSelected: {
    backgroundColor: colors.primary,
  },
  employeeRowText: {
    fontSize: 15,
    color: colors.text,
  },
  employeeRowTextSelected: {
    color: colors.white,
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
