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
import { useT, useLocale } from "../i18n/context";

export function WeeklySummaryScreen() {
  const t = useT();
  const { locale } = useLocale();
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
        e instanceof Error ? e.message : t.summary.errorLoad,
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
        e instanceof Error ? e.message : t.summary.errorApprove;
      Alert.alert(t.common.error, message);
    }
  }

  async function handleReject(employeeId: string) {
    try {
      await api.approvals.reject({ employeeId, weekStart });
      fetchSummaries();
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : t.summary.errorReject;
      Alert.alert(t.common.error, message);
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
            {formatDisplayWeek(weekStart, locale)}
          </Text>
          <Pressable onPress={() => setWeekStart(getWeekStart())} style={styles.thisWeekButton}>
            <Text style={styles.thisWeekText}>{t.summary.thisWeek}</Text>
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
                ]}
              >
                <Text style={styles.statusText}>
                  {item.approvalStatus === "APPROVED"
                    ? t.summary.approved
                    : item.approvalStatus === "REJECTED"
                      ? t.summary.rejected
                      : item.approvalStatus === "PENDING"
                        ? t.summary.pending
                        : t.summary.none}
                </Text>
              </View>
            </View>

            <View style={styles.stats}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{item.totalHours}h</Text>
                <Text style={styles.statLabel}>{item.regularHours}h / {item.overtimeHours}h</Text>
              </View>
              <Text style={styles.pay}>{formatCurrency(item.totalPay)}</Text>
            </View>

            {item.approvalStatus !== "APPROVED" && (
              <View style={styles.actions}>
                <Pressable
                  style={styles.approveButton}
                  onPress={() => handleApprove(item.employeeId)}
                >
                  <Text style={styles.approveText}>{t.summary.approve}</Text>
                </Pressable>
                <Pressable
                  style={styles.rejectButton}
                  onPress={() => handleReject(item.employeeId)}
                >
                  <Text style={styles.rejectText}>{t.summary.reject}</Text>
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
    marginBottom: 8,
  },
  name: {
    fontSize: 17,
    fontWeight: "600",
    color: "#111827",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: "#f3f4f6",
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
  statusText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#374151",
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 12,
  },
  stat: {},
  statValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  statLabel: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 2,
  },
  pay: {
    fontSize: 18,
    fontWeight: "700",
    color: "#059669",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
    paddingTop: 12,
  },
  approveButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#059669",
    alignItems: "center",
  },
  approveText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#fff",
  },
  rejectButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#dc2626",
    alignItems: "center",
  },
  rejectText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#fff",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.6)",
  },
});
