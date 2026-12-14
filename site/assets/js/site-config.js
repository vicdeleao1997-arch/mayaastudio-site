/* Configuração das portas de entrada (MAYAA STUDIO, 14/12/2026).
   Data ou link vazios: a página mantém «em breve» e o botão de aviso no WhatsApp.
   Preencha data (ex.: "20/01 às 19h") e link de pagamento só com OK do Victor. */
window.MAYAA_CONFIG = {
  aula:  { preco: "R$ 97",      data: "", link: "" },
  grupo: { preco: "R$ 297/mês", data: "", link: "" },
  mapa:  { preco: "a partir de R$ 1.490, abatido na implantação" }
};
(function () {
  function aplicar() {
    var cfg = window.MAYAA_CONFIG || {};
    document.querySelectorAll("[data-cfg-data]").forEach(function (el) {
      var item = cfg[el.getAttribute("data-cfg-data")];
      if (item && item.data) el.textContent = item.data;
    });
    document.querySelectorAll("[data-cfg-link]").forEach(function (el) {
      var item = cfg[el.getAttribute("data-cfg-link")];
      if (item && item.link) { el.href = item.link; el.textContent = "Garantir a vaga \u2197"; }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", aplicar); else aplicar();
})();
