import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import BoardScreen from './src/screens/BoardScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <BoardScreen />
    </SafeAreaProvider>
  );
}
