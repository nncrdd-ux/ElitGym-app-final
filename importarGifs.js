const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://kltxgowahvxjxzlkxxsy.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtsdHhnb3dhaHZ4anh6bGt4eHN5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MzA5NDI1NCwiZXhwIjoyMTA4NjcwMjU0fQ.3y9Ef0z5mK0tBRI3c3-GNZrvAdp0BeNH8UkWFh0kHj8';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// Mapeamento exato dos músculos do ExerciseDB para os IDs do teu <MapaMuscular />
const MAPA_MUSCULOS = {
  pectorals: 'peito',
  chest: 'peito',
  lats: 'costas',
  'upper back': 'costas',
  'middle back': 'costas',
  'lower back': 'costas',
  traps: 'costas',
  trapezius: 'costas',
  rhomboids: 'costas',
  spine: 'costas',
  back: 'costas',
  delts: 'ombros',
  deltoids: 'ombros',
  shoulders: 'ombros',
  'rear deltoids': 'ombros',
  'levator scapulae': 'ombros',
  biceps: 'biceps',
  forearms: 'biceps',
  triceps: 'triceps',
  quads: 'pernas',
  quadriceps: 'pernas',
  hamstrings: 'pernas',
  calves: 'pernas',
  glutes: 'pernas',
  abductors: 'pernas',
  adductors: 'pernas',
  'hip flexors': 'pernas',
  abs: 'abdominais',
  obliques: 'abdominais',
  core: 'abdominais',
  'serratus anterior': 'abdominais',
};

const MAPA_EQUIPAMENTO = {
  barbell: 'barra',
  dumbbell: 'halteres',
  cable: 'polia',
  'leverage machine': 'maquina',
  'sled machine': 'maquina',
  'smith machine': 'maquina',
  'body weight': 'peso corporal',
  kettlebell: 'kettlebell',
  band: 'elastico',
  'ez barbell': 'barra w',
  'stability ball': 'bola suica',
  roller: 'rolo',
  'medicine ball': 'bola medicinal',
  assisted: 'maquina assistida',
  weighted: 'com carga',
};

async function importar() {
  console.log('A descarregar 1.324 exercícios com GIFs animados...');
  const baseRepo = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/';
  const res = await fetch(`${baseRepo}data/exercises.json`);
  const listaOriginal = await res.json();

  const formatados = listaOriginal
    .map((ex) => {
      const targetIngles = (ex.target || '').toLowerCase();
      const principal = MAPA_MUSCULOS[targetIngles];
      if (!principal || !ex.gif_url) return null;

      let secundario = null;
      if (Array.isArray(ex.secondary_muscles)) {
        for (const m of ex.secondary_muscles) {
          const mapeado = MAPA_MUSCULOS[m.toLowerCase()];
          if (mapeado && mapeado !== principal) {
            secundario = mapeado;
            break;
          }
        }
      }

      const equipIngles = (ex.equipment || 'body weight').toLowerCase();
      const equipamento = MAPA_EQUIPAMENTO[equipIngles] || equipIngles;

      const titulo = ex.name.charAt(0).toUpperCase() + ex.name.slice(1);
      const gifCompleto = `${baseRepo}${ex.gif_url}`;
      const passos = ex.instruction_steps?.es || ex.instruction_steps?.en || [];

      return {
        id: String(ex.id),
        titulo,
        musculoprincipal: principal,
        musculosecundario: secundario,
        equipamento,
        imagem_url: gifCompleto,
        instrucoes: passos,
        series: ['3x12', '3x12', '3x12'],
      };
    })
    .filter(Boolean);

  console.log(`A inserir ${formatados.length} exercícios com GIF animado no Supabase...`);

  const tamanhoLote = 100;
  for (let i = 0; i < formatados.length; i += tamanhoLote) {
    const lote = formatados.slice(i, i + tamanhoLote);
    const { error } = await supabase.from('exercicios').upsert(lote);
    if (error) {
      console.error(`Erro no lote ${i}:`, error.message);
    } else {
      console.log(`Importados ${Math.min(i + tamanhoLote, formatados.length)} / ${formatados.length}`);
    }
  }

  console.log('Importação concluída com sucesso!');
}

importar();