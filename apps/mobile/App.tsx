import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Text } from "react-native";
import { EmployeesScreen } from "./src/screens/EmployeesScreen";
import { TimeEntriesScreen } from "./src/screens/TimeEntriesScreen";
import { WeeklySummaryScreen } from "./src/screens/WeeklySummaryScreen";

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Tab.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: "#2563eb" },
          headerTintColor: "#fff",
          tabBarActiveTintColor: "#2563eb",
        }}
      >
        <Tab.Screen
          name="Employees"
          component={EmployeesScreen}
          options={{
            tabBarIcon: () => <Text>👤</Text>,
          }}
        />
        <Tab.Screen
          name="TimeEntries"
          component={TimeEntriesScreen}
          options={{
            title: "Time Entries",
            tabBarIcon: () => <Text>⏱</Text>,
          }}
        />
        <Tab.Screen
          name="WeeklySummary"
          component={WeeklySummaryScreen}
          options={{
            title: "Summary",
            tabBarIcon: () => <Text>📊</Text>,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
