export type RootStackParamList = {
  HomeScreen: undefined;
  MuscleSelectionScreen: undefined;
  ExerciciosList: { musculoSelecionado: string, equipamentoSelecionado?: string };
  DetalheExercicio: { exercicio: any };
  ProfileScreen: undefined;
  PlanoTreinoScreen: { rotinasAtivas: any[] } | undefined;
  HidratationScreen: undefined;
  RotinasList: undefined;
  Perfil: undefined
  SettingsScreen: undefined
  DetalheRotina: { rotina: any };
  LoginScreen: undefined;
};