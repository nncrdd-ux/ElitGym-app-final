import { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  SectionList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Image } from 'expo-image';
import { useRoute, useNavigation } from '@react-navigation/native';
import Header from '../../Components/Header/Header';
import { listaExerciciosGeral, ExercicioProps } from './Exercicios';
import ActionFooter from '../../Components/Footer/ActionFooter';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronsRight, Search, ChevronDown, ChevronUp } from 'react-native-feather';
import { getTheme } from '../../theme/theme';
import { supabase } from '../../services/supabase';
import MapaMuscular, { GrupoMuscularId } from '../../Components/MapaMuscular/MapaMuscular';

export default function ExerciciosList({ rotinas, setRotinas, darkmode }: any) {
  const theme = getTheme(darkmode);
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { musculoSelecionado, equipamentoSelecionado, rotinaParaEditarId } = route.params || {};
  const rotinaEmEdicao = rotinas?.find((r: any) => r.id === rotinaParaEditarId);

  const [exerciciosDB, setExerciciosDB] = useState<ExercicioProps[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [pesquisa, setPesquisa] = useState('');
  const [principalAberto, setPrincipalAberto] = useState(true);
  const [secundarioAberto, setSecundarioAberto] = useState(true);
  const musculoLimpo = musculoSelecionado
        ? musculoSelecionado
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
        : '';

  useEffect(() => {
    const carregarExercicios = async () => {
      setACarregar(true);

      let query = supabase
        .from('exercicios')
        .select('*')
        .order('titulo', { ascending: true })
        .limit(400);

      if (musculoLimpo && musculoLimpo !== 'todos') {
        query = query.or(
          `musculoprincipal.ilike.%${musculoLimpo}%,musculosecundario.ilike.%${musculoLimpo}%`
        );
      } else if (equipamentoSelecionado) {
        const equipLimpo = equipamentoSelecionado
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/s$/, '')
          .trim();

        if (equipLimpo === 'maquina') {
          query = query.or('equipamento.ilike.%maquina%,equipamento.ilike.%polia%');
        } else {
          query = query.ilike('equipamento', `%${equipLimpo}%`);
        }
      }

      const { data, error } = await query;

      if (!error && data && data.length > 0) {
        const formatados: any[] = data.map((item: any) => ({
          id: String(item.id),
          titulo: item.titulo,
          musculoprincipal: item.musculoprincipal,
          musculosecundario: item.musculosecundario || '',
          equipamento: item.equipamento,
          imagemUrl: item.imagem_url,
          series: item.series || ['3x12', '3x12', '3x12'],
          instrucoes: item.instrucoes || [],
        }));
        setExerciciosDB(formatados);
      } else {
        const filtradosLocais = listaExerciciosGeral.filter((ex) => {
          if (musculoLimpo && musculoLimpo !== 'todos') {
            const p = ex.musculoprincipal
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '');
            const s = (ex.musculosecundario || '')
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '');
            return p.includes(musculoLimpo) || s.includes(musculoLimpo);
          }
          if (equipamentoSelecionado) {
            const equipLimpo = equipamentoSelecionado
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .replace(/s$/, '')
              .trim();
            return ex.equipamento
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .includes(equipLimpo);
          }
          return true;
        });
        setExerciciosDB(filtradosLocais);
      }

      setACarregar(false);
    };

    carregarExercicios();
  }, [musculoLimpo, equipamentoSelecionado]);

  const aoAlternarExercicioNaRotina = (idExercicio: string) => {
    if (!rotinaParaEditarId || !setRotinas) return;

    setRotinas((prev: any[]) =>
      prev.map((rot) => {
        if (rot.id === rotinaParaEditarId) {
          const exerciciosAtuais = rot.exercicios || [];
          const jaExiste = exerciciosAtuais.includes(idExercicio);
          const novosExercicios = jaExiste
            ? exerciciosAtuais.filter((id: string) => id !== idExercicio)
            : [...exerciciosAtuais, idExercicio];

          return { ...rot, exercicios: novosExercicios };
        }
        return rot;
      })
    );
  };

  const exerciciosPesquisados = exerciciosDB.filter((ex) => {
    if (!pesquisa.trim()) return true;
    return ex.titulo.toLowerCase().includes(pesquisa.trim().toLowerCase());
  });

const [seccoesAbertas, setSeccoesAbertas] = useState<{ [key: string]: boolean }>({});
 const alternarSeccao = (chave: string) => {
    setSeccoesAbertas((prev) => ({
      ...prev,
      [chave]: prev[chave] === undefined ? false : !prev[chave],
    }));
  };

  const formatarNomeSubEquipamento = (equip: string) => {
    const e = equip.toLowerCase().trim();
    if (e === 'barra') return 'Barra Reta / Olímpica';
    if (e === 'barra w') return 'Barra W (EZ)';
    if (e === 'polia') return 'Polias e Cabos';
    if (e === 'maquina') return 'Máquinas Guiadas';
    if (e === 'maquina assistida') return 'Máquina Assistida';
    if (e === 'halteres') return 'Halteres';
    if (e === 'peso corporal') return 'Peso Corporal';
    return equip.charAt(0).toUpperCase() + equip.slice(1);
  };
  const construirSeccoes = () => {
    if (equipamentoSelecionado && (!musculoLimpo || musculoLimpo === 'todos')) {
      const grupos: { [equip: string]: any[] } = {};

      exerciciosPesquisados.forEach((ex) => {
        const chaveEquip = (ex.equipamento || 'outro').toLowerCase().trim();
        if (!grupos[chaveEquip]) grupos[chaveEquip] = [];
        grupos[chaveEquip].push(ex);
      });

      return Object.keys(grupos).map((chaveEquip) => {
        const lista = grupos[chaveEquip];
        const estaAberta = seccoesAbertas[chaveEquip] !== false;
        return {
          chave: `equip-${chaveEquip}`,
          tipo: 'equipamento',
          titulo: `${formatarNomeSubEquipamento(chaveEquip)} (${lista.length})`,
          subtitulo: 'Categoria de equipamento',
          aberto: estaAberta,
          data: estaAberta ? lista : [],
        };
      });
    }

    if (!musculoLimpo || musculoLimpo === 'todos') {
      return exerciciosPesquisados.length > 0
        ? [
            {
              chave: 'todos',
              tipo: 'geral',
              titulo: '',
              subtitulo: '',
              aberto: true,
              data: exerciciosPesquisados,
            },
          ]
        : [];
    }

    const principais = exerciciosPesquisados.filter((ex) =>
      (ex.musculoprincipal || '').toLowerCase().includes(musculoLimpo)
    );
    const secundarios = exerciciosPesquisados.filter(
      (ex) =>
        !(ex.musculoprincipal || '').toLowerCase().includes(musculoLimpo) &&
        (ex.musculosecundario || '').toLowerCase().includes(musculoLimpo)
    );

    const seccoes = [];
    if (principais.length > 0) {
      seccoes.push({
        chave: 'principal',
        tipo: 'musculo',
        titulo: `Músculo Principal (${principais.length})`,
        subtitulo: 'Foco direto no músculo',
        aberto: principalAberto,
        data: principalAberto ? principais : [],
      });
    }
    if (secundarios.length > 0) {
      seccoes.push({
        chave: 'secundario',
        tipo: 'musculo',
        titulo: `Músculo Secundário (${secundarios.length})`,
        subtitulo: 'Recrutamento auxiliar',
        aberto: secundarioAberto,
        data: secundarioAberto ? secundarios : [],
      });
    }
    return seccoes;
  };
      const seccoes = construirSeccoes();

  const renderItemExercicio = ({ item }: { item: ExercicioProps }) => {
    const estaSelecionado = rotinaEmEdicao?.exercicios?.includes(item.id);
    return (
      <TouchableOpacity
        style={styles.cardPequeno}
        activeOpacity={0.8}
        onPress={() => {
          if (rotinaParaEditarId) {
            aoAlternarExercicioNaRotina(item.id);
          } else {
            navigation.navigate('DetalheExercicio', { exercicio: item });
          }
        }}
      >
        <Image source={{ uri: item.imagemUrl }} style={styles.imagemMini} contentFit="cover" />
        <View style={styles.textoContainer}>
          <Text style={styles.tituloExercicio}>{item.titulo}</Text>
          <Text style={styles.subtituloExercicio}>⚙️ {item.equipamento.toUpperCase()}</Text>
        </View>
        {rotinaParaEditarId ? (
          <View style={[styles.checkboxBase, estaSelecionado && styles.checkboxAtiva]}>
            {estaSelecionado && <Text style={styles.vistoTexto}>✓</Text>}
          </View>
        ) : (
          <ChevronsRight color="#ffffff" strokeWidth={2} width={20} height={20} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={theme.globalStyles.mainContainer}>
      <Header
        subtitulo={
          musculoSelecionado
            ? `Treino de ${musculoSelecionado.toUpperCase()}`
            : equipamentoSelecionado
            ? `Equipamento: ${equipamentoSelecionado.toUpperCase()}`
            : 'Catálogo de Exercícios'
        }
      />

      <View style={styles.barraPesquisa}>
        <Search color="#888888" width={18} height={18} />
        <TextInput
          style={styles.inputPesquisa}
          placeholder="Pesquisar exercício..."
          placeholderTextColor="#666666"
          value={pesquisa}
          onChangeText={setPesquisa}
        />
      </View>

      {aCarregar ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#45c7cc" />
          <Text style={{ color: '#888888', marginTop: 12 }}>A carregar exercícios de Elite...</Text>
        </View>
      ) : (
        <SectionList
          sections={seccoes as any}
          keyExtractor={(item) => item.id}
          renderItem={renderItemExercicio}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }: any) => {
            if (!section.titulo) return null;

            const ehMusculo = section.tipo === 'musculo';
            const ehPrincipal = section.chave === 'principal';
            const musculoId = musculoLimpo as GrupoMuscularId;

            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  if (section.chave === 'principal') {
                    setPrincipalAberto((prev) => !prev);
                  } else if (section.chave === 'secundario') {
                    setSecundarioAberto((prev) => !prev);
                  } else {
                    alternarSeccao(section.chave.replace('equip-', ''));
                  }
                }}
                style={[
                  styles.cabecalhoAcordeao,
                  {
                    borderColor: ehMusculo
                      ? ehPrincipal
                        ? 'rgba(253, 8, 8, 0.45)'
                        : 'rgba(69, 199, 204, 0.45)'
                      : 'rgba(69, 199, 204, 0.35)',
                  },
                ]}
              >
                {ehMusculo && (
                  <View style={styles.miniMapaWrapper}>
                    <View style={styles.miniMapaEscala}>
                      <MapaMuscular
                        principais={ehPrincipal ? [musculoId] : []}
                        secundarios={!ehPrincipal ? [musculoId] : []}
                      />
                    </View>
                  </View>
                )}

                <View style={{ flex: 1, marginLeft: ehMusculo ? 10 : 4 }}>
                  <Text style={styles.textoSeccao}>{section.titulo}</Text>
                  <Text style={styles.subtextoSeccao}>{section.subtitulo}</Text>
                </View>

                {section.aberto ? (
                  <ChevronUp color="#45c7cc" width={22} height={22} />
                ) : (
                  <ChevronDown color="#45c7cc" width={22} height={22} />
                )}
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.listaContainer}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={5}
          ListEmptyComponent={
            <Text style={styles.listaVazia}>Nenhum exercício encontrado.</Text>
          }
        />
      )}

      <ActionFooter
        actionText={rotinaParaEditarId ? 'Concluir Seleção' : undefined}
        onActionPress={
          rotinaParaEditarId
            ? () => navigation.navigate('DetalheRotina', { rotina: rotinaEmEdicao })
            : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  barraPesquisa: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    paddingHorizontal: 14,
    marginHorizontal: 10,
    marginTop: 10,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#2c2c2e',
  },
  inputPesquisa: {
    flex: 1,
    color: '#ffffff',
    paddingVertical: 10,
    paddingLeft: 10,
    fontSize: 15,
  },
  cabecalhoAcordeao: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161618',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 14,
    marginBottom: 6,
    borderWidth: 1,
  },
  miniMapaWrapper: {
    width: 88,
    height: 76,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0d0d0f',
    borderRadius: 10,
  },
  miniMapaEscala: {
    transform: [{ scale: 0.98 }],
  },
  pontoSeccao: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  textoSeccao: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  subtextoSeccao: {
    color: '#888888',
    fontSize: 11,
    marginTop: 2,
  },
  listaContainer: { paddingHorizontal: 10, paddingBottom: 30 },
  cardPequeno: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    padding: 12,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#2c2c2e',
  },
  imagemMini: { width: 64, height: 64, borderRadius: 8, backgroundColor: '#ffffff' },
  textoContainer: { flex: 1, marginLeft: 14 },
  tituloExercicio: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' },
  subtituloExercicio: { color: '#aaaaaa', fontSize: 12, marginTop: 4 },
  listaVazia: { color: '#aaaaaa', textAlign: 'center', marginTop: 40, fontSize: 16 },
  checkboxBase: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#45c7cc',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  checkboxAtiva: {
    backgroundColor: '#45c7cc',
  },
  vistoTexto: {
    color: '#000000',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
