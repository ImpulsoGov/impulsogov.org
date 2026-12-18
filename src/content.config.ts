/* Formato esperado de cada arquivo de conteúdo (src/content/pt e src/content/en).
 * Se um arquivo de conteúdo tiver um campo faltando ou com nome errado,
 * o comando "pnpm run build" avisa exatamente onde está o problema. */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { errosPix, errosRecebedorPix } from './lib/pix';
import { erroLink } from './lib/oficial';

/** Campo que vira link sem passar por resolverLink (src/lib/idiomas.ts): a mesma conferência é feita aqui.
 *  O prefixo completa o valor antes de conferir (ex.: "mailto:" num campo que guarda só o e-mail). */
const destino = (prefixo = '') =>
  z.string().nullish().superRefine((v, ctx) => {
    const erro = v ? erroLink(prefixo + v) : null;
    if (erro) ctx.addIssue({ code: 'custom', message: `Link não permitido: ${erro}` });
  });

/** Botão ou link: texto + destino. Sem destino = pendente (amarelo). */
export const botao = z.strictObject({
  texto: z.string(),
  link: z.string().nullish(),
});

/** Imagem: nome do arquivo em src/assets/imagens (ex.: "comum/home-desafio") + descrição para quem não enxerga.
 *  Deixe "descricao" vazio ("") só para imagens puramente decorativas. */
export const imagem = z.strictObject({
  arquivo: z.string(),
  descricao: z.string(),
});

/** Título e descrição que aparecem no Google e no compartilhamento. */
export const seo = z.strictObject({
  titulo: z.string(),
  descricao: z.string(),
  imagem_compartilhamento: z.string().optional(),
});

const pastaPorIdioma = (arquivo: string) =>
  glob({ base: './src/content', pattern: `{pt,en}/${arquivo}.yaml` });

const comum = defineCollection({
  loader: pastaPorIdioma('comum'),
  schema: z.strictObject({
    nome_do_site: z.string(),
    faixa_topo: z.strictObject({ destaque: z.string(), texto: z.string(), link: z.string().nullish() }).optional(),
    menu: z.strictObject({
      solucoes: z.string(),
      portal: z.string(),
      saude_mental: z.string(),
      sobre: z.string(),
      apoie: z.string(),
      transparencia: z.string(),
      contato: z.string(),
      rotulo: z.string(),
      abrir_menu: z.string(),
      inicio: z.string(),
    }),
    idioma: z.strictObject({ este: z.string(), outro: z.string(), rotulo: z.string() }),
    acessibilidade: z.strictObject({
      pular_conteudo: z.string(),
      pausar_animacao: z.string(),
      tocar_animacao: z.string(),
      pendente: z.string(),
      /** aviso lido só pelo leitor de tela em links que abrem em nova aba (ex.: vídeos do YouTube) */
      nova_aba: z.string(),
      /** lidos só pelo leitor de tela nos links de documento (Transparência) */
      pdf: z.string(),
      em_portugues: z.string(),
    }),
    rodape: z.strictObject({
      sobre: z.string(),
      colunas: z.array(
        z.strictObject({
          titulo: z.string(),
          link: z.string().nullish(),
          id: z.string().optional(),
          itens: z.array(botao),
        }),
      ),
      redes_titulo: z.string(),
      redes: z.array(z.strictObject({ nome: z.string(), icone: z.enum(['youtube', 'linkedin', 'instagram']), link: z.string().nullish() })),
      frase: z.string(),
      selos: z.array(imagem),
      direitos: z.string(),
      legais: z.array(botao),
    }),
    cta_final: z.strictObject({
      titulo_destaque: z.string(),
      titulo: z.string(),
      texto: z.string(),
      municipio: botao.extend({ imagem }),
      apoiador: botao.extend({ imagem }),
    }),
    pagina_404: z.strictObject({ seo, titulo: z.string(), texto: z.string(), botao }),
  }),
});

const animacao = z.strictObject({ descricao: z.string() });
const pessoa = z.strictObject({ nome: z.string(), descricao: z.string(), foto: imagem.optional() });

const home = defineCollection({
  loader: pastaPorIdioma('home'),
  schema: z.strictObject({
    seo,
    hero: z.strictObject({
      titulo: z.string(),
      texto: z.string(),
      numeros: z.array(z.strictObject({ valor: z.string(), legenda: z.string() })),
      animacao,
    }),
    desafio: z.strictObject({
      imagem,
      numero: z.string(),
      numero_legenda: z.string(),
      etiqueta: z.string(),
      titulo: z.string(),
      texto: z.string(),
    }),
    transformamos: z.strictObject({
      titulo: z.string(),
      gestores: z.strictObject({ etiqueta: z.string(), titulo: z.string(), texto: z.string() }),
      destaques: z.array(z.strictObject({ imagem, texto: z.string() })),
      sus: z.strictObject({ etiqueta: z.string(), titulo: z.string(), texto: z.string() }),
    }),
    portal: z.strictObject({ marca: z.string(), titulo: z.string(), texto: z.string(), botao, animacao }),
    apoie: z.strictObject({ titulo: z.string(), texto: z.string(), botao, animacao }),
    mensagem: z.strictObject({ titulo: z.string(), texto: z.string(), botao, animacao }),
    saude_mental: z.strictObject({
      imagem,
      etiqueta: z.string(),
      titulo: z.string(),
      texto: z.string(),
      botao,
      citacao: z.string(),
      autor: pessoa,
    }),
    parceiros: z.strictObject({ titulo: z.string(), botao, logos: z.array(imagem) }),
    transparencia: z.strictObject({ titulo: z.string(), botao, imagem }),
  }),
});

const caso = z.strictObject({
  etiqueta: z.string(),
  titulo: z.string(),
  texto: z.string(),
  indicadores: z.array(z.strictObject({ valor: z.string(), texto: z.string() })).length(3),
  marca: imagem,
});
const depoimentoPortal = z.strictObject({
  etiqueta: z.string(),
  foto: imagem,
  citacao: z.string(),
  autor: z.strictObject({ nome: z.string(), descricao: z.string() }),
  resumo: z.string(),
});
const recurso = z.strictObject({
  etiqueta: z.string(),
  titulo: z.string(),
  texto: z.string(),
  botao,
  animacao,
  caso,
  depoimento: depoimentoPortal,
});

const portal = defineCollection({
  loader: pastaPorIdioma('portal-impulso'),
  schema: z.strictObject({
    seo,
    hero: z.strictObject({ marca: z.string(), titulo: z.string(), texto: z.string(), animacao }),
    cuidado_ativo: recurso,
    mensagem: recurso,
    gestao: z.strictObject({ titulo: z.string(), itens: z.array(z.string()).length(3), animacao }),
  }),
});

const depoimentoFoto = z.strictObject({
  etiqueta: z.string(),
  foto: imagem,
  citacao: z.string(),
  texto: z.string(),
});

const saudeMental = defineCollection({
  loader: pastaPorIdioma('saude-mental'),
  schema: z.strictObject({
    seo,
    hero: z.strictObject({
      marca: z.string(),
      titulo: z.string(),
      texto: z.string(),
      botao,
      dado: z.strictObject({ numero: z.string(), legenda: z.string() }),
      animacao,
    }),
    video: z.strictObject({
      titulo: z.string(),
      texto: z.string(),
      capa: imagem,
      link: z.string().nullish(),
      nota_pendente: z.string().optional(),
    }),
    como_funciona: z.strictObject({
      etiqueta: z.string(),
      titulo: z.string(),
      caixas: z.array(z.strictObject({ imagem, texto: z.string() })).length(3),
    }),
    depoimentos: z.array(depoimentoFoto).length(2),
  }),
});

const pessoaCard = z.strictObject({ nome: z.string(), cargo: z.string(), foto: imagem, linkedin: destino() });

const sobreNos = defineCollection({
  loader: pastaPorIdioma('sobre-nos'),
  schema: z.strictObject({
    seo,
    hero: z.strictObject({ titulo: z.string(), texto: z.string(), botoes: z.array(botao).length(2), imagem }),
    historia: z.strictObject({
      titulo: z.string(),
      anos: z.array(z.strictObject({ ano: z.string(), texto: z.string() })).length(8),
    }),
    premios: z.strictObject({ etiqueta: z.string(), titulo: z.string(), texto: z.string(), selos: z.array(imagem) }),
    valores: z.strictObject({
      etiqueta: z.string(),
      titulo: z.string(),
      itens: z.array(z.strictObject({ titulo: z.string(), texto: z.string() })).length(4),
    }),
    conselho: z.strictObject({ etiqueta: z.string(), titulo: z.string(), pessoas: z.array(pessoaCard) }),
    time: z.strictObject({
      etiqueta: z.string(),
      titulo: z.string(),
      texto: z.string(),
      diretoria_titulo: z.string(),
      diretoria: z.array(pessoaCard),
      time_titulo: z.string(),
      membros: z.array(z.strictObject({ nome: z.string(), cargo: z.string(), foto: z.string() })),
      linkedin_rotulo: z.string(),
    }),
    vagas: z.strictObject({ titulo: z.string(), texto: z.string(), botao, imagem }),
  }),
});

const apoie = defineCollection({
  loader: pastaPorIdioma('apoie'),
  schema: z.strictObject({
    seo,
    hero: z.strictObject({
      titulo: z.string(),
      texto: z.string(),
      video_capa: imagem,
      video_link: z.string().nullish(),
      nota_pendente: z.string().optional(),
    }),
    numeros: z.strictObject({ imagem, titulo: z.string(), textos: z.array(z.string()), botao }),
    /* Faixa de imagens: "fotos" = as 3 fotos recortadas (as formas e o símbolo ficam no desenho da página). */
    seja_apoiador: z.strictObject({ titulo: z.string(), texto: z.string(), botao, imagem: imagem.optional(), fotos: z.array(imagem).optional() }),
    parceiros: z.strictObject({ etiqueta: z.string(), logos: z.array(imagem) }),
    depoimentos: z.strictObject({
      etiqueta: z.string(),
      anterior: z.string(),
      proximo: z.string(),
      itens: z.array(z.strictObject({ texto: z.string(), nome: z.string(), cargo: z.string(), logo: imagem.optional() })),
    }),
    parceria: z.strictObject({ imagem, titulo: z.string(), texto: z.string(), botao }),
    doacao: z.strictObject({
      titulo: z.string(),
      valores: z.array(z.strictObject({ valor: z.string().nullish(), texto: z.string() })),
      valor_pendente: z.string(),
      pix: z.strictObject({
        instrucao: z.string(),
        ou: z.string(),
        botao: z.string(),
        copiado: z.string(),
        sem_codigo: z.string(),
        qr_pendente: z.string(),
        qr_descricao: z.string(),
        /* Nota pequena embaixo do botão (opcional). Ex.: aviso de que o Pix só funciona com conta no Brasil. */
        nota: z.string().nullish(),
        /* E-mail que aparece como link no fim da nota (opcional). */
        nota_email: destino('mailto:'),
        /* Código Pix "copia e cola", copiado do aplicativo do banco. O QR code é gerado dele no build; código inválido para o build. */
        codigo: z.string().trim().nullish().superRefine((c, ctx) => {
          for (const erro of c ? [...errosPix(c), ...errosRecebedorPix(c)] : []) ctx.addIssue({ code: 'custom', message: `Código Pix inválido: ${erro}` });
        }),
      }),
    }),
  }),
});

const transparencia = defineCollection({
  loader: pastaPorIdioma('transparencia'),
  schema: z.strictObject({
    seo,
    /* Colagem da abertura: "fotos" = as 2 fotos recortadas (círculo e forma ficam no desenho da página). */
    hero: z.strictObject({ titulo: z.string(), texto: z.string(), imagem: imagem.optional(), fotos: z.array(imagem).optional() }),
    relatorios: z.strictObject({
      titulo: z.string(),
      texto: z.string(),
      animacao,
      atual: z.strictObject({ titulo: z.string(), botao }),
      anteriores: z.array(z.strictObject({ titulo: z.string(), links: z.array(botao) })),
    }),
    documentos: z.strictObject({
      etiqueta: z.string(),
      ver_por_ano: z.string(),
      fechar: z.string(),
      baixar: z.string(),
      itens: z.array(
        z.strictObject({
          titulo: z.string(),
          /* documento único: link do arquivo (vazio = pendente) */
          link: z.string().nullish(),
          /* documento com vários anos: lista de anos (aberta ou fechada ao carregar) */
          anos: z.array(botao).optional(),
          anos_abertos: z.boolean().optional(),
          nota_pendente: z.string().optional(),
        }),
      ),
    }),
    apoiadores: z.strictObject({ etiqueta: z.string(), titulo: z.string(), logos: z.array(imagem) }),
  }),
});

export const collections = { comum, home, portal, 'saude-mental': saudeMental, 'sobre-nos': sobreNos, apoie, transparencia };
