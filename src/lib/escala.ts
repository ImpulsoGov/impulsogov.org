/* Escala da página: entre 1200px e 1728px a página é reduzida na mesma proporção, para ficar igual ao Figma
 * (ajuste intencional). Roda no <head>, antes de a página aparecer, para não "pular" de tamanho.
 *
 * Fica aqui, como texto, porque a Content-Security-Policy (src/csp.ts) precisa do hash exato deste script:
 * o Astro não calcula hash de script inline ("is:inline"). Mudou o texto, o hash muda junto no build. */
export const SCRIPT_ESCALA = `(function () {
  var raiz = document.documentElement;
  function escalar() {
    var w = window.innerWidth;
    var escala = w >= 1200 && w < 1728 ? w / 1728 : 1;
    raiz.style.zoom = escala < 1 ? String(escala) : '';
    /* fator de escala em CSS (--escala), para letras pequenas não ficarem abaixo de 12px (identidade.css) */
    raiz.style.setProperty('--escala', String(escala));
  }
  escalar();
  window.addEventListener('resize', escalar);
})();`;
