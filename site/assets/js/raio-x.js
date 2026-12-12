/* Raio-X de IA da MAYAA. Tudo roda no navegador: nenhuma resposta é guardada nem enviada.
   Só vai para o Victor se a pessoa clicar no botão do WhatsApp e mandar a mensagem. */
(function () {
  'use strict';

  var DIAS_UTEIS = 21;        // dias úteis por mês
  var HORAS_MES = 168;        // 21 dias × 8 horas
  var FATOR = 0.5;            // só metade da tarefa repetida entra na conta (estimativa conservadora)
  var WA = 'https://wa.me/5511973247445?text=';

  var PESSOAS = { p1: 1, p2: 2, p6: 6, p11: 11, p20: 20 };
  var HORAS_DIA = { h0: 0.25, h1: 0.5, h2: 1, h3: 2 };
  var CUSTO = { c1: 2000, c2: 3000, c3: 5000, c4: 8000 };
  var AREA = {
    atendimento: { nome: 'Atendimento e vendas', comeco: 'Eu começaria pelo atendimento: um agente que responde no WhatsApp fora do horário, entende o que o cliente quer e marca horário com o seu vendedor.' },
    marketing: { nome: 'Marketing', comeco: 'Eu começaria pelo marketing: relatório das campanhas pronto toda segunda e aviso quando um anúncio gasta sem trazer contato.' },
    operacao: { nome: 'Operação e financeiro', comeco: 'Eu começaria pela operação: o lead do anúncio caindo direto no CRM e a conferência de planilha e pedido saindo da mão do time.' },
    gestao: { nome: 'Gestão', comeco: 'Eu começaria pela gestão: um resumo do dia e os números da semana chegando no seu WhatsApp, sem ninguém montar planilha.' }
  };
  var NIVEIS = ['', 'Tudo na mão', 'IA solta', 'Primeiras rotinas', 'Rotinas com regra', 'Agentes rodando'];
  var NIVEL_TXT = [
    '',
    'Quase tudo depende de alguém lembrar e fazer. Há bastante espaço para tirar tarefa da mão do time.',
    'O time já usa IA, mas cada um do seu jeito. O ganho aparece quando uma tarefa vira rotina com regra.',
    'Algumas tarefas já rodam com IA. O próximo passo é escrever as regras e medir o resultado de cada uma.',
    'Vocês já têm rotinas com regra. Dá para passar uma rotina inteira para um agente, com aprovação no começo.',
    'A empresa já trabalha com agentes. O foco agora é segurança, teste e acompanhamento mensal.'
  ];

  function fmtReais(v) {
    return 'R$ ' + v.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  }
  function fmtNum(v) {
    return v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  }

  // resp: { pessoas, horas, custo, area, resposta, uso, processo, regra } com os valores das opções
  function calcular(resp) {
    var pessoas = PESSOAS[resp.pessoas];
    var horasDia = HORAS_DIA[resp.horas];
    var custo = CUSTO[resp.custo];
    if (pessoas == null || horasDia == null || custo == null || !AREA[resp.area]) throw new Error('resposta incompleta');
    var pontos = ['resposta', 'uso', 'processo', 'regra'].reduce(function (s, k) {
      var v = Number(resp[k]);
      if (!(v >= 0 && v <= 3)) throw new Error('resposta incompleta: ' + k);
      return s + v;
    }, 0);
    var horasMes = Math.floor(pessoas * horasDia * DIAS_UTEIS * FATOR);   // arredonda para baixo
    var valorHora = custo / HORAS_MES;
    var reaisMes = Math.floor((horasMes * valorHora) / 10) * 10;          // para baixo, de 10 em 10
    var nivel = Math.min(5, 1 + Math.floor(pontos / 3));
    var dicas = [AREA[resp.area].comeco];
    if (Number(resp.processo) <= 1) dicas.push('Antes de ligar o agente, vale escrever as regras que ele vai seguir. Isso entra no passo «Ensinar» do método.');
    if (Number(resp.regra) === 0) dicas.push('E faça uma regra de uso de IA para o time, por causa da LGPD, antes de dar acesso a qualquer dado de cliente.');
    return {
      pessoas: pessoas, horasDia: horasDia, custo: custo,
      horasMes: horasMes, valorHora: Math.round(valorHora * 100) / 100, reaisMes: reaisMes,
      pontos: pontos, nivel: nivel, nivelNome: NIVEIS[nivel], nivelTexto: NIVEL_TXT[nivel],
      area: AREA[resp.area].nome, dicas: dicas
    };
  }

  function mensagem(r) {
    return 'Oi Victor, fiz o raio-X de IA no site. Resultado: nível ' + r.nivel + ' de 5 (' + r.nivelNome + '). ' +
      'Estimativa: ' + r.horasMes + ' horas e ' + fmtReais(r.reaisMes) + ' por mês em tarefa repetida. ' +
      'Área que mais pesa: ' + r.area + '. Quero o diagnóstico grátis.';
  }

  window.RaioX = { calcular: calcular, mensagem: mensagem, linkWhatsApp: function (r) { return WA + encodeURIComponent(mensagem(r)); } };

  var form = document.getElementById('rx-form');
  if (!form) return;
  var steps = Array.prototype.slice.call(form.querySelectorAll('.rx__step'));
  var bar = document.getElementById('rx-bar');
  var count = document.getElementById('rx-count');
  var prev = document.getElementById('rx-prev');
  var next = document.getElementById('rx-next');
  var result = document.getElementById('rx-result');
  var atual = 0;

  function escolhido(i) { return !!steps[i].querySelector('input:checked'); }
  function mostrar(i) {
    atual = i;
    steps.forEach(function (s, j) { s.hidden = j !== i; });
    bar.style.width = ((i) / steps.length * 100) + '%';
    count.textContent = 'Pergunta ' + (i + 1) + ' de ' + steps.length;
    prev.disabled = i === 0;
    next.disabled = !escolhido(i);
    next.firstChild.nodeValue = i === steps.length - 1 ? 'Ver meu resultado ' : 'Próxima ';
  }
  function respostas() {
    var d = {};
    ['pessoas', 'horas', 'custo', 'area', 'resposta', 'uso', 'processo', 'regra'].forEach(function (k) {
      var el = form.querySelector('input[name="' + k + '"]:checked');
      d[k] = el ? el.value : null;
    });
    return d;
  }
  function render(r) {
    document.getElementById('rx-horas').textContent = r.horasMes + ' h';
    document.getElementById('rx-reais').textContent = fmtReais(r.reaisMes);
    document.getElementById('rx-nivel').textContent = r.nivel + ' de 5';
    document.getElementById('rx-nivel-nome').textContent = 'Nível ' + r.nivel + ': ' + r.nivelNome;
    document.getElementById('rx-nivel-txt').textContent = r.nivelTexto;
    document.getElementById('rx-formula').textContent =
      r.pessoas + ' pessoa(s) × ' + fmtNum(r.horasDia) + ' h por dia × 21 dias úteis × 50% = ' + r.horasMes + ' horas por mês (arredondado para baixo). ' +
      'Cada hora vale ' + fmtReais(r.custo) + ' ÷ 168 h = R$ ' + fmtNum(r.valorHora) + '. ' +
      r.horasMes + ' h × R$ ' + fmtNum(r.valorHora) + ' = ' + fmtReais(r.reaisMes) + ' por mês (arredondado para baixo, de 10 em 10).';
    var ul = document.getElementById('rx-dicas');
    ul.textContent = '';
    r.dicas.forEach(function (t) { var p = document.createElement('p'); p.textContent = t; ul.appendChild(p); });
    document.getElementById('rx-cta').href = WA + encodeURIComponent(mensagem(r));
  }

  form.addEventListener('change', function () { next.disabled = !escolhido(atual); });
  prev.addEventListener('click', function () { if (atual > 0) mostrar(atual - 1); });
  next.addEventListener('click', function () {
    if (!escolhido(atual)) return;
    if (atual < steps.length - 1) { mostrar(atual + 1); steps[atual].querySelector('legend').focus(); return; }
    var r = calcular(respostas());
    render(r);
    form.hidden = true;
    result.hidden = false;
    bar.style.width = '100%';
    var t = document.getElementById('rx-result-title');
    t.focus();
  });
  document.getElementById('rx-again').addEventListener('click', function () {
    form.reset();
    result.hidden = true;
    form.hidden = false;
    mostrar(0);
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  mostrar(0);
})();
