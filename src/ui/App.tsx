import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SetupScreen from './SetupScreen';
import StatusScreen from './StatusScreen';
import { ErrorBoundary } from './ErrorBoundary';

export type RootStackParamList = {
  Setup: undefined;
  Status: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Setup">
          <Stack.Screen
            name="Setup"
            component={SetupScreen}
            options={{ title: 'Quasar Node — Setup' }}
          />
          <Stack.Screen
            name="Status"
            component={StatusScreen}
            options={{ title: 'Quasar Node — Status' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </ErrorBoundary>
  );
}
