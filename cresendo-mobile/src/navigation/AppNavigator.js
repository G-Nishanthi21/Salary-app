import React, { createContext, useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
  DrawerItemList,
  DrawerItem,
} from '@react-navigation/drawer';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import DashboardScreen from '../screens/DashboardScreen';
import SalaryScreen from '../screens/SalaryScreen';
import IncomeScreen from '../screens/IncomeScreen';
import ExpensesScreen from '../screens/ExpensesScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import LoansScreen from '../screens/LoansScreen';
import SavingsScreen from '../screens/SavingsScreen';
import ReportsScreen from '../screens/ReportsScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { colors } from '../styles/commonStyles';

export const AuthContext = createContext();

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

// Screens reachable from the side menu once the user is logged in.
const APP_SCREENS = [
  { name: 'Dashboard', component: DashboardScreen, title: 'Dashboard' },
  { name: 'Salary', component: SalaryScreen, title: 'Salary' },
  { name: 'Income', component: IncomeScreen, title: 'Other Income' },
  { name: 'Expenses', component: ExpensesScreen, title: 'Expenses' },
  { name: 'Loans', component: LoansScreen, title: 'Loans' },
  { name: 'Savings', component: SavingsScreen, title: 'Group Savings' },
  { name: 'Transactions', component: TransactionsScreen, title: 'Transactions' },
  { name: 'Reports', component: ReportsScreen, title: 'Reports' },
  { name: 'Notifications', component: NotificationsScreen, title: 'Notifications' },
  { name: 'Profile', component: ProfileScreen, title: 'Profile' },
  { name: 'Settings', component: SettingsScreen, title: 'Settings' },
];

function MenuContent(props) {
  const { signOut } = useContext(AuthContext);
  return (
    <DrawerContentScrollView {...props}>
      <View style={styles.brand}>
        <Text style={styles.brandName}>Cresendo</Text>
        <Text style={styles.brandTagline}>Track your money, manage your future</Text>
      </View>
      <DrawerItemList {...props} />
      <View style={styles.divider} />
      <DrawerItem label="Logout" labelStyle={styles.logout} onPress={signOut} />
    </DrawerContentScrollView>
  );
}

function AppDrawer() {
  return (
    <Drawer.Navigator
      initialRouteName="Dashboard"
      drawerContent={(props) => <MenuContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.card,
        headerTitleStyle: { fontWeight: '600' },
        drawerStyle: { backgroundColor: colors.card },
        drawerActiveBackgroundColor: colors.accent,
        drawerActiveTintColor: colors.primary,
        drawerInactiveTintColor: colors.muted,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {APP_SCREENS.map((screen) => (
        <Drawer.Screen
          key={screen.name}
          name={screen.name}
          component={screen.component}
          options={{ title: screen.title }}
        />
      ))}
    </Drawer.Navigator>
  );
}

export default function AppNavigator() {
  const [userToken, setUserToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const authContext = {
    signIn: async (token) => {
      await AsyncStorage.setItem('userToken', token);
      setUserToken(token);
    },
    signOut: async () => {
      await AsyncStorage.multiRemove(['userToken', 'userDetails', 'monthlyBudget']);
      setUserToken(null);
    },
    signUp: async (token) => {
      await AsyncStorage.setItem('userToken', token);
      setUserToken(token);
    },
  };

  useEffect(() => {
    const bootstrapAsync = async () => {
      let token = null;
      try {
        token = await AsyncStorage.getItem('userToken');
      } catch (e) {
        // ignore – treat as logged out
      }
      setUserToken(token);
      setIsLoading(false);
    };
    bootstrapAsync();
  }, []);

  if (isLoading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthContext.Provider value={authContext}>
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {userToken == null ? (
              <>
                <Stack.Screen name="Login" component={LoginScreen} />
                <Stack.Screen name="Register" component={RegisterScreen} />
              </>
            ) : (
              <Stack.Screen name="App" component={AppDrawer} />
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </AuthContext.Provider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  brand: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  brandName: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primary,
  },
  brandTagline: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.accent,
    marginVertical: 8,
    marginHorizontal: 16,
  },
  logout: {
    color: colors.error,
    fontWeight: '600',
  },
});
