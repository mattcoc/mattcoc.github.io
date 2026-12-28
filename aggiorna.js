// Chiede a GitHub le repo pubbliche: aggiorna le date, mette quelle nuove in cima a "More projects"
// e toglie quelle eliminate o diventate private.
// Se GitHub non risponde resta la pagina così com'è, che è già completa.
const UTENTE = 'mattcoc';
const ESTENSIONI = { JavaScript: 'js', TypeScript: 'ts', Kotlin: 'kt', Java: 'java', Python: 'py', Swift: 'swift', Rust: 'rs', Go: 'go', HTML: 'html', CSS: 'css', Shell: 'sh', C: 'c', 'C++': 'cpp', 'C#': 'cs' };

const lista = document.getElementById('lista');
const albero = document.getElementById('albero');

function crea(tag, proprieta = {}, ...figli) {
  const e = Object.assign(document.createElement(tag), proprieta);
  e.append(...figli);
  return e;
}

function creaTempo(iso) {
  const giorno = iso.slice(0, 10);
  return crea('time', { dateTime: giorno, textContent: giorno });
}

function creaRiga(repo) {
  const link = crea('a', { href: `https://github.com/${UTENTE}/${encodeURIComponent(repo.name)}`, textContent: repo.name });
  const dati = crea('span', { className: 'dati' }, crea('span', { className: 'stringa', textContent: repo.language || '' }), ' ', creaTempo(repo.pushed_at));
  const riga = crea('li', { id: repo.name }, crea('h3', {}, link), crea('p', { textContent: repo.description || '' }), dati);
  riga.dataset.repo = repo.name;
  return riga;
}

function creaFile(repo) {
  const estensione = ESTENSIONI[repo.language];
  const link = crea('a', { href: `#${repo.name}` }, repo.name);
  if (estensione) link.append(crea('span', { className: 'est', textContent: `.${estensione}` }));
  return crea('li', {}, link);
}

async function aggiorna() {
  const risposta = await fetch(`https://api.github.com/users/${UTENTE}/repos?per_page=100&sort=pushed`);
  if (!risposta.ok) return;
  const inPagina = new Map([...document.querySelectorAll('[data-repo]')].map(e => [e.dataset.repo.toLowerCase(), e]));
  const pubbliche = await risposta.json();
  const nomi = new Set();
  const nuove = [];
  for (const repo of pubbliche) {
    const nome = repo.name.toLowerCase();
    nomi.add(nome);
    const elemento = inPagina.get(nome);
    if (elemento) elemento.querySelector('time').replaceWith(creaTempo(repo.pushed_at));
    else if (!repo.fork && nome !== `${UTENTE}.github.io` && nome !== UTENTE) nuove.push(repo);
  }
  const primaDellaLista = albero.querySelector(`a[href="#${lista.firstElementChild.id}"]`).parentElement;
  primaDellaLista.before(...nuove.map(creaFile));
  lista.prepend(...nuove.map(creaRiga));

  // Con 0 repo o con una pagina piena (100) l'elenco può essere incompleto: in quel caso non si toglie niente.
  if (pubbliche.length > 0 && pubbliche.length < 100) {
    for (const [nome, elemento] of inPagina) {
      if (nomi.has(nome)) continue;
      albero.querySelector(`a[href="#${elemento.id}"]`).parentElement.remove();
      elemento.remove();
    }
  }
  lista.closest('section').hidden = lista.children.length === 0;
  document.getElementById('conta').textContent = document.querySelectorAll('[data-repo]').length;
}

// Nell'elenco dei file evidenzia il progetto che si sta guardando.
function segnaAperto() {
  const meta = innerHeight * 0.4;
  const inFondo = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const progetti = [...document.querySelectorAll('[data-repo]')];
  const mirato = progetti.find(e => e.id === decodeURIComponent(location.hash.slice(1)));
  let aperto = progetti.filter(e => e.getBoundingClientRect().top <= meta).at(-1);
  if (inFondo) aperto = progetti.at(-1);
  if (mirato && mirato.matches('li')) {
    const r = mirato.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= innerHeight) aperto = mirato;
  }
  for (const a of albero.querySelectorAll('a')) {
    if (aperto && a.hash === `#${aperto.id}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
}

let attesa = 0;
const programma = () => { cancelAnimationFrame(attesa); attesa = requestAnimationFrame(segnaAperto); };
addEventListener('scroll', programma, { passive: true });
addEventListener('resize', programma);
addEventListener('hashchange', programma);
segnaAperto();
aggiorna().catch(() => {}).then(segnaAperto);
