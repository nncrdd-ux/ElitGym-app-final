const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://kltxgowahvxjxzlkxxsy.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtsdHhnb3dhaHZ4anh6bGt4eHN5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MzA5NDI1NCwiZXhwIjoyMTA4NjcwMjU0fQ.3y9Ef0z5mK0tBRI3c3-GNZrvAdp0BeNH8UkWFh0kHj8';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// Pequeno dicionário para garantir termos naturais de ginásio em PT-PT
function ajustarTermosPT(texto) {
  if (!texto) return texto;
  return texto
    .replace(/\bmancuernas\b/gi, 'halteres')
    .replace(/\bmancuerna\b/gi, 'haltere')
    .replace(/\bflexiones\b/gi, 'flexões')
    .replace(/\bsentadillas\b/gi, 'agachamentos')
    .replace(/\bsentadilla\b/gi, 'agachamento')
    .replace(/\bdominadas\b/gi, 'elevações na barra')
    .replace(/\bpolea\b/gi, 'polia')
    .replace(/\bpress de banca\b/gi, 'supino')
    .replace(/\bpeso muerto\b/gi, 'peso morto')
    .replace(/\bpantorrillas\b/gi, 'gémeos')
    .replace(/\bcolchoneta\b/gi, 'tapete')
    .replace(/\bespalda\b/gi, 'costas')
    .replace(/\bpecho\b/gi, 'peito')
    .replace(/\bhombros\b/gi, 'ombros')
    .replace(/\brodillas\b/gi, 'joelhos')
    .replace(/\bcodos\b/gi, 'cotovelos');
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function traduzirLoteTextos(listaTextos, idiomaOrigem = 'auto') {
  const separador = ' ||| ';
  const textoUnido = listaTextos.join(separador);

  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try {
        const hostGoogle = 'translate' + '.googleapis.com';
      const caminhoGoogle = '/translate_a' + '/single';
      const paramsGoogle = `?client=gtx&sl=${idiomaOrigem}&tl=pt-PT&dt=t&q=${encodeURIComponent(textoUnido)}`;
      const url = 'https://' + hostGoogle + caminhoGoogle + paramsGoogle;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
      });

      if (!res.ok) {
        console.log(`Bloqueio temporário (HTTP ${res.status}), a aguardar...`);
        await esperar(5000 * tentativa);
        continue;
      }

      const dados = await res.json();
      const blocos = Array.isArray(dados?.at(0)) ? dados.at(0) : [];
      const traduzidoCompleto = blocos.map((parte) => parte?.at(0) || '').join('');
      const partes = traduzidoCompleto.split(/\s*\|\|\|\s*/);

      if (partes.length === listaTextos.length) {
        return partes.map((p) => ajustarTermosPT(p.trim()));
      } else {
        console.log(`Aviso: separador alterado (${partes.length} vs ${listaTextos.length})`);
      }
    } catch (e) {
      await esperar(3000 * tentativa);
    }
  }
  return null;
}

async function traduzirTudo() {
  console.log('A carregar exercícios do Supabase...');

  const { data: lista1 } = await supabase
    .from('exercicios')
    .select('id, titulo, instrucoes')
    .order('id', { ascending: true })
    .range(0, 999);

  const { data: lista2 } = await supabase
    .from('exercicios')
    .select('id, titulo, instrucoes')
    .order('id', { ascending: true })
    .range(1000, 1999);

  const todos = [...(lista1 || []), ...(lista2 || [])];
  console.log(`Total de exercícios: ${todos.length}. A traduzir em lotes rápidos...`);

  const tamanhoLote = 8;

  for (let i = 0; i < todos.length; i += tamanhoLote) {
    const lote = todos.slice(i, i + tamanhoLote);

    // 1. Traduzir os 15 títulos de uma vez (inglês -> pt-PT)
    const titulosOriginais = lote.map((ex) => ex.titulo);
    const titulosTraduzidos = await traduzirLoteTextos(titulosOriginais, 'en');

    await esperar(800);

    // 2. Traduzir todas as instruções do lote de uma vez (auto -> pt-PT)
    const mapaPassos = [];
    const textosPassos = [];

    lote.forEach((ex, idxEx) => {
      if (Array.isArray(ex.instrucoes)) {
        ex.instrucoes.forEach((passo, idxPasso) => {
          mapaPassos.push({ idxEx, idxPasso });
          textosPassos.push(passo);
        });
      }
    });

    const passosTraduzidos =
      textosPassos.length > 0 ? await traduzirLoteTextos(textosPassos, 'auto') : [];

    // 3. Reconstruir e guardar no Supabase
    const novasInstrucoesPorEx = lote.map((ex) =>
      Array.isArray(ex.instrucoes) ? [...ex.instrucoes] : []
    );

    if (passosTraduzidos && passosTraduzidos.length === mapaPassos.length) {
      mapaPassos.forEach((pos, idx) => {
        novasInstrucoesPorEx.at(pos.idxEx)[pos.idxPasso] = passosTraduzidos.at(idx);
      });
    }

    for (let j = 0; j < lote.length; j++) {
      const ex = lote.at(j);
      const tituloFinal = titulosTraduzidos
        ? titulosTraduzidos.at(j).charAt(0).toUpperCase() + titulosTraduzidos.at(j).slice(1)
        : ex.titulo;

      await supabase
        .from('exercicios')
        .update({
          titulo: tituloFinal,
          instrucoes: novasInstrucoesPorEx.at(j),
        })
        .eq('id', ex.id);
    }

    const exemploTitulo = titulosTraduzidos ? titulosTraduzidos.at(0) : lote.at(0).titulo;
    console.log(
      `Traduzidos ${Math.min(i + tamanhoLote, todos.length)} / ${todos.length} -> "${exemploTitulo}"`
    );

    await esperar(1200);
  }

  console.log('Tradução para Português de Portugal concluída!');
}

traduzirTudo();
