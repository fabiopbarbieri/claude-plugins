/* fabio-claude-plugins site: copy buttons and the three live boards.
   Every board renders a poster state first, so the page reads the same without motion. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still');
  if (still) document.documentElement.classList.add('still');
  const EASE = 'cubic-bezier(.16,1,.3,1)';
  const icon = (id, cls = '') => '<svg class="i ' + cls + '" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  /* copy a command */
  $$('[data-copy]').forEach(btn => {
    const label = $('span', btn), idle = label.textContent;
    btn.addEventListener('click', async () => {
      const src = $(btn.dataset.copy);
      try { await navigator.clipboard.writeText(src.dataset.text); }
      catch { const r = document.createRange(); r.selectNodeContents(src); const s = getSelection(); s.removeAllRanges(); s.addRange(r); label.textContent = btn.dataset.sel; setTimeout(() => { label.textContent = idle; }, 2600); return; }
      label.textContent = btn.dataset.ok; btn.dataset.done = '';
      setTimeout(() => { label.textContent = idle; delete btn.dataset.done; }, 1600);
    });
  });

  /* move a strip to another bay, FLIP */
  function fly(el, to, anim, first) {
    const a = el.getBoundingClientRect();
    first ? to.prepend(el) : to.append(el);
    if (!anim) return;
    const b = el.getBoundingClientRect();
    el.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)' }, { transform: 'none' }], { duration: 650, easing: EASE });
  }

  /* plays a list of steps; each step draws one event and returns how long to hold it */
  function drive(root, sim) {
    let i = 0, timer = 0, on = false, wanted = true;
    const toggle = $('[data-act="toggle"]', root);
    const jump = n => { sim.reset(); for (i = 0; i < n; i++) sim.steps[i](false); };
    const tick = () => {
      if (!on) return;
      if (i >= sim.steps.length) { timer = setTimeout(() => { jump(0); tick(); }, sim.rest || 3500); return; }
      timer = setTimeout(tick, sim.steps[i++](true) || 900);
    };
    const play = () => { if (on || still || !wanted) return; on = true; tick(); };
    const pause = () => { on = false; clearTimeout(timer); };
    const label = () => { if (toggle) { $('span', toggle).textContent = still ? toggle.dataset.step : wanted ? toggle.dataset.pause : toggle.dataset.play; $('use', toggle).setAttribute('href', still || !wanted ? '#i-play' : '#i-pause'); } };
    jump(sim.poster);
    label();
    if (toggle) toggle.addEventListener('click', () => {
      if (still) { if (i >= sim.steps.length) jump(0); else sim.steps[i++](false); return; }
      wanted = !wanted; wanted ? play() : pause(); label();
    });
    if (!still) new IntersectionObserver(([e]) => (e.isIntersecting ? play() : pause()), { threshold: .2 }).observe(root);
    return {
      restart(next) { pause(); if (next) sim = next; wanted = true; label(); jump(0); if (still) { for (; i < sim.steps.length;) sim.steps[i++](false); } else play(); },
    };
  }

  const clock = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const say = (root, k, text, code) => { $('.caption .k', root).textContent = k; const x = $('.caption .x', root); x.textContent = text; x.classList.toggle('code', !!code); };
  $$('[data-pan="end"]').forEach(p => { p.scrollLeft = p.scrollWidth; });

  /* ───────── agents-progress ───────── */
  const A = $('[data-sim="agents"]');
  if (A) {
    const PLATE = { planned: 'Planejados', running: 'Em execução', finished: 'Concluídos' };
    const TIER = { green: 'light · Haiku', buff: 'careful · Opus', coral: 'heavy · Opus', blue: 'medium · Sonnet' };
    const T = [
      { n: 1, title: 'Mapear os caminhos da exportação', c: 'green', model: 'Haiku 5.5 medium', notes: ['listando as rotas', 'seguindo os exportadores', 'conferindo quem chama', '6 pontos de entrada listados'], ctx: 42, tok: 84, cost: .04, sec: 95 },
      { n: 2, title: 'Projetar o escritor de CSV', c: 'buff', model: 'Opus 5.5 high', notes: ['lendo o código da exportação', 'comparando dois layouts', 'esboçando a API', 'conferindo casos de borda', 'API definida'], ctx: 24, tok: 239, cost: .41, sec: 95 },
      { n: 3, title: 'Auditar os limites de upload', c: 'coral', model: 'Opus 5.5 xhigh', notes: ['procurando os limites', 'lendo as checagens de tamanho', 'testando arquivos grandes', 'conferindo o proxy', 'limites anotados'], ctx: 47, tok: 475, cost: .875, sec: 350 },
      { n: 4, title: 'Implementar o escritor de CSV', c: 'blue', model: 'Sonnet 5.5 high', notes: ['criando o módulo', 'escrevendo o cabeçalho', 'gravando linhas em disco', 'escapando as aspas', 'adicionando testes', 'testes passam'], ctx: 68, tok: 682, cost: .64, sec: 560 },
      { n: 5, title: 'Documentar as flags da exportação', c: 'green', model: 'Haiku 5.5 medium', notes: ['lendo as flags', 'escrevendo a tabela', 'flags documentadas'], ctx: 30, tok: 60, cost: .03, sec: 70 },
    ];
    const stage = $('.stage', A);
    stage.innerHTML =
      '<div class="strip band" data-c="violet" hidden><div class="tab">' + icon('dot', 'solid') + '</div><div class="body cells">' +
      '<div><span class="lbl">Fluxo</span><span class="val">Entregar a exportação CSV</span></div>' +
      '<div><span class="lbl">Aceitas</span><span class="boxes-row" data-k="boxes">' + '<i></i>'.repeat(5) + '</span></div>' +
      '<div><span class="lbl">Tarefas</span><span class="val" data-k="tasks">0/5</span></div>' +
      '<div><span class="lbl">Concluído</span><span class="val" data-k="pct">0%</span></div>' +
      '<div><span class="lbl">Equipe</span><span class="val">×5</span></div></div></div>' +
      '<div class="bays">' + ['planned', 'running', 'finished'].map(b =>
        '<section class="bay"><h3 class="plate"><span>' + PLATE[b] + '</span><span data-n="' + b + '">0</span></h3><div class="slot" data-bay="' + b + '" data-empty="nenhum"></div></section>').join('') + '</div>';
    const band = $('.band', stage), bay = Object.fromEntries($$('[data-bay]', stage).map(e => [e.dataset.bay, e]));
    const el = {};
    const count = () => $$('[data-n]', stage).forEach(s => (s.textContent = bay[s.dataset.n].children.length));
    const setBand = d => {
      $('[data-k="tasks"]', band).textContent = d + '/5'; $('[data-k="pct"]', band).textContent = d * 20 + '%';
      $$('[data-k="boxes"] i', band).forEach((b, k) => b.classList.toggle('on', k < d));
    };
    const mark = (t, state) => {
      const e = el[t.n]; e.dataset.state = state;
      $('.st use', e).setAttribute('href', '#i-' + { planned: 'clock', running: 'dot', finished: 'check' }[state]);
      $('.st', e).classList.toggle('solid', state === 'running');
      $('.m', e).textContent = state === 'planned' ? TIER[t.c] : t.model;
    };
    const step = (t, d) => {
      const e = el[t.n], f = d / t.notes.length;
      $$('.boxes-row i', e).forEach((b, k) => b.classList.toggle('on', k < d));
      $('.pc', e).textContent = Math.round(f * 100) + '% · ' + d + '/' + t.notes.length;
      $('.nt', e).textContent = d ? t.notes[d - 1] : '';
      $('.f', e).textContent = 'ctx ' + Math.round(t.ctx * f) + '% · ' + Math.round(t.tok * f) + 'k · ≈$' + (t.cost * f).toFixed(2) + ' · ' + clock(t.sec * f);
    };
    const reset = () => {
      band.hidden = true; setBand(0); Object.values(bay).forEach(b => (b.innerHTML = ''));
      T.forEach(t => {
        el[t.n] = h('<article class="strip run" data-c="' + t.c + '"><div class="tab">' + t.n + '</div><div class="body">' +
          '<div class="t"><span>' + t.title + '</span>' + icon('clock', 'st') + '</div><div class="m soft"></div>' +
          '<div class="s"><span class="boxes-row">' + '<i></i>'.repeat(t.notes.length) + '</span><span class="pc"></span><span class="nt soft"></span></div>' +
          '<div class="f soft"></div></div></article>');
      });
      count(); say(A, '', '');
    };
    const S = [];
    const by = n => T[n - 1];
    S.push(() => { say(A, '', 'Você: “Entregue a exportação CSV: divida em tarefas e passe para subagentes.”'); return 2200; });
    S.push(a => { band.hidden = false; T.forEach(t => { mark(t, 'planned'); bay.planned.append(el[t.n]); }); count(); say(A, '1', 'O Claude reporta o plano pela ferramenta progress. A faixa aparece.'); return 2600; });
    const start = (...ns) => S.push(a => { ns.forEach(n => { mark(by(n), 'running'); step(by(n), 0); fly(el[n], bay.running, a); }); count(); say(A, '2', 'Cada subagente recebe o pedido de reportar os próprios passos.'); return 1900; });
    const tick = (n, d) => S.push(a => {
      const t = by(n); step(t, d);
      if (d === t.notes.length) { mark(t, 'finished'); fly(el[n], bay.finished, a, true); count(); }
      say(A, '2', 'step { done: ' + d + ', total: ' + t.notes.length + ', note: "' + t.notes[d - 1] + '" }', true); return 850;
    });
    const accept = d => S.push(() => { setBand(d); say(A, '3', 'O Claude aceita o resultado e reporta. Tarefas ' + d + '/5.'); return 1500; });
    start(1, 2);
    [[1, 1], [2, 1], [1, 2], [2, 2], [1, 3], [2, 3], [1, 4]].forEach(p => tick(...p)); accept(1);
    tick(2, 4); tick(2, 5); accept(2);
    start(3, 4);
    [[3, 1], [4, 1], [4, 2], [3, 2], [4, 3]].forEach(p => tick(...p));
    const poster = S.length;
    [[3, 3], [4, 4], [3, 4], [4, 5], [3, 5]].forEach(p => tick(...p)); accept(3);
    tick(4, 6); accept(4);
    start(5); tick(5, 1); tick(5, 2); tick(5, 3); accept(5);
    S.push(() => { say(A, '3', 'O fluxo é reportado como concluído. A faixa sai de cena 10 segundos depois.'); return 2800; });
    S.push(() => { band.hidden = true; return 1600; });
    const ctl = drive(A, { reset, steps: S, poster, rest: 1200 });
    $('[data-act="replay"]', A).addEventListener('click', () => ctl.restart());
  }

  /* ───────── test-progress ───────── */
  const P = $('[data-sim="tests"]');
  if (P) {
    const M = [
      { id: 'aurora-api', name: 'Aurora · API', kind: 'Maven', total: 315, fail: 0, skip: 3, sec: 48, ticks: 8 },
      { id: 'aurora-web', name: 'Aurora · Web', kind: 'Karma', total: 189, fail: 0, skip: 0, sec: 14, ticks: 6, partial: true },
      { id: 'aurora-e2e', name: 'Aurora · E2E', kind: 'Playwright', total: 40, fail: 2, skip: 0, sec: 72, ticks: 10 },
      { id: 'lumen-backend', name: 'Lumen · Backend', kind: 'Rails', total: 204, fail: 0, skip: 0, sec: 21, ticks: 5, blind: true },
      { id: 'lumen-worker', name: 'Lumen · Worker', kind: 'pytest', total: 154, fail: 1, skip: 1, sec: 41, ticks: 7 },
      { id: 'lumen-frontend', name: 'Lumen · Frontend', kind: 'Karma', total: 97, fail: 0, skip: 0, sec: 11, ticks: 4, partial: true },
      { id: 'ferramentas-lint', name: 'Ferramentas · Lint', kind: 'só o código de saída', sec: 4, ticks: 2, exit: 1 },
    ];
    const mods = $('.mods', P), tape = $('.tape', P), toast = $('.toast', P), again = $('[data-act="failed"]', P);
    const el = {};
    M.forEach(m => {
      el[m.id] = h('<article class="strip mod" data-c="paper" data-state="idle"><div class="tab">' + icon('play', 'solid') + '</div><div class="body cells">' +
        '<div class="name">' + m.name + '<small class="soft">' + m.kind + '</small></div>' +
        '<div class="prog"><div class="scale"><b></b></div><span class="pc"></span></div>' +
        '<div class="cnt"></div><div class="tm soft"></div></div></article>');
      mods.append(el[m.id]);
    });
    const failed = m => m.exit || m.fail > 0;
    const paint = (m, k) => {
      const e = el[m.id], f = Math.min(1, k / m.ticks), done = k >= m.ticks, idle = k < 0;
      const state = idle ? 'idle' : !done ? 'running' : failed(m) ? 'failed' : 'passed';
      e.dataset.state = state; e.dataset.c = { idle: 'paper', running: 'buff', failed: 'pink', passed: 'green' }[state];
      $('.tab use', e).setAttribute('href', '#i-' + { idle: 'play', running: 'stop', failed: 'x', passed: 'check' }[state]);
      $('.tab .i', e).classList.toggle('solid', state === 'idle' || state === 'running');
      const scale = $('.scale', e), pc = $('.pc', e), cnt = $('.cnt', e);
      $('.tm', e).textContent = idle ? '' : clock(m.sec * f);
      if (idle) { scale.className = 'scale'; scale.style.setProperty('--v', 0); pc.textContent = ''; cnt.textContent = ''; return null; }
      if (!m.total) { scale.className = 'scale unknown'; scale.style.setProperty('--v', 0); pc.textContent = ''; cnt.innerHTML = done ? '<span><b>exit ' + m.exit + '</b></span>' : '<span class="soft">sem contagem</span>'; return null; }
      const res = Math.round(m.total * f), ko = Math.round(m.fail * f), sk = Math.round(m.skip * f), ok = res - ko - sk;
      const knows = !m.blind || done;
      scale.className = 'scale' + (knows ? '' : ' unknown'); scale.style.setProperty('--v', knows ? f : 0);
      pc.textContent = knows ? (m.partial && !done ? '~' : '') + Math.round(f * 100) + '%' : '';
      cnt.innerHTML = '<span>' + icon('check') + ok + '</span>' + (ko ? '<span><b>' + icon('x') + ko + '</b></span>' : '') + (sk ? '<span>' + icon('skip') + sk + '</span>' : '');
      return { scope: m.kind.toLowerCase() + ':' + m.id, total: knows ? m.total : null, resolved: res, passed: ok, failed: ko, skipped: sk, final: done, totalStable: !(m.partial && !done) && knows, phase: done ? 'finished' : 'executing' };
    };
    const tally = set => {
      const done = M.filter(m => set.get(m.id) >= m.ticks);
      $('.tally', P).innerHTML = '<span class="ok">' + done.filter(m => !failed(m)).length + '</span>/<span class="ko">' + done.filter(failed).length + '</span>/<span class="all">' + M.length + '</span>';
    };
    const feed = snap => {
      const line = Object.entries(snap).map(([k, v]) => '"' + k + '":<i>' + JSON.stringify(v) + '</i>').join(',');
      tape.append(h('<p><b>@@TEST_PROGRESS@@</b>{' + line + '}</p>'));
      while (tape.children.length > 5) tape.firstElementChild.remove();
    };
    const build = (ids, intro) => {
      const at = new Map(M.map(m => [m.id, ids.includes(m.id) ? -1 : m.ticks]));
      const S = [];
      S.push(() => { ids.forEach(id => at.set(id, 0)); M.forEach(m => paint(m, at.get(m.id))); tally(at); toast.hidden = true; again.disabled = true; say(P, '1', intro); return 2200; });
      const last = Math.max(...M.filter(m => ids.includes(m.id)).map(m => m.ticks));
      let poster = 1;
      for (let k = 1; k <= last; k++) {
        if (k === 4) poster = S.length + 1;
        S.push(() => {
          const live = M.filter(m => ids.includes(m.id) && at.get(m.id) < m.ticks);
          live.forEach(m => at.set(m.id, k));
          const snaps = live.map(m => paint(m, k)).filter(Boolean);
          if (snaps.length) feed(snaps[k % snaps.length]);
          tally(at);
          say(P, k % 4 < 2 ? '2' : '3', k % 4 < 2 ? 'O adaptador escreve no stdout um retrato cumulativo a cada evento.' : 'O coletor troca o retrato do mesmo scope e soma os scopes distintos.');
          return 1150;
        });
      }
      S.push(() => { toast.hidden = false; again.disabled = false; say(P, '4', 'Tudo terminou e algo falhou: o painel abre no log do primeiro módulo com falha e sai uma notificação.'); return 5200; });
      return { steps: S, poster, rest: 800, reset: () => { tape.innerHTML = ''; M.forEach(m => { at.set(m.id, ids.includes(m.id) ? -1 : m.ticks); paint(m, at.get(m.id)); }); tally(at); toast.hidden = true; again.disabled = true; say(P, '', ''); } };
    };
    const all = () => build(M.map(m => m.id), 'O coletor inicia cada módulo em segundo plano, com o comando do cadastro.');
    const ctl = drive(P, all());
    $('[data-act="all"]', P).addEventListener('click', () => ctl.restart(all()));
    again.addEventListener('click', () => ctl.restart(build(M.filter(failed).map(m => m.id), 'Só os módulos que falharam rodam de novo; os outros ficam como estavam.')));
  }

  /* ───────── better-compact ───────── */
  const C = $('[data-sim="compact"]');
  if (C) {
    const gauge = $('.gauge', C), who = $('.who', C), hand = $('.handoff', C), plain = $('.plain', C), items = $$('.handoff li > i', C);
    const read = $('.read b', C), secs = $('[data-k="secs"]', C);
    const fill = (v, c = 0) => { gauge.style.setProperty('--v', v / 100); gauge.style.setProperty('--c', c / 100); read.textContent = v >= 96 ? 'no limite' : v >= 90 ? 'acima do gatilho' : 'abaixo do gatilho'; };
    const ticks = n => items.forEach((b, k) => b.classList.toggle('on', k < n));
    const reset = () => { fill(18); who.hidden = hand.hidden = plain.hidden = true; who.dataset.c = 'violet'; ticks(0); secs.textContent = ''; say(C, '', ''); };
    const make = sc => {
      const S = [];
      S.push(() => { fill(46); say(C, '', 'A conversa cresce a cada turno.'); return 1500; });
      S.push(() => { fill(74); return 1300; });
      if (sc === 'end') {
        S.push(() => { fill(92); say(C, '1', 'O turno termina com os tokens acima do gatilho: limite de autocompact menos a margem.'); return 2800; });
        S.push(() => { who.hidden = false; secs.textContent = ''; say(C, '2', 'O mod abre um fork para escrever o prompt. Se você começar outro turno, ele desiste.'); return 2600; });
      } else {
        S.push(() => { fill(96); say(C, '1', 'No meio do turno, o Claude Code dispara a compactação automática.'); return 2600; });
        S.push(() => { who.hidden = false; secs.textContent = ''; say(C, '2', 'O hook do mod entra antes: um fork relê a conversa inteira, sem ferramentas.'); return 2600; });
      }
      if (sc === 'fail') {
        S.push(() => { secs.textContent = '60 s…'; say(C, '2', 'O fork não responde, volta vazio, dá erro ou passa do teto de 180 s.'); return 1700; });
        S.push(() => { secs.textContent = '180 s: teto'; who.dataset.c = 'pink'; return 2200; });
        const poster = S.length;
        S.push(() => { who.hidden = true; plain.hidden = false; fill(0, 14); say(C, '3', 'O mod sai da frente e a compactação normal acontece, com o resumo genérico.'); return 4200; });
        return { steps: S, poster, reset };
      }
      S.push(() => { hand.hidden = false; ticks(2); secs.textContent = 'escrevendo…'; say(C, '2', 'O fork escreve o prompt: o que esta conversa não pode perder.'); return 1200; });
      [4, 6].forEach(n => S.push(() => { ticks(n); return 1000; }));
      const poster = S.length;
      [8, 10].forEach(n => S.push(() => { ticks(n); return 1000; }));
      S.push(() => { secs.textContent = 'pronto'; say(C, '3', sc === 'end' ? 'O mod chama a compactação com esse prompt.' : 'A compactação segue com esse prompt como instrução.'); return 2600; });
      S.push(() => { who.hidden = true; fill(0, 14); say(C, '3', 'O resumo nasce guiado pelo prompt, e a conversa continua.'); return 2400; });
      S.push(() => { fill(22, 14); return 2600; });
      return { steps: S, poster, reset };
    };
    const ctl = drive(C, make('mid'));
    const tabs = $$('[data-sc]', C);
    tabs.forEach(t => t.addEventListener('click', () => { tabs.forEach(o => o.setAttribute('aria-pressed', String(o === t))); ctl.restart(make(t.dataset.sc)); }));
  }
})();
