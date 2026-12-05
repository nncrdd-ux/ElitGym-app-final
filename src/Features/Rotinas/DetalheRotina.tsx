import { View, Text , StyleSheet, FlatList, TouchableOpacity, Modal, TextInput } from 'react-native'
import { Image } from 'expo-image';
import { useEffect, useState } from 'react'
import Header from '../../Components/Header/Header'
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../Navigation/types';
import { listaExerciciosGeral } from '../Exercicios/Exercicios'; 
import { SafeAreaView } from 'react-native-safe-area-context';
import {  RefreshCw, X , Edit, CheckCircle, Square } from 'react-native-feather';
import { SquaresPlusIcon } from 'react-native-heroicons/outline';
import ActionFooter from '../../Components/Footer/ActionFooter';
import { getTheme } from '../../theme/theme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Accordion from '../../Components/Accordin/Accordion';
import Checkbox from 'expo-checkbox';
import MapaMuscular from '../../Components/MapaMuscular/MapaMuscular';
import { supabase } from '../../services/supabase';

type RouteProps = RouteProp<RootStackParamList, 'DetalheRotina'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'DetalheRotina'>;

 export default function DetalheRotina({ rotinas, setRotinas, setHistoricoTreinos, darkmode }: any) {
  const theme = getTheme(darkmode);
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  
  const rotinaInicial = route.params?.rotina;
  const emExecucao = route.params?.emExecucao || false;
  const rotina = rotinas?.find((r: any) => r.id === rotinaInicial?.id) || rotinaInicial;
  
  const [modalEditarVisivel, setModalEditarVisivel] = useState(false);
  const [modalResumoVisivel, setModalResumoVisivel] = useState(false);
  const [novoTitulo, setNovoTitulo] = useState(rotina?.titulo || '');

  const [segundos, setSegundos] = useState(0);
  const [seriesFeitas, setSeriesFeitas] = useState<{ [key: string]: boolean }>({});

   useEffect(() => {
    if (!emExecucao) return;
    const intervalo = setInterval(() => {
      setSegundos((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(intervalo);
  }, [emExecucao, modalResumoVisivel]);

  const formatarTempo = (totalSegundos: number) => {
    const mins = Math.floor(totalSegundos / 60);
    const secs = totalSegundos % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
 
    const [exerciciosSupabase, setExerciciosSupabase] = useState<any[]>([]);

  useEffect(() => {
    const carregarExerciciosDaRotina = async () => {
      const ids = rotina?.exercicios || [];
      if (ids.length === 0) {
        setExerciciosSupabase([]);
        return;
      }

      const { data, error } = await supabase
        .from('exercicios')
        .select('*')
        .in('id', ids.map(String));

      if (!error && data) {
        setExerciciosSupabase(
          data.map((item: any) => ({
            id: String(item.id),
            titulo: item.titulo,
            musculoprincipal: item.musculoprincipal,
            musculosecundario: item.musculosecundario || '',
            equipamento: item.equipamento,
            imagemUrl: item.imagem_url,
            series: item.series || ['3x12', '3x12', '3x12'],
          }))
        );
      }
    };

    carregarExerciciosDaRotina();
  }, [rotina?.exercicios]);

  const exerciciosDaRotina = (rotina?.exercicios || [])
    .map(
      (id: string) =>
        exerciciosSupabase.find((exe) => exe.id === String(id)) ||
        listaExerciciosGeral.find((exe) => exe.id === String(id))
    )
    .filter(Boolean);

  const exerciciosConcluidos = exerciciosDaRotina.filter((ex: any) => {
    const listaSeries = Array.isArray(ex.series) ? ex.series : [ex.series];
    const feitas = listaSeries.filter((_: any, idx: number) => seriesFeitas[`${ex.id}-${idx}`]).length;
    return feitas === listaSeries.length && listaSeries.length > 0;
  }).length;

  const totalSeriesFeitas = exerciciosDaRotina.reduce((acc: number, ex: any) => {
    const listaSeries = Array.isArray(ex.series) ? ex.series : [ex.series];
    const feitas = listaSeries.filter((_: any, idx: number) => seriesFeitas[`${ex.id}-${idx}`]).length;
    return acc + feitas;
  }, 0);

  const todosConcluidos =
    exerciciosDaRotina.length > 0 && exerciciosConcluidos === exerciciosDaRotina.length;

  const calcularMusculosTrabalhados = () => {
    const exerciciosComSeriesFeitas = exerciciosDaRotina.filter((ex: any) => {
      const listaSeries = Array.isArray(ex.series) ? ex.series : [ex.series];
      return listaSeries.some((_: any, idx: number) => seriesFeitas[`${ex.id}-${idx}`]);
    });

    const baseExercicios =
      exerciciosComSeriesFeitas.length > 0 ? exerciciosComSeriesFeitas : exerciciosDaRotina;

    const setPrincipais = new Set<string>();
    const setSecundarios = new Set<string>();

    baseExercicios.forEach((ex: any) => {
      if (ex.musculoprincipal) {
        setPrincipais.add(ex.musculoprincipal.toLowerCase());
      }
      if (ex.musculosecundario) {
        setSecundarios.add(ex.musculosecundario.toLowerCase());
      }
    });

    const principais = Array.from(setPrincipais);
    const secundarios = Array.from(setSecundarios).filter((m) => !setPrincipais.has(m));

    return { principais, secundarios };
  };

  const { principais: musculosPrincipais, secundarios: musculosSecundarios } =
    calcularMusculosTrabalhados();

  const alternarSerie = (exercicioId: string, indiceSerie: number) => {
    const chave = `${exercicioId}-${indiceSerie}`;
    setSeriesFeitas((prev) => ({ ...prev, [chave]: !prev[chave] }));
  };

  const abrirResumoTreino = () => {
    setModalResumoVisivel(true);
  };

    const confirmarGuardarTreino = async () => {
    const agora = new Date();
    const dataFormatada = `${agora.getDate().toString().padStart(2, '0')}/${(agora.getMonth() + 1)
      .toString()
      .padStart(2, '0')} às ${agora.getHours().toString().padStart(2, '0')}:${agora
      .getMinutes()
      .toString()
      .padStart(2, '0')}`;

    const novoRegisto = {
      id: Date.now().toString(),
      titulo: rotina?.titulo || 'Treino',
      duracaoSegundos: segundos,
      duracaoTexto: formatarTempo(segundos),
      exerciciosFeitos: exerciciosConcluidos,
      totalExercicios: exerciciosDaRotina.length,
      musculosPrincipais,
      musculosSecundarios,
      data: dataFormatada,
    };

    if (setHistoricoTreinos) {
      setHistoricoTreinos((prev: any[]) => [novoRegisto, ...prev]);
    }

    setModalResumoVisivel(false);
    navigation.goBack();

    // Gravar em segundo plano no Supabase
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { error } = await supabase.from('historico_treinos').insert({
        user_id: user.id,
        titulo: novoRegisto.titulo,
        duracao_segundos: novoRegisto.duracaoSegundos,
        duracao_texto: novoRegisto.duracaoTexto,
        exercicios_feitos: novoRegisto.exerciciosFeitos,
        total_exercicios: novoRegisto.totalExercicios,
        musculos_principais: novoRegisto.musculosPrincipais,
        musculos_secundarios: novoRegisto.musculosSecundarios,
        data_texto: novoRegisto.data,
      });

      if (error) {
        console.log('ERRO SUPABASE HISTÓRICO:', error.message);
      }
    }
  };
  
  const aoSalvarNovoTitulo = () => {
  if (!novoTitulo.trim() || !setRotinas || !rotina) return;

  setRotinas((prev: any[]) =>
    prev.map((r) => (r.id === rotina.id ? { ...r, titulo: novoTitulo.trim() } : r))
  );

  setModalEditarVisivel(false);
};
const renderBotaoEscondidoDireita = (progress: any, dragX: any, exercicio: any) => {
  return (
    <View style={styles.blocoBotoesSwipeHorizontal}>
      <TouchableOpacity
        style={styles.containerSwipe}
        activeOpacity={0.8}
        onPress={() => {
          navigation.navigate('ExerciciosList', {
            musculoSelecionado: exercicio.musculoprincipal,
            rotinaParaEditarId: rotina?.id,
            exercicioASubstituirId: exercicio.id,
          });
        }}
      >
        <View>
          <RefreshCw color="#45c7cc" strokeWidth={2.5} width={22} height={22} />
        </View>
      </TouchableOpacity>
     
      <TouchableOpacity
        style={styles.containerSwipe}
        activeOpacity={0.8}
        onPress={() => {
          setRotinas((prev: any[]) =>
            prev.map((r) =>
              r.id === rotina?.id
                ? { ...r, exercicios: (r.exercicios || []).filter((id: string) => id !== exercicio.id) }
                : r
            )
          );
        }}
      >
        <View>
          <X color="#ff4d4d" strokeWidth={2.5} width={22} height={22} />
        </View>
      </TouchableOpacity>
    </View>
  );
};

  return (
    <GestureHandlerRootView style={{ flex: 1, width: '100%' }}>
    <SafeAreaView style={theme.globalStyles.mainContainer}>
            <Header subtitulo={emExecucao ? `A Treinar • ${rotina?.titulo}` : rotina?.titulo}/>
            {!emExecucao && (
             <Edit
              style={{ position: 'absolute', top: 60, right: 20 }}
              color="#fcf9f9"
              size={24}
              onPress={() => {
               setNovoTitulo(rotina?.titulo || '');
               setModalEditarVisivel(true);
              }}
           />
         )}
          {emExecucao && (
           <View
             style={[
               styles.barraCronometro,
               { backgroundColor: theme.colors.secondary, borderColor: theme.colors.border },
             ]}
           >
            <View>
              <Text style={styles.labelCronometro}>TEMPO DECORRIDO</Text>
              <Text style={styles.valorCronometro}>{formatarTempo(segundos)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.labelCronometro}>EXERCÍCIOS</Text>
              <Text style={[styles.valorProgresso, { color: theme.colors.text }]}>
                {exerciciosConcluidos} / {exerciciosDaRotina.length}
              </Text>
            </View>
          </View>
        )}
        
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 10 }}>
            <FlatList
                data={rotina.exercicios || []}
                keyExtractor={(id) => 'detalhe-exe-' + id}
                contentContainerStyle={{ paddingBottom: 30 }}
                renderItem={({ item }) => {
                 const exercicio = listaExerciciosGeral.find((exe) => exe.id === item);
                 if (!exercicio) return null;

          const listaSeries = Array.isArray(exercicio.series)
            ? exercicio.series
            : [exercicio.series];
           
           const feitasNesteExercicio = listaSeries.filter(
                (_: any, idx: number) => seriesFeitas[`${exercicio.id}-${idx}`]
              ).length;
           const exercicioConcluido =
                emExecucao && feitasNesteExercicio === listaSeries.length && listaSeries.length > 0;

           const subtituloAccordion = emExecucao
               ? exercicioConcluido
                 ? `✓ Concluído (${feitasNesteExercicio}/${listaSeries.length})`
                 : `Séries concluídas: ${feitasNesteExercicio}/${listaSeries.length}`
               : `Equipamento: ${exercicio.equipamento.toUpperCase()}`;

          return (
            <View style={styles.contentorCardExercicio}>
              <Image
                source={{ uri: exercicio.imagemUrl }}
                style={[styles.fotoExercicio,
                exercicioConcluido && { borderWidth: 2, borderColor: '#45c7cc' },
                ]}
               resizeMode="cover"
              />

              <View style={{ flex: 1 }}>
                <Accordion
                  titulo={exercicio.titulo}
                  subtitulo={subtituloAccordion}
                  renderRightActions={
                   !emExecucao
                          ? (progress, dragX) => renderBotaoEscondidoDireita(progress, dragX, exercicio)
                          : undefined
                      }
                    >
                     {listaSeries.map((serieTexto: string, index: number) => {
                        const marcada = !!seriesFeitas[`${exercicio.id}-${index}`];
                        return (
                          <TouchableOpacity
                            key={'serie-' + index}
                            activeOpacity={emExecucao ? 0.7 : 1}
                            onPress={() => emExecucao && alternarSerie(exercicio.id, index)}
                            style={styles.linhaSerieInterna}
                          >
                            <Text style={styles.numeroSerie}>Série {index + 1}:</Text>
                           <Text
                              style={[
                                styles.valorSerie,
                                emExecucao &&
                                  marcada && { textDecorationLine: 'line-through', opacity: 0.5 },
                              ]}
                            >
                              {serieTexto}
                            </Text>
                          
                          {emExecucao && (
                           <Checkbox
                            value={marcada}
                            color={marcada ? '#45c7cc' : undefined}
                            onValueChange={() => alternarSerie(exercicio.id, index)}
                            />
                          )}
                         </TouchableOpacity>
                           );
                           })}
                 </Accordion>
                  </View>
                           
                          {exercicioConcluido && (
                           <CheckCircle color="#45c7cc" width={20} height={20} style={{ marginTop: 14 }} />
                          )}
             </View>
                           );
                           }}
                           />
        
            {!emExecucao && (
            <TouchableOpacity
             style={{ alignSelf: 'flex-end', padding: 12, marginTop: 10 }}
             activeOpacity={0.7}
             onPress={() => navigation.navigate('MuscleSelectionScreen', { rotinaParaEditarId: rotina?.id })}
            >
            <SquaresPlusIcon color="#45c7cc" size={28} />
           </TouchableOpacity>
         )}
        </View>
                     <ActionFooter
                       Icon={emExecucao ? Square : undefined}
                      actionColor={emExecucao ? (todosConcluidos ? '#32d74b' : '#ff9f0a') : '#45c7cc'}
                      actionText={ emExecucao
                      ? todosConcluidos
                       ? 'Concluir Rotina (100%)'
                       : 'Stop / Terminar Rotina'
                      : 'Adicionar ao Plano de Treino'
                     }
                       onActionPress={() => {
                        if (emExecucao) {
                         abrirResumoTreino();
                        return;
                      }
                        if (!setRotinas || !rotina) return;
                         setRotinas((prev: any[]) =>
                          prev.map((r) => (r.id === rotina.id ? { ...r, selecionada: true } : r))
                         );
                         navigation.navigate('PlanoTreinoScreen');
                       }}
                  />
             <Modal
          visible={modalEditarVisivel}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setModalEditarVisivel(false)}
        >
          <View style={styles.modalFundo}>
            <View style={[styles.modalCaixa, { backgroundColor: theme.colors.secondary, borderColor: theme.colors.border }]}>
              <Text style={[styles.modalTitulo, { color: theme.colors.text }]}>Editar Nome da Rotina</Text>

              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                value={novoTitulo}
                onChangeText={setNovoTitulo}
                placeholder="Nome da rotina..."
                placeholderTextColor="#666666"
                autoFocus={true}
              />

              <View style={styles.modalBotoes}>
                <TouchableOpacity style={styles.botaoCancelar} onPress={() => setModalEditarVisivel(false)}>
                  <Text style={styles.textoCancelar}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.botaoGuardar} onPress={aoSalvarNovoTitulo}>
                  <Text style={styles.textoGuardar}>Guardar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
         <Modal
          visible={modalResumoVisivel}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setModalResumoVisivel(false)}
        >
          <View style={styles.modalFundo}>
            <View style={[styles.modalResumoCaixa, { backgroundColor: '#0d0d0f', borderColor: theme.colors.border }]}>
              <Text style={styles.resumoBadge}>TREINO CONCLUÍDO</Text>
              <Text style={[styles.resumoTitulo, { color: theme.colors.text }]}>
                {rotina?.titulo || 'Resumo da Sessão'}
              </Text>

              <View style={styles.resumoStatsRow}>
                <View style={styles.resumoStatBox}>
                  <Text style={styles.resumoStatValor}>{formatarTempo(segundos)}</Text>
                  <Text style={styles.resumoStatLabel}>DURAÇÃO</Text>
                </View>

                <View style={styles.resumoStatDivider} />

                <View style={styles.resumoStatBox}>
                  <Text style={styles.resumoStatValor}>
                    {exerciciosConcluidos}/{exerciciosDaRotina.length}
                  </Text>
                  <Text style={styles.resumoStatLabel}>EXERCÍCIOS</Text>
                </View>

                <View style={styles.resumoStatDivider} />

                <View style={styles.resumoStatBox}>
                  <Text style={styles.resumoStatValor}>{totalSeriesFeitas}</Text>
                  <Text style={styles.resumoStatLabel}>SÉRIES</Text>
                </View>
              </View>

              <View style={styles.resumoMapaContainer}>
                <MapaMuscular
                  principais={musculosPrincipais}
                  secundarios={musculosSecundarios}
                />
              </View>

              <View style={styles.legendaRow}>
                <View style={styles.legendaItem}>
                  <View style={[styles.legendaPonto, { backgroundColor: '#fd0808' }]} />
                  <Text style={styles.legendaTexto}>Músculo Principal</Text>
                </View>

                <View style={styles.legendaItem}>
                  <View style={[styles.legendaPonto, { backgroundColor: '#45c7cc' }]} />
                  <Text style={styles.legendaTexto}>Músculo Secundário</Text>
                </View>
              </View>

              <View style={styles.resumoBotoes}>
                <TouchableOpacity
                  style={styles.botaoContinuarTreino}
                  onPress={() => setModalResumoVisivel(false)}
                >
                  <Text style={styles.textoContinuarTreino}>Voltar ao Treino</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.botaoConcluirResumo}
                  onPress={confirmarGuardarTreino}
                >
                  <Text style={styles.textoConcluirResumo}>Guardar e Sair</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}
const styles = StyleSheet.create({
  barraCronometro: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginTop: 10, marginBottom: 8, padding: 14, borderRadius: 12, borderWidth: 1 },
  labelCronometro: { color: '#888888', fontSize: 11, fontWeight: 'bold' },
  valorCronometro: { color: '#45c7cc', fontSize: 20, fontWeight: 'bold', marginTop: 2 },
  valorProgresso: { fontSize: 20, fontWeight: 'bold', marginTop: 2 },
  contentorCardExercicio: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14, gap: 10 },
  fotoExercicio: { width: 55, height: 55, borderRadius: 10, marginTop: 2 },
  linhaSerieInterna: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#1c1c1e' },
  numeroSerie: { color: '#45c7cc', fontSize: 13, fontWeight: 'bold' },
  valorSerie: { color: '#ffffff', fontSize: 13 },
  blocoBotoesSwipeHorizontal: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8 },
  containerSwipe: { backgroundColor: '#1c1c1e', justifyContent: 'center', alignItems: 'center', width: 48, height: 48, borderRadius: 10, borderWidth: 1, borderColor: '#2c2c2e' },
  modalFundo: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.75)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCaixa: { width: '100%', borderRadius: 16, padding: 20, borderWidth: 1 },
  modalTitulo: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  modalInput: { padding: 12, borderRadius: 10, fontSize: 16, borderWidth: 1, marginBottom: 20 },
  modalBotoes: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  botaoCancelar: { paddingVertical: 10, paddingHorizontal: 16 },
  textoCancelar: { color: '#888888', fontWeight: 'bold' },
  botaoGuardar: { backgroundColor: '#45c7cc', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 10 },
  textoGuardar: { color: '#000000', fontWeight: 'bold' },
  modalResumoCaixa: {
width: '100%',
borderRadius: 20,
padding: 20,
borderWidth: 1,
alignItems: 'center',
},
resumoBadge: {
color: '#45c7cc',
fontSize: 11,
fontWeight: 'bold',
letterSpacing: 1.5,
marginBottom: 4,
},
resumoTitulo: {
fontSize: 20,
fontWeight: 'bold',
marginBottom: 16,
textAlign: 'center',
},
resumoStatsRow: {
flexDirection: 'row',
alignItems: 'center',
justifyContent: 'space-around',
width: '100%',
backgroundColor: '#161618',
borderRadius: 14,
paddingVertical: 12,
borderWidth: 1,
borderColor: '#262629',
marginBottom: 10,
},
resumoStatBox: { alignItems: 'center', flex: 1 },
resumoStatValor: { color: '#ffffff', fontSize: 17, fontWeight: 'bold' },
resumoStatLabel: { color: '#888888', fontSize: 10, fontWeight: 'bold', marginTop: 2 },
resumoStatDivider: { width: 1, height: 28, backgroundColor: '#2c2c2e' },
resumoMapaContainer: {
width: '100%',
overflow: 'hidden',
alignItems: 'center',
justifyContent: 'center',
marginVertical: 4,
},
legendaRow: {
flexDirection: 'row',
justifyContent: 'center',
gap: 20,
marginTop: 6,
marginBottom: 18,
},
legendaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
legendaPonto: { width: 10, height: 10, borderRadius: 5 },
legendaTexto: { color: '#cccccc', fontSize: 12, fontWeight: '600' },
resumoBotoes: {
flexDirection: 'row',
width: '100%',
gap: 10,
},
botaoContinuarTreino: {
flex: 1,
paddingVertical: 13,
borderRadius: 12,
borderWidth: 1,
borderColor: '#333336',
alignItems: 'center',
},
textoContinuarTreino: { color: '#aaaaaa', fontWeight: 'bold', fontSize: 13 },
botaoConcluirResumo: {
flex: 1.4,
backgroundColor: '#45c7cc',
paddingVertical: 13,
borderRadius: 12,
alignItems: 'center',
},
textoConcluirResumo: { color: '#000000', fontWeight: 'bold', fontSize: 14 },
});
