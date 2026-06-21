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
import { getErrorMessage } from "../utils/error";
import type { ApiWeeklySummary } from "../types/api";
import type { ApprovalStatus } from "@mini-timesheets/shared/types";
import { getWeekStart, formatDisplayWeek } from "../utils/dates";
import { formatCurrency } from "../utils/money";
import { useT, useLocale } from "../i18n/context";

function getStatusInfo(
  status: ApprovalStatus | null,
  labels: { approved: string; rejected: string; pending: string }
) {
  const style =
    status === "APPROVED"
      ? styles.statusApproved
      : status === "REJECTED"
        ? styles.statusRejected
        : styles.statusPending;
  const label =
    status === "APPROVED"
      ? labels.approved
      : status === "REJECTED"
        ? labels.rejected
        : labels.pending;
  return { badgeStyle: style, label };
}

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
      setError(getErrorMessage(e, t.summary.errorLoad));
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

  function shiftWeek(delta: number) {
    const parts = weekStart.split("-");
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() + delta);
    setWeekStart(getWeekStart(d));
  }

  async function handleApproval(employeeId: string, action: "approve" | "reject") {
    try {
      await api.approvals[action]({ employeeId, weekStart });
      fetchSummaries();
    } catch (e: unknown) {
      Alert.alert(
        t.common.error,
        getErrorMessage(e, action === "approve" ? t.summary.errorApprove : t.summary.errorReject),
      );
    }
  }

  if (error && summaries.length === 0) return <ErrorMessage message={error} onRetry={fetchSummaries} />;

  return (
    <View style={styles.container}>
      <View style={styles.weekNav}>
        <Pressable onPress={() => shiftWeek(-7)}>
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
        <Pressable onPress={() => shiftWeek(7)} disabled={weekStart >= getWeekStart()}>
          <Text style={[styles.navArrow, weekStart >= getWeekStart() && styles.navArrowDisabled]}>{">"}</Text>
        </Pressable>
      </View>

      <FlatList
        data={summaries}
        keyExtractor={(item) => item.employeeId}
        renderItem={({ item }) => (
          <SummaryCard
            summary={item}
            onApprove={(id) => handleApproval(id, "approve")}
            onReject={(id) => handleApproval(id, "reject")}
          />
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

function SummaryCard({
  summary,
  onApprove,
  onReject,
}: {
  summary: ApiWeeklySummary;
  onApprove: (employeeId: string) => void;
  onReject: (employeeId: string) => void;
}) {
  const t = useT();
  const isInactive = summary.status === "INACTIVE";
  const isApproved = summary.approvalStatus === "APPROVED";
  const isRejected = summary.approvalStatus === "REJECTED";
  const statusInfo = getStatusInfo(summary.approvalStatus, t.summary);

  return (
    <View style={[styles.card, isInactive && styles.cardInactive]}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.name}>
            {summary.firstName} {summary.lastName}
          </Text>
          <Text style={styles.rate}>${summary.hourlyRate.toFixed(2)}/hr</Text>
        </View>
        {!isInactive && (
          <View style={[styles.statusBadge, statusInfo.badgeStyle]}>
            <Text style={styles.statusText}>{statusInfo.label}</Text>
          </View>
        )}
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{summary.totalHours.toFixed(1)}h</Text>
          <Text style={styles.statLabel}>
            {summary.regularHours.toFixed(1)}h regular
            {summary.overtimeHours > 0
              ? ` + ${summary.overtimeHours.toFixed(1)}h OT`
              : ""}
          </Text>
        </View>
        <Text style={styles.pay}>{formatCurrency(summary.totalPay)}</Text>
      </View>

      {!isInactive && (
        <View style={styles.actions}>
          <Pressable
            style={[
              styles.actionButton,
              isApproved ? styles.approveButtonMuted : styles.approveButton,
            ]}
            onPress={() => {
              if (!isApproved) onApprove(summary.employeeId);
            }}
          >
            <Text style={[
              styles.actionText,
              styles.approveText,
            ]}>
              {t.summary.approve}
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.actionButton,
              isRejected ? styles.rejectButtonDisabled : styles.rejectButton
            ]}
            onPress={() => {
              if (isRejected) return;
              onReject(summary.employeeId);
            }}
          >
            <Text style={[
              styles.actionText,
              styles.rejectText,
            ]}>
              {t.summary.reject}
            </Text>
          </Pressable>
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
  cardInactive: {
    borderLeftWidth: 3,
    borderLeftColor: "rgba(220, 38, 38, 0.2)",
    backgroundColor: "rgba(220, 38, 38, 0.03)",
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
  rate: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 2,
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
  actionButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  actionText: {
    fontSize: 14,
    fontWeight: "700",
  },
  approveButton: {
    backgroundColor: "#059669",
  },
  approveButtonMuted: {
    backgroundColor: "#3d7a5a64",
  },
  approveText: {
    color: "#fff",
  },
  rejectButton: {
    backgroundColor: "#dc2626",
  },
  rejectButtonDisabled: {
    backgroundColor: "#f2b2b2",
  },
  rejectText: {
    color: "#fff",
  },
  actionButtonMuted: {
    backgroundColor: "#6b7280",
  },
  actionTextMuted: {
    color: "#9ca3af",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.6)",
  },
});
