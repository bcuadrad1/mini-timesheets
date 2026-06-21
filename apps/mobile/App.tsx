import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Text } from "react-native";
import { I18nProvider, useT, useLocale } from "./src/i18n/context";
import { setApiLocale } from "./src/api/client";
import { EmployeesScreen } from "./src/screens/EmployeesScreen";
import { TimeEntriesScreen } from "./src/screens/TimeEntriesScreen";
import { WeeklySummaryScreen } from "./src/screens/WeeklySummaryScreen";

const Tab = createBottomTabNavigator();

function AppContent() {
  const t = useT();
  const { locale } = useLocale();

  useEffect(() => {
    setApiLocale(locale);
  }, [locale]);

  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: "#2563eb",
        }}
      >
        <Tab.Screen
          name="Employees"
          component={EmployeesScreen}
          options={{
            title: t.employee.title,
            tabBarLabel: t.employee.title,
            tabBarIcon: () => <Text>👤</Text>,
          }}
        />
        <Tab.Screen
          name="TimeEntries"
          component={TimeEntriesScreen}
          options={{
            title: t.timeEntry.title,
            tabBarLabel: t.timeEntry.title,
            tabBarIcon: () => <Text>⏱</Text>,
          }}
        />
        <Tab.Screen
          name="WeeklySummary"
          component={WeeklySummaryScreen}
          options={{
            title: t.summary.title,
            tabBarLabel: t.summary.title,
            tabBarIcon: () => <Text>📊</Text>,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  );
}
