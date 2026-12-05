import { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LogIn } from 'react-native-feather';
import Header from '../../Components/Header/Header';
import ActionFooter from '../../Components/Footer/ActionFooter';
import { getTheme } from '../../theme/theme';
import { supabase } from '../../services/supabase';

export default function LoginScreen({ darkmode }: any) {
  const theme = getTheme(darkmode);
  const navigation = useNavigation<any>();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [esconderPassword, setEsconderPassword] = useState(true);
  const [aCarregar, setACarregar] = useState(false);

  const fazerLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Campos em falta', 'Preenche o teu e-mail e password para entrar.');
      return;
    }

    setACarregar(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setACarregar(false);

    if (error) {
      Alert.alert('Erro ao entrar', 'E-mail ou password incorretos.');
    }
    // Se correr bem, o App.tsx deteta a sessão automaticamente e abre a HomeScreen!
  };

  return (
    <SafeAreaView style={theme.globalStyles.mainContainer}>
      <Header subtitulo="Bem-vindo de volta" />
      <KeyboardAvoidingView
        style={{ flex: 1, width: '100%' }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          <Text style={styles.label}>E-mail:</Text>
          <TextInput
            style={styles.input}
            placeholder="O teu e-mail"
            placeholderTextColor="#555555"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Password:</Text>
          <View style={styles.passwordBox}>
            <TextInput
              style={styles.passwordInput}
              placeholder="A tua password"
              placeholderTextColor="#555555"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={esconderPassword}
            />
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setEsconderPassword((prev) => !prev)}
            >
              <Image
                source={
                  esconderPassword
                    ? require('../../../assets/esconder_password.png')
                    : require('../../../assets/ver_password.png')
                }
                style={{
                  width: 40,
                  height: 40,
                  tintColor: esconderPassword ? '#555555' : '#45c7cc',
                }}
              />
            </TouchableOpacity>
          </View>

          {aCarregar && (
            <ActivityIndicator size="large" color="#45c7cc" style={{ marginTop: 16 }} />
          )}

          <TouchableOpacity
            style={styles.linkRegisto}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('ProfileScreen')}
          >
            <Text style={styles.textoLinkNormal}>
              Ainda não tens conta?{' '}
              <Text style={styles.textoLinkDestaque}>Criar Perfil de Elite</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <ActionFooter
        actionColor="#45c7cc"
        actionText={aCarregar ? 'A entrar...' : 'Entrar'}
        Icon={LogIn}
        onActionPress={fazerLogin}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  label: { color: '#aaaaaa', fontSize: 14, marginBottom: 8, marginTop: 4 },
  input: {
    backgroundColor: '#1c1c1e',
    color: '#ffffff',
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2c2c2e',
  },
  passwordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2c2c2e',
    paddingRight: 14,
    marginBottom: 12,
  },
  passwordInput: {
    flex: 1,
    color: '#ffffff',
    padding: 14,
    fontSize: 16,
  },
  linkRegisto: {
    marginTop: 24,
    alignItems: 'center',
  },
  textoLinkNormal: {
    color: '#888888',
    fontSize: 14,
  },
  textoLinkDestaque: {
    color: '#45c7cc',
    fontWeight: 'bold',
  },
});
