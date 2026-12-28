// Chiede a GitHub le repo pubbliche: aggiorna le date e mette quelle nuove in cima a "More projects".
// Se GitHub non risponde resta la pagina così com'è, che è già completa.
const UTENTE = 'mattcoc';

const scriviData = iso =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function creaTempo(iso) {
  const t = document.createElement('time');
  t.dateTime = iso.slice(0, 10);
  t.textContent = scriviData(iso);
  return t;
}

function creaRiga(repo) {
  const riga = document.createElement('li');
  riga.dataset.repo = repo.name;
  const titolo = document.createElement('h3');
  const link = document.createElement('a');
  link.href = `https://github.com/${UTENTE}/${encodeURIComponent(repo.name)}`;
  link.textContent = repo.name;
  titolo.append(link);
  const testo = document.createElement('p');
  testo.textContent = repo.description || '';
  const dati = document.createElement('span');
  dati.className = 'dati';
  dati.append(repo.language ? `${repo.language}, ` : '', creaTempo(repo.pushed_at));
  riga.append(titolo, testo, dati);
  return riga;
}

async function aggiorna() {
  const risposta = await fetch(`https://api.github.com/users/${UTENTE}/repos?per_page=100&sort=pushed`);
  if (!risposta.ok) return;
  const inPagina = new Map([...document.querySelectorAll('[data-repo]')].map(e => [e.dataset.repo.toLowerCase(), e]));
  const nuove = [];
  for (const repo of await risposta.json()) {
    const elemento = inPagina.get(repo.name.toLowerCase());
    if (elemento) elemento.querySelector('time').replaceWith(creaTempo(repo.pushed_at));
    else if (!repo.fork && repo.name.toLowerCase() !== `${UTENTE}.github.io` && repo.name !== UTENTE) nuove.push(creaRiga(repo));
  }
  document.getElementById('lista').prepend(...nuove);
}

aggiorna().catch(() => {});
