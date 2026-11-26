import { useEffect, useState } from 'react';
import { StyleSheet, View, Image, TouchableOpacity, Text, ScrollView, Dimensions, Alert } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../Navigation/types';
import Header from '../../Components/Header/Header';
import AppCardButton from '../../Components/AppCardButton/AppCardButton';
import ActionFooter from '../../Components/Footer/ActionFooter';
import { getTheme } from '../../theme/theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapaMuscular from '../../Components/MapaMuscular/MapaMuscular';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'MuscleSelectionScreen'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
let dicaJaMostrada = false;

export default function MuscleSelectionScreen({ navigation, route, darkmode }: any) {
  const rotinaParaEditarId = route?.params?.rotinaParaEditarId;
  const [musculoAceso, setMusculoAceso] = useState<string | null>(null);
  const [equipamentoAceso, setEquipamentoAceso] = useState<string | null>(null);
  const theme = getTheme(darkmode);

  const aoPressionarMusculo = (musculo: string) => {
    setMusculoAceso(prev => prev === musculo ? null : musculo);
  };
  const equipamento = [
  { imagem: require("../../../assets/barra.jpg"), label: "Barras" },
  { imagem: require("../../../assets/halteres.jpg"), label: "Halteres" },
  { imagem: require("../../../assets/maquinas.jpg"), label: "Máquinas" },
  { imagem: require("../../../assets/peso_corporal.png"), label: "Peso Corporal" },  
  ];
  const [paginaAtual, setPaginaAtual] = useState(0);
useEffect(() => {
  if (dicaJaMostrada) return; // Se já mostrou uma vez, não volta a abrir

  dicaJaMostrada = true;
  Alert.alert(
    "💡 Dica de Elite",
    "Podes selecionar os teus exercícios tocando nas zonas do corpo inteiro. \n\n👉 Se quiseres filtrar por tipo de Equipamento, basta deslizares (scroll) para o lado!",
    [{ text: "Entendido!" }]
  );
}, []);
  return (
  <SafeAreaView style={theme.globalStyles.mainContainer}>
      <Header subtitulo="Zonas de Treino" />
     <View style={{ flexDirection: 'row' }}>
        <ScrollView
          horizontal={true}
          showsHorizontalScrollIndicator={false}
          pagingEnabled={true}
          scrollEventThrottle={16}
          onScroll={(event) => {
            const posicaoX = event.nativeEvent.contentOffset.x;
            const indiceCalculado = Math.round(posicaoX / SCREEN_WIDTH);
            if (indiceCalculado !== paginaAtual) {
              setPaginaAtual(indiceCalculado);
            }
          }}
        >
          {/* MAPA DO CORPO */}
          <View style={[styles.mapaContainer, { width: SCREEN_WIDTH }]}>
            <Text style={styles.tituloInstrucao}>
              Escolhe o grupo muscular que queres treinar tocando no boneco:
            </Text>

            <View style={styles.mapaWrapper}>
              <MapaMuscular
                principais={musculoAceso ? [musculoAceso] : []}
                onSelectMusculo={(musculo) => aoPressionarMusculo(musculo)}
              />
            </View>
          </View>

          {/* EQUIPAMENTO */}
          <View style={[styles.equipamentoContainer, { width: SCREEN_WIDTH }]}>
            <Text style={styles.tituloInstrucao}>
              Escolhe o tipo de equipamento que quieres usar:
            </Text>
            {equipamento.map((e) => (
              <AppCardButton
                key={'btn-equipamento-' + e.label}
                title={e.label}
                imageSource={e.imagem}
                onPress={() => {
                  navigation.navigate('ExerciciosList', {
                    equipamentoSelecionado: e.label.toLowerCase(),
                    rotinaParaEditarId: rotinaParaEditarId,
                  });
                }}
              />
            ))}
          </View>
        </ScrollView>
      </View>
       <View style={styles.contentorPontosPagina}>
  
    <View style={[
    styles.pontoBola, 
    paginaAtual === 0 ? styles.pontoBolaAtivo : styles.pontoBolaInativo
  ]} />

  <View style={[
    styles.pontoBola, 
    paginaAtual === 1 ? styles.pontoBolaAtivo : styles.pontoBolaInativo
  ]} />

  </View>
      <ActionFooter
          onActionPress={() => {
            if (paginaAtual === 0 && musculoAceso) {
           navigation.navigate('ExerciciosList', { 
            musculoSelecionado: musculoAceso ,
            rotinaParaEditarId: rotinaParaEditarId
          });
            } else {
            navigation.navigate('ExerciciosList', {
              musculoSelecionado: 'todos',
              rotinaParaEditarId: rotinaParaEditarId

             });
            }
          }}
          actionText={paginaAtual === 0 && musculoAceso
          ? `Ver Exercícios de ${musculoAceso.toUpperCase()}`
          : "Ver Todos os Exercícios"
          }
      />
    </SafeAreaView>
  );
    
}

const styles = StyleSheet.create({
  tituloInstrucao: {
    color: '#aaaaaa',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 30,
    zIndex: 2,
  },
  mapaContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden', // Evita que o zoom ultrapasse para a página do Equipamento ao lado
  },
  mapaWrapper: {
    width: '100%',
    transform: [{ scale: 1.35 }], // Aumenta o boneco e os vetores em 35% mantendo o alinhamento exato
    marginVertical: 25,
  },
  imagemCamada: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0, 
  },
  zonaToque: {
    position: 'absolute',
    backgroundColor: 'transparent', 
    borderRadius: 4,
  },
  botaoVerTodos: {
    backgroundColor: '#1c1c1e',
    borderWidth: 1,
    borderColor: '#2c2c2e',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    position: 'relative'
  },
  textoVerTodos: {
    color: '#45c7cc', 
    fontSize: 15,
    fontWeight: 'bold',
  },
  equipamentoContainer: {
    flex: 1,   
    alignItems: 'center',  
    position: 'relative',
    gap: 10,
  },
   contentorPontosPagina: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,                    
    paddingVertical: 10,       
  },
  pontoBola: {
    width: 8,
    height: 8,
    borderRadius: 4,           
  },
  pontoBolaAtivo: {
    backgroundColor: '#45c7cc',
    width: 10,                  
    height: 10,
    borderRadius: 5,
  },
  pontoBolaInativo: {
    backgroundColor: '#555555', 
  },
});
