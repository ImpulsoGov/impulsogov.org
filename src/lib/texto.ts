/* Pequenas marcações que podem ser usadas nos textos dos arquivos de conteúdo:
 *   **palavras**            → negrito
 *   [azul]palavras[/azul]   → palavras na cor azul (também: verde, laranja, azul-claro)
 *   Uma quebra de linha no arquivo vira quebra de linha no site.
 */
const escapar = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function formatar(texto?: string | null): string {
  if (!texto) return '';
  return escapar(texto.replace(/\n$/, ''))
    .replace(/\*\*(.+?)\*\*/gs, '<b>$1</b>')
    .replace(/\[(azul|verde|laranja|azul-claro)\](.+?)\[\/\1\]/gs, '<span class="destaque-$1">$2</span>');
}

/** Texto sem marcações (para alt, title, descrições). */
export function textoSimples(texto?: string | null): string {
  if (!texto) return '';
  return texto.replace(/\*\*(.+?)\*\*/gs, '$1').replace(/\[(azul|verde|laranja|azul-claro)\](.+?)\[\/\1\]/gs, '$2').replace(/\s*\n\s*/g, ' ').trim();
}
