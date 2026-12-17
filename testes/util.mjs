import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

export const RAIZ = fileURLToPath(new URL('..', import.meta.url));
export const caminho = (...partes) => join(RAIZ, ...partes);
export const rel = (abs) => relative(RAIZ, abs).replaceAll('\\', '/');

/** Lista arquivos (recursivo), em caminhos absolutos. */
export function listar(pasta, filtro = () => true) {
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const abs = join(pasta, e.name);
    if (e.isDirectory()) return listar(abs, filtro);
    return filtro(abs) ? [abs] : [];
  });
}

export const tamanho = (abs) => statSync(abs).size;

/** Arquivos de conteúdo: [{ idioma, pagina, arquivo, dados }] */
export function conteudos() {
  return ['pt', 'en'].flatMap((idioma) =>
    listar(caminho('src/content', idioma), (a) => a.endsWith('.yaml')).map((arquivo) => ({
      idioma,
      pagina: arquivo.split(/[\\/]/).pop().replace('.yaml', ''),
      arquivo,
      dados: parse(readFileSync(arquivo, 'utf8')),
    })),
  );
}

/** Percorre um objeto do YAML e devolve [{ chave, valor, trilha }] de todos os textos. */
export function textos(obj, trilha = []) {
  if (typeof obj === 'string') return [{ chave: trilha.at(-1), valor: obj, trilha: trilha.join('.') }];
  if (Array.isArray(obj)) return obj.flatMap((v, i) => textos(v, [...trilha, String(i)]));
  if (obj && typeof obj === 'object') return Object.entries(obj).flatMap(([k, v]) => textos(v, [...trilha, k]));
  return [];
}

export const vercel = () => JSON.parse(readFileSync(caminho('vercel.json'), 'utf8'));
