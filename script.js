(function(){
  'use strict';

  const MINUTES_IN_CYCLE = 90;
  const DEFAULT_SLEEP_LATENCY_MIN = 15;

  function timeToMinutes(hhmm) {
    if (!hhmm || !/^[0-2]\d:[0-5]\d$/.test(hhmm)) return null;
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  function minutesToTime(total) {
    const minutesInDay = 24 * 60;
    total = ((total % minutesInDay) + minutesInDay) % minutesInDay;
    const h = Math.floor(total / 60);
    const m = total % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  function formatHoursMinutes(totalMinutes) {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    if (h === 0) return `${m} min`;
    if (m === 0) return `${h} h`;
    return `${h} h ${m} min`;
  }

  function calcularDespertar(horaDeitarMin, opcoes) {
    const { maxMinutos, considerarLatencia } = opcoes;
    const latencia = considerarLatencia ? DEFAULT_SLEEP_LATENCY_MIN : 0;
    const inicioSono = horaDeitarMin + latencia;
    const resultados = [];

    let ciclos = 1;
    while (ciclos * MINUTES_IN_CYCLE <= maxMinutos) {
      const sonoTotal = ciclos * MINUTES_IN_CYCLE;
      const despertar = inicioSono + sonoTotal;
      resultados.push({
        hora: minutesToTime(despertar),
        ciclos,
        sonoTotal,
        latencia
      });
      ciclos++;
    }
    return resultados;
  }

  function calcularHoraDeitar(horaAcordarMin, opcoes) {
    const { maxMinutos, considerarLatencia } = opcoes;
    const latencia = considerarLatencia ? DEFAULT_SLEEP_LATENCY_MIN : 0;
    const resultados = [];

    let ciclos = 1;
    while (ciclos * MINUTES_IN_CYCLE <= maxMinutos) {
      const sonoTotal = ciclos * MINUTES_IN_CYCLE;
      const deitar = horaAcordarMin - sonoTotal - latencia;
      resultados.push({
        hora: minutesToTime(deitar),
        ciclos,
        sonoTotal,
        latencia
      });
      ciclos++;
    }
    resultados.sort((a, b) => timeToMinutes(a.hora) - timeToMinutes(b.hora));
    return resultados;
  }

  function renderResultados(lista, tipo) {
    const container = document.getElementById('resultado');
    if (!container) return;
    container.innerHTML = '';

    if (!lista || lista.length === 0) {
      container.innerHTML = '<p class="text-sm text-slate-400">Sem resultados no intervalo selecionado.</p>';
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-2 md:grid-cols-3 gap-2.5 mt-2';

    const groupTitle = document.createElement('div');
    groupTitle.className = 'text-slate-400 font-semibold mt-4 mb-2';
    groupTitle.textContent = tipo === 'despertar' ? 'Acordar por volta de' : 'Deitar por volta de';
    container.appendChild(groupTitle);

    lista.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'bg-white border border-slate-200 rounded-xl p-3 transition-colors duration-300 dark:bg-slate-900 dark:border-white/10';

      const timeEl = document.createElement('div');
      timeEl.className = 'text-xl font-bold';
      timeEl.textContent = item.hora;

      const meta = document.createElement('div');
      meta.className = 'text-xs text-slate-600 dark:text-slate-400';
      meta.textContent = `${item.ciclos} ciclo${item.ciclos > 1 ? 's' : ''} \u00b7 ${formatHoursMinutes(item.sonoTotal)} de sono${item.latencia ? ' + ~' + item.latencia + ' min para adormecer' : ''}`;

      card.appendChild(timeEl);
      card.appendChild(meta);
      grid.appendChild(card);
    });

    container.appendChild(grid);
  }

  const modoDormirBtn = document.getElementById('modo-dormir');
  const modoAcordarBtn = document.getElementById('modo-acordar');
  const panelDormir = document.getElementById('panel-dormir');
  const panelAcordar = document.getElementById('panel-acordar');
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');

  function setModo(modo) {
    const isDormir = modo === 'dormir';
    const activeClasses = ['bg-slate-800', 'ring-2', 'ring-violet-500'];
    const inactiveClasses = ['bg-transparent', 'ring-0'];

    function applyState(btn, active) {
      btn.classList.remove(...(active ? inactiveClasses : activeClasses));
      btn.classList.add(...(active ? activeClasses : inactiveClasses));
    }

    applyState(modoDormirBtn, isDormir);
    applyState(modoAcordarBtn, !isDormir);

    panelDormir.classList.toggle('hidden', !isDormir);
    panelAcordar.classList.toggle('hidden', isDormir);
    document.getElementById('resultado').innerHTML = '';
  }

  modoDormirBtn.addEventListener('click', () => setModo('dormir'));
  modoAcordarBtn.addEventListener('click', () => setModo('acordar'));

  document.getElementById('calcular').addEventListener('click', () => {
    const maxMinutos = Number(document.getElementById('maxSono').value || 540);
    const considerarLatencia = document.getElementById('considerarAdormecer').checked;

    if (!panelDormir.classList.contains('hidden')) {
      const hhmm = document.getElementById('horaDormir').value;
      const min = timeToMinutes(hhmm);
      if (min == null) return alert('Informe um horário válido para deitar.');
      const res = calcularDespertar(min, { maxMinutos, considerarLatencia });
      renderResultados(res, 'despertar');
    } else {
      const hhmm = document.getElementById('horaAcordar').value;
      const min = timeToMinutes(hhmm);
      if (min == null) return alert('Informe um horário válido para acordar.');
      const res = calcularHoraDeitar(min, { maxMinutos, considerarLatencia });
      renderResultados(res, 'deitar');
    }
  });

  document.getElementById('limpar').addEventListener('click', () => {
    document.getElementById('resultado').innerHTML = '';
  });

  function applyTheme(theme) {
    const root = document.documentElement;
    const body = document.body;
    if (theme === 'dark') {
      root.classList.add('dark');
      body.classList.add('dark');
      if (themeIcon) themeIcon.textContent = '🌞';
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
      if (themeIcon) themeIcon.textContent = '🌙';
    }
  }

  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) {
    applyTheme(savedTheme);
  } else {
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const isDark = document.documentElement.classList.contains('dark') || document.body.classList.contains('dark');
      const next = isDark ? 'light' : 'dark';
      localStorage.setItem('theme', next);
      applyTheme(next);
    });
  }

  setModo('dormir');
})();


