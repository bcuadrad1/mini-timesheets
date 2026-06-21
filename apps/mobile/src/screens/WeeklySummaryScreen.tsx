import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { api } from "../api/client";
import { LoadingState } from "../components/LoadingState";
import { ErrorMessage } from "../components/ErrorMessage";
import type { ApiWeeklySummary } from "../types/api";
import { getWeekStart, formatDisplayWeek } from "../utils/dates";
import { formatCurrency } from "../utils/money";

export function WeeklySummaryScreen() {
  const [weekStart, setWeekStart] = useState(getWeekStart);
  const [summaries, setSummaries] = useState<ApiWeeklySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSummaries = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const data = await api.weeklySummary.get(weekStart);
      setSummaries(data);
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "Failed to load weekly summary",
      );
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useFocusEffect(
    useCallback(() => {
      fetchSummaries();
    }, [fetchSummaries])
  );

  if (summaries.length === 0 && loading) return <LoadingState />;

  function goPreviousWeek() {
    const parts = weekStart.split("-");
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() - 7);
    setWeekStart(getWeekStart(d));
  }

  function goNextWeek() {
    const parts = weekStart.split("-");
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() + 7);
    setWeekStart(getWeekStart(d));
  }

  async function handleApprove(employeeId: string) {
    try {
      await api.approvals.approve({ employeeId, weekStart });
      fetchSummaries();
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : "Failed to approve";
      Alert.alert("Error", message);
    }
  }

  async function handleReject(employeeId: string) {
    try {
      await api.approvals.reject({ employeeId, weekStart });
      fetchSummaries();
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : "Failed to reject";
      Alert.alert("Error", message);
    }
  }

  if (error && summaries.length === 0) return <ErrorMessage message={error} onRetry={fetchSummaries} />;

  return (
    <View style={styles.container}>
      <View style={styles.weekNav}>
        <Pressable onPress={goPreviousWeek}>
          <Text style={styles.navArrow}>{"<"}</Text>
        </Pressable>
        <View style={styles.weekCenter}>
          <Text style={styles.weekLabel}>
            {formatDisplayWeek(weekStart)}
          </Text>
          <Pressable onPress={() => setWeekStart(getWeekStart())} style={styles.thisWeekButton}>
            <Text style={styles.thisWeekText}>This Week</Text>
          </Pressable>
        </View>
        <Pressable onPress={goNextWeek} disabled={weekStart >= getWeekStart()}>
          <Text style={[styles.navArrow, weekStart >= getWeekStart() && styles.navArrowDisabled]}>{">"}</Text>
        </Pressable>
      </View>

      <FlatList
        data={summaries}
        keyExtractor={(item) => item.employeeId}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.name}>
                {item.firstName} {item.lastName}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  item.approvalStatus === "APPROVED" && styles.statusApproved,
                  item.approvalStatus === "REJECTED" && styles.statusRejected,
                  item.approvalStatus === "PENDING" && styles.statusPending,
                  !item.approvalStatus && styles.statusNone,
                ]}
              >
                <Text style={styles.statusText}>
                  {item.approvalStatus ?? "NONE"}
                </Text>
              </View>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>Hours</Text>
              <Text style={styles.value}>
                {item.totalHours.toFixed(1)} (
                {item.regularHours.toFixed(1)} regular
                {item.overtimeHours > 0
                  ? ` + ${item.overtimeHours.toFixed(1)} OT`
                  : ""}
                )
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>Pay</Text>
              <Text style={styles.value}>{formatCurrency(item.totalPay)}</Text>
            </View>

            {item.approvalStatus !== "APPROVED" && (
              <View style={styles.cardActions}>
                <Pressable
                  style={styles.rejectButton}
                  onPress={() => handleReject(item.employeeId)}
                >
                  <Text style={styles.rejectText}>Reject</Text>
                </Pressable>
                <Pressable
                  style={styles.approveButton}
                  onPress={() => handleApprove(item.employeeId)}
                >
                  <Text style={styles.approveText}>Approve</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      />

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  weekNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  navArrow: {
    fontSize: 22,
    fontWeight: "700",
    color: "#2563eb",
    paddingHorizontal: 8,
  },
  navArrowDisabled: {
    color: "#d1d5db",
  },
  weekCenter: {
    alignItems: "center",
    gap: 4,
  },
  weekLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
  },
  thisWeekButton: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "#2563eb",
  },
  thisWeekText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
  },
  card: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  name: {
    fontSize: 17,
    fontWeight: "600",
    color: "#111827",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusApproved: {
    backgroundColor: "#d1fae5",
  },
  statusRejected: {
    backgroundColor: "#fee2e2",
  },
  statusPending: {
    backgroundColor: "#fef3c7",
  },
  statusNone: {
    backgroundColor: "#f3f4f6",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#374151",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  label: {
    fontSize: 14,
    color: "#6b7280",
  },
  value: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
  },
  rejectButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#dc2626",
  },
  rejectText: {
    color: "#dc2626",
    fontSize: 13,
    fontWeight: "600",
  },
  approveButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#16a34a",
  },
  approveText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.6)",
  },
});
