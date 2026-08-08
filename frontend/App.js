import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StyleSheet, Text, View, TextInput, Button, Alert } from 'react-native';
import axios from 'axios';

// MVP: We'll assume the backend runs locally on port 3000
const API_URL = 'http://127.0.0.1:3000/api';

const Stack = createStackNavigator();

function AuthScreen({ navigation, route }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('viewer'); // 'model' or 'viewer'

  const { setUser } = route.params;

  const handleAuth = async () => {
    try {
      if (isLogin) {
        const res = await axios.post(`${API_URL}/auth/login`, { username, password });
        setUser(res.data.user);
      } else {
        const res = await axios.post(`${API_URL}/auth/register`, { username, password, role });
        // After register, you might want to log them in automatically or just set the user for MVP
        setUser({ id: res.data.id, username: res.data.username, role: res.data.role });
      }
    } catch (error) {
      Alert.alert('Error', error.response?.data?.error || 'Authentication failed');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{isLogin ? 'Login' : 'Register'}</Text>

      <TextInput
        style={styles.input}
        placeholder="Username"
        value={username}
        onChangeText={setUsername}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {!isLogin && (
        <View style={styles.roleContainer}>
          <Button
            title="I am a Viewer"
            color={role === 'viewer' ? 'blue' : 'gray'}
            onPress={() => setRole('viewer')}
          />
          <Button
            title="I am a Model"
            color={role === 'model' ? 'blue' : 'gray'}
            onPress={() => setRole('model')}
          />
        </View>
      )}

      <Button title={isLogin ? 'Login' : 'Register'} onPress={handleAuth} />

      <Button
        title={`Switch to ${isLogin ? 'Register' : 'Login'}`}
        onPress={() => setIsLogin(!isLogin)}
        color="gray"
      />
    </View>
  );
}

function DashboardScreen({ route, navigation }) {
  const { user } = route.params;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome, {user.username}!</Text>
      <Text>Role: {user.role}</Text>

      {user.role === 'model' ? (
        <View style={styles.card}>
          <Text>Start a live stream and wait for viewers.</Text>
          <Button title="Go Live" onPress={() => navigation.navigate('LiveStream', { user })} />
        </View>
      ) : (
        <View style={styles.card}>
          <Text>Find a model to watch and tip.</Text>
          <Button title="Watch Stream" onPress={() => navigation.navigate('LiveStream', { user })} />
        </View>
      )}
    </View>
  );
}

function LiveStreamScreen({ route }) {
  const { user } = route.params;
  const [tipAmount, setTipAmount] = useState('5');

  // Hardcoding modelId for MVP assuming viewer is tipping model 1
  const handleTip = async () => {
    try {
      await axios.post(`${API_URL}/tips`, {
        viewerId: user.id,
        modelId: 1, // MVP hardcode
        amount: parseFloat(tipAmount)
      });
      Alert.alert('Success', `Tipped $${tipAmount}!`);
    } catch (e) {
      Alert.alert('Error', 'Failed to tip');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Live Stream</Text>

      <View style={styles.videoPlaceholder}>
        <Text style={{color: 'white'}}>Live Video View (WebRTC Placeholder)</Text>
      </View>

      {user.role === 'viewer' && (
        <View style={styles.tipContainer}>
          <TextInput
            style={styles.input}
            placeholder="Amount"
            keyboardType="numeric"
            value={tipAmount}
            onChangeText={setTipAmount}
          />
          <Button title="Send Tip" onPress={handleTip} color="green" />
        </View>
      )}
    </View>
  );
}

export default function App() {
  const [user, setUser] = useState(null);

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!user ? (
          <Stack.Screen
            name="Auth"
            component={AuthScreen}
            initialParams={{ setUser }}
            options={{ title: 'Sign In' }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Dashboard"
              component={DashboardScreen}
              initialParams={{ user }}
              options={{ title: 'Dashboard' }}
            />
            <Stack.Screen
              name="LiveStream"
              component={LiveStreamScreen}
              options={{ title: 'Live Stream' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginBottom: 10,
    borderRadius: 5,
  },
  roleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  card: {
    padding: 20,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    alignItems: 'center',
  },
  videoPlaceholder: {
    height: 300,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderRadius: 8,
  },
  tipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  }
});
