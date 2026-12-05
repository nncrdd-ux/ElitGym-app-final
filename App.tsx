import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './src/Navigation/types';
import HomeScreen from './src/Features/HomeScreen/HomeScreen';
import MuscleSelectionScreen from './src/Features/Exercicios/MuscleSelectionScreen';
import ExerciciosList from './src/Features/Exercicios/ExerciciosList';
import DetalheExercicio from './src/Features/Exercicios/DetalheExercicio';
import ProfileScreen from './src/Features/Profile/ProfileScreen';
import RotinasList from './src/Features/Rotinas/RotinasList';
import Perfil from './src/Features/Profile/Perfil';
import SettingsScreen from './src/Features/Settings/SettingsScreen';
import DetalheRotina from './src/Features/Rotinas/DetalheRotina';
import {listaRotinasGeral} from './src/Features/Rotinas/Rotinas';
import { useEffect, useState } from 'react';
import PlanoTreinoScreen from './src/Features/PlanoTreinoScreen/PlanoTreinoScreen';
import HidratationScreen from './src/Features/Hidratation/HidratationScreen';
import { supabase } from './src/services/supabase';
import { Session } from '@supabase/supabase-js';
import LoginScreen from './src/Features/Profile/LoginScreen';
import AsyncStorage from '@react-native-async-storage/async-storage';


const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [rotinas, setRotinas] = useState(listaRotinasGeral);
  const [darkmode, setDarkmode] = useState(true);
  const [historicoTreinos, setHistoricoTreinos] = useState<any[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [aVerificarSessao, setAVerificarSessao] = useState(true);
  const [rotaInicialAutenticada, setRotaInicialAutenticada] = useState<'HomeScreen' | 'Perfil'>('HomeScreen');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAVerificarSessao(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
  if (session) {
    const ehNovo = await AsyncStorage.getItem('novo_registo');
    if (ehNovo === 'true') {
      await AsyncStorage.removeItem('novo_registo');
      setRotaInicialAutenticada('Perfil');
    } else {
      setRotaInicialAutenticada('HomeScreen');
    }
  }
  setSession(session);
});

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const [dadosCarregados, setDadosCarregados] = useState(false);

  // 1. CARREGAR ROTINAS E HISTÓRICO DO SUPABASE QUANDO HÁ SESSÃO
  useEffect(() => {
    const carregarDadosNuvem = async () => {
      if (!session?.user) {
        setRotinas(listaRotinasGeral);
        setHistoricoTreinos([]);
        setDadosCarregados(false);
        return;
      }

      const userId = session.user.id;

      // Buscar Rotinas guardadas do utilizador
      const { data: rotinasDB } = await supabase
        .from('rotinas')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (rotinasDB && rotinasDB.length > 0) {
        setRotinas(
          rotinasDB.map((r: any) => ({
            id: r.id,
            titulo: r.titulo,
            exercicios: r.exercicios || [],
            selecionada: r.selecionada || false,
          }))
        );
      } else {
        // Primeira entrada na conta: guarda as rotinas iniciais no Supabase
        const iniciais = listaRotinasGeral.map((r: any) => ({
          user_id: userId,
          titulo: r.titulo,
          exercicios: r.exercicios || [],
          selecionada: r.selecionada || false,
        }));

        const { data: inseridas } = await supabase
          .from('rotinas')
          .insert(iniciais)
          .select();

        if (inseridas) {
          setRotinas(
            inseridas.map((r: any) => ({
              id: r.id,
              titulo: r.titulo,
              exercicios: r.exercicios || [],
              selecionada: r.selecionada || false,
            }))
          );
        }
      }

      // Buscar Histórico de Treinos do utilizador
      const { data: historicoDB } = await supabase
        .from('historico_treinos')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (historicoDB) {
        setHistoricoTreinos(
          historicoDB.map((h: any) => ({
            id: h.id,
            titulo: h.titulo,
            duracaoSegundos: h.duracao_segundos,
            duracaoTexto: h.duracao_texto,
            exerciciosFeitos: h.exercicios_feitos,
            totalExercicios: h.total_exercicios,
            musculosPrincipais: h.musculos_principais || [],
            musculosSecundarios: h.musculos_secundarios || [],
            data: h.data_texto,
          }))
        );
      }

      setDadosCarregados(true);
    };

    carregarDadosNuvem();
  }, [session]);

  // 2. GRAVAR AUTOMATICAMENTE QUALQUER ALTERAÇÃO ÀS ROTINAS NO SUPABASE
  useEffect(() => {
    if (!session?.user || !dadosCarregados) return;

    const sincronizarRotinas = async () => {
      const userId = session.user.id;

      await supabase.from('rotinas').delete().eq('user_id', userId);

      if (rotinas.length > 0) {
        const paraGravar = rotinas.map((r: any) => ({
          user_id: userId,
          titulo: r.titulo,
          exercicios: r.exercicios || [],
          selecionada: r.selecionada || false,
        }));
        await supabase.from('rotinas').insert(paraGravar);
      }
    };

    const timer = setTimeout(() => {
      sincronizarRotinas();
    }, 600);

    return () => clearTimeout(timer);
  }, [rotinas, session, dadosCarregados]);

  if (aVerificarSessao) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#45c7cc" />
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      <StatusBar style={darkmode ? 'light': 'dark'} />

      <NavigationContainer>
        <Stack.Navigator
  initialRouteName={session ? rotaInicialAutenticada : 'LoginScreen'}
  screenOptions={{ headerShown: false }}
>
          {!session ? (
            <>
              <Stack.Screen name="LoginScreen">
                {(props) => <LoginScreen {...props} darkmode={darkmode} />}
              </Stack.Screen>
              <Stack.Screen name="ProfileScreen">
                {(props) => <ProfileScreen {...props} darkmode={darkmode} />}
              </Stack.Screen>
            </>
          ) : (
            <>
          
          <Stack.Screen 
            name="HomeScreen" 
            >
            {(props) => (
              <HomeScreen
              {...props}
              darkmode={darkmode}
              />
            )}
            
          </Stack.Screen>
          
          <Stack.Screen 
            name="MuscleSelectionScreen"
           >
            {(props) => (
              <MuscleSelectionScreen
              {...props}
              darkmode={darkmode}
              />
            )}
            
          </Stack.Screen>

          <Stack.Screen 
            name="ExerciciosList"
            >
              {(props) => (
              <ExerciciosList 
              {...props} 
              rotinas={rotinas} 
              setRotinas={setRotinas}
              darkmode={darkmode} 
              />
            )}
          </Stack.Screen>

          <Stack.Screen 
            name="DetalheExercicio"
           >
              {(props) => (
              <DetalheExercicio 
              {...props} 
              rotinas={rotinas} 
              setRotinas={setRotinas}
              darkmode={darkmode}
              />
            )}
          </Stack.Screen>
          <Stack.Screen 
            name="ProfileScreen"
            >
            {(props) => (
              <ProfileScreen
              {...props}
              darkmode={darkmode}
              />
            )}
            
          </Stack.Screen>
          <Stack.Screen
          name="RotinasList"
          >
            {(props) => (
              <RotinasList 
                {...props} 
                rotinas={rotinas} 
                setRotinas={setRotinas}
                darkmode={darkmode}
              />
          )}
          </Stack.Screen>
          <Stack.Screen 
            name="Perfil"
            >
            {(props) => (
              <Perfil
              {...props}
                rotinas={rotinas}
                historicoTreinos={historicoTreinos}
                darkmode={darkmode}
              />
            )}
            
          </Stack.Screen>

          <Stack.Screen
          name="SettingsScreen"
          >
            {(props) => (
              <SettingsScreen
              {...props}
              darkmode={darkmode}
              setDarkmode={setDarkmode}
              />
            )}
            
          </Stack.Screen>
          <Stack.Screen
          name="DetalheRotina"
          >
            {(props) => (
              <DetalheRotina 
                {...props} 
                rotinas={rotinas} 
                setRotinas={setRotinas}
                setHistoricoTreinos={setHistoricoTreinos}
                darkmode={darkmode} 
              />
          )}
          </Stack.Screen>
          <Stack.Screen 
          name="PlanoTreinoScreen"
          >
            {(props) => (
              <PlanoTreinoScreen 
                {...props} 
                rotinas={rotinas}
                setRotinas={setRotinas}
                historicoTreinos={historicoTreinos}
                darkmode={darkmode} 
              />
        )}
          </Stack.Screen>
          <Stack.Screen 
            name="HidratationScreen"
            >
            {(props) => (
              <HidratationScreen
              {...props}
              darkmode={darkmode}
              />
            )}
            
          </Stack.Screen>
                      </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
