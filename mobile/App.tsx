import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import UploadScreen from './src/screens/UploadScreen';
import ProductsScreen from './src/screens/ProductsScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import { Icon } from './src/components';

const Tab = createBottomTabNavigator();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <NavigationContainer>
          <StatusBar style="auto" />
          <Tab.Navigator
            screenOptions={({ route }) => ({
              tabBarIcon: ({ color }) => {
                let iconName = 'upload';

                if (route.name === 'Upload') {
                  iconName = 'cloud-upload';
                } else if (route.name === 'Products') {
                  iconName = 'cube';
                } else {
                  iconName = 'history';
                }

                return <Icon name={iconName} size={24} color={color} />;
              },
              tabBarActiveTintColor: '#2563eb',
              tabBarInactiveTintColor: '#9ca3af',
              tabBarStyle: {
                backgroundColor: '#ffffff',
                borderTopColor: '#e5e7eb',
                paddingVertical: 6,
                height: 64,
              },
              tabBarLabelStyle: {
                fontWeight: '600',
                fontSize: 12,
              },
              headerStyle: {
                backgroundColor: '#2563eb',
              },
              headerTintColor: '#fff',
              headerTitleStyle: {
                fontWeight: '700',
                fontSize: 18,
              },
              sceneContainerStyle: {
                backgroundColor: '#f8fafc',
              },
            })}
          >
            <Tab.Screen 
              name="Upload" 
              component={UploadScreen}
              options={{ title: 'Upload CSV' }}
            />
            <Tab.Screen 
              name="Products" 
              component={ProductsScreen}
              options={{ title: 'Products' }}
            />
            <Tab.Screen 
              name="History" 
              component={HistoryScreen}
              options={{ title: 'History' }}
            />
          </Tab.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
