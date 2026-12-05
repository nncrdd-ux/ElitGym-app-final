import { useEffect, useState } from 'react';
import Header from '../../Components/Header/Header';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../Navigation/types';
import { StyleSheet, View, Text, Image, TouchableOpacity, ScrollView, Alert, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Bell, ChevronsRight, HelpCircle, Edit, Lock, Camera } from 'react-native-feather';
import { ArrowRightStartOnRectangleIcon } from 'react-native-heroicons/outline';
import ActionFooter from '../../Components/Footer/ActionFooter';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fontSize, getTheme } from '../../theme/theme';
import { supabase } from '../../services/supabase';
import * as ImagePicker from 'expo-image-picker';

function Perfil({ rotinas = [], historicoTreinos = [], darkmode }: any) {
  const theme = getTheme(darkmode);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [nome, setNome] = useState('');
  const [sobrenome, setSobrenome] = useState('');
  const [altura, setAltura] = useState('');
  const [peso, setPeso] = useState('');
  const [fotoUri, setFotoUri] = useState<string | null>(null);

   const [modalEditarVisivel, setModalEditarVisivel] = useState(false);
  const [editNome, setEditNome] = useState('');
  const [editSobrenome, setEditSobrenome] = useState('');
  const [editAltura, setEditAltura] = useState('');
  const [editPeso, setEditPeso] = useState('');
  const [aGuardar, setAGuardar] = useState(false);

  useEffect(() => {
    const carregarPerfil = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data: perfilDB } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      const nomeMeta = user.user_metadata?.nome || '';
      const sobrenomeMeta = user.user_metadata?.sobrenome || '';

      if (nomeMeta || sobrenomeMeta) {
        setNome(nomeMeta);
        setSobrenome(sobrenomeMeta);
      } else if (perfilDB?.nome) {
        const partes = perfilDB.nome.trim().split(' ');
        setNome(partes[0] || '');
        setSobrenome(partes.slice(1).join(' '));
      }

      if (perfilDB?.altura) setAltura(String(perfilDB.altura));
      if (perfilDB?.peso) setPeso(String(perfilDB.peso));
      if (perfilDB?.foto_url) setFotoUri(perfilDB.foto_url);
    };

    carregarPerfil();
  }, []);
  const escolherFoto = async () => {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissao.granted) {
      Alert.alert(
        'Permissão necessária',
        'Precisas de permitir o acesso à galeria para escolheres a tua foto de perfil.'
      );
      return;
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!resultado.canceled && resultado.assets.length > 0) {
      const novaUri = resultado.assets[0].uri;
      setFotoUri(novaUri);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        await supabase.from('profiles').upsert({
          id: user.id,
          nome: `${nome} ${sobrenome}`.trim(),
          foto_url: novaUri,
        });
      }
    }
  };

  const abrirModalEditar = () => {
    setEditNome(nome);
    setEditSobrenome(sobrenome);
    setEditAltura(altura);
    setEditPeso(peso);
    setModalEditarVisivel(true);
  };

  const guardarEdicaoPerfil = async () => {
    if (!editNome.trim()) {
      Alert.alert('Nome obrigatório', 'Por favor preenche o teu nome.');
      return;
    }

    setAGuardar(true);

    const nomeLimpo = editNome.trim();
    const sobrenomeLimpo = editSobrenome.trim();
    const alturaNum = editAltura.trim() ? parseFloat(editAltura.replace(',', '.')) : null;
    const pesoNum = editPeso.trim() ? parseFloat(editPeso.replace(',', '.')) : null;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      await supabase.auth.updateUser({
        data: {
          nome: nomeLimpo,
          sobrenome: sobrenomeLimpo,
        },
      });

      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        nome: `${nomeLimpo} ${sobrenomeLimpo}`.trim(),
        altura: alturaNum,
        peso: pesoNum,
        foto_url: fotoUri,
      });

      if (error) {
        setAGuardar(false);
        Alert.alert('Erro ao guardar', error.message);
        return;
      }
    }

    setNome(nomeLimpo);
    setSobrenome(sobrenomeLimpo);
    setAltura(alturaNum ? String(alturaNum) : '');
    setPeso(pesoNum ? String(pesoNum) : '');

    setAGuardar(false);
    setModalEditarVisivel(false);
  };

  const confirmarLogout = () => {
    Alert.alert('Terminar Sessão', 'Tens a certeza que queres sair da tua conta ElitGym?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
        },
      },
    ]);
  };

  const nomeCompletoExibicao = `${nome} ${sobrenome}`.trim() || 'Atleta ElitGym';

  return (
    <SafeAreaView style={theme.globalStyles.mainContainer}>
      <Header subtitulo="Perfil" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
                <View style={{ flexDirection: 'column', alignItems: 'center', marginTop: 10, gap: 10 }}>
          <TouchableOpacity activeOpacity={0.8} onPress={escolherFoto} style={styles.avatarWrapper}>
            <Image
              resizeMode="cover"
              style={styles.avatarImagem}
              source={fotoUri ? { uri: fotoUri } : require('../../../assets/avatar.jpg')}
            />
            <View style={styles.badgeCamera}>
              <Camera color="#000000" size={16} strokeWidth={2.5} />
            </View>
          </TouchableOpacity>

          <Text style={{ fontSize: fontSize.large, fontWeight: 'bold', color: theme.colors.text }}>
            {nomeCompletoExibicao}
          </Text>
          <Text style={{ fontSize: fontSize.small, color: '#aaaaaa' }}>
            Altura: {altura ? `${altura} cm` : '--'} • Peso: {peso ? `${peso} kg` : '--'}
          </Text>
        </View>

        <View
          style={[
            styles.caixaEstatisticas,
            { backgroundColor: theme.colors.secondary, borderColor: theme.colors.border },
          ]}
        >
          <View style={styles.colunaEstatistica}>
            <Text style={styles.numeroEstatistica}>{rotinas.length}</Text>
            <Text style={[styles.legendaEstatistica, { color: theme.colors.text }]}>Rotinas</Text>
          </View>
          <View style={styles.colunaEstatistica}>
            <Text style={styles.numeroEstatistica}>{historicoTreinos.length}</Text>
            <Text style={[styles.legendaEstatistica, { color: theme.colors.text }]}>Concluídas</Text>
          </View>
          <View style={styles.colunaEstatistica}>
            <Text style={styles.numeroEstatistica}>
              {rotinas.filter((r: any) => r.selecionada).length}
            </Text>
            <Text style={[styles.legendaEstatistica, { color: theme.colors.text }]}>Ativas</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.optionCard}
          activeOpacity={0.7}
          onPress={abrirModalEditar}
        >
          <View style={styles.blocoEsquerdoOpcao}>
            <Edit color="#45c7cc" strokeWidth={2} size={20} />
            <Text style={styles.textoOpcao}>Editar Perfil</Text>
          </View>
          <ChevronsRight color="#45c7cc" strokeWidth={2} size={20} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.optionCard} activeOpacity={0.7}>
          <View style={styles.blocoEsquerdoOpcao}>
            <Bell color="#45c7cc" strokeWidth={2} size={20} />
            <Text style={styles.textoOpcao}>Notificações</Text>
          </View>
          <ChevronsRight color="#45c7cc" strokeWidth={2} size={20} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.optionCard} activeOpacity={0.7}>
          <View style={styles.blocoEsquerdoOpcao}>
            <Lock color="#45c7cc" strokeWidth={2} size={20} />
            <Text style={styles.textoOpcao}>Privacidade</Text>
          </View>
          <ChevronsRight color="#45c7cc" strokeWidth={2} size={20} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.optionCard} activeOpacity={0.7}>
          <View style={styles.blocoEsquerdoOpcao}>
            <HelpCircle color="#45c7cc" strokeWidth={2} size={20} />
            <Text style={styles.textoOpcao}>Ajuda & Suporte</Text>
          </View>
          <ChevronsRight color="#45c7cc" strokeWidth={2} size={20} />
        </TouchableOpacity>
      </ScrollView>

       <ActionFooter
        onActionPress={confirmarLogout}
        Icon={ArrowRightStartOnRectangleIcon}
        actionColor="#ff4d4d"
        actionText="Terminar Sessão"
      />

      <Modal
        visible={modalEditarVisivel}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalEditarVisivel(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalFundo}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={[
              styles.modalCaixa,
              { backgroundColor: '#161618', borderColor: theme.colors.border },
            ]}
          >
            <Text style={[styles.modalTitulo, { color: theme.colors.text }]}>Editar Perfil</Text>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Nome</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editNome}
                  onChangeText={setEditNome}
                  placeholder="Nome"
                  placeholderTextColor="#555555"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Sobrenome</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editSobrenome}
                  onChangeText={setEditSobrenome}
                  placeholder="Sobrenome"
                  placeholderTextColor="#555555"
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Altura (cm)</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editAltura}
                  onChangeText={setEditAltura}
                  placeholder="Ex: 175"
                  placeholderTextColor="#555555"
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Peso (kg)</Text>
                <TextInput
                  style={styles.modalInput}
                  value={editPeso}
                  onChangeText={setEditPeso}
                  placeholder="Ex: 72.5"
                  placeholderTextColor="#555555"
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.modalBotoes}>
              <TouchableOpacity
                style={styles.botaoCancelar}
                onPress={() => setModalEditarVisivel(false)}
              >
                <Text style={styles.textoCancelar}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.botaoGuardar}
                onPress={guardarEdicaoPerfil}
                disabled={aGuardar}
              >
                <Text style={styles.textoGuardar}>{aGuardar ? 'A guardar...' : 'Guardar'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    paddingHorizontal: 24,
    paddingBottom: 10,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarImagem: {
    width: 130,
    height: 130,
    borderRadius: 100,
    borderWidth: 2,
    borderColor: '#45c7cc',
  },
  badgeCamera: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: '#45c7cc',
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#000000',
  },
  caixaEstatisticas: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#212122',
    borderRadius: 12,
    paddingVertical: 14,
    marginVertical: 20,
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: '#2c2c2e',
  },
  colunaEstatistica: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  numeroEstatistica: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#45c7cc',
  },
  legendaEstatistica: {
    fontSize: 11,
    color: '#ffffff',
    marginTop: 2,
  },
  optionCard: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2c2c2e',
  },
  blocoEsquerdoOpcao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  textoOpcao: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCaixa: {
    width: '100%',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  modalTitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  modalLabel: {
    color: '#aaaaaa',
    fontSize: 12,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#0d0d0f',
    color: '#ffffff',
    padding: 12,
    borderRadius: 10,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#2c2c2e',
    marginBottom: 14,
  },
  modalBotoes: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 4,
  },
  botaoCancelar: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  textoCancelar: {
    color: '#888888',
    fontWeight: 'bold',
  },
  botaoGuardar: {
    backgroundColor: '#45c7cc',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 10,
  },
  textoGuardar: {
    color: '#000000',
    fontWeight: 'bold',
  },
});

export default Perfil;
