(() => {
  'use strict';

  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  
  document.querySelectorAll('.espacio-img').forEach(box => {
    const img = box.querySelector('img');
    if (!img) return;
    const marcar = () => box.classList.add('sin-imagen');
    img.addEventListener('error', marcar);
    if (img.complete && img.naturalWidth === 0) marcar();
  });

  
  const checks = document.querySelectorAll('.lista-qa input[type="checkbox"]');
  const $contador = document.getElementById('contador');
  const $progreso = document.getElementById('progreso');
  const $porcentaje = document.getElementById('porcentaje');
  const $mensaje = document.getElementById('mensaje');

  function actualizarQA() {
    const total = checks.length;
    const ok = [...checks].filter(c => c.checked).length;
    const pct = Math.round((ok / total) * 100);
    let msg, color;
    if (ok === 0)      { msg = 'Comienza a revisar el puesto de trabajo.'; color = '#B03A2E'; }
    else if (pct < 50) { msg = 'El puesto necesita mejoras importantes.';   color = '#B03A2E'; }
    else if (pct < 80) { msg = 'Buen avance, aún hay aspectos por corregir.'; color = '#C98A0B'; }
    else if (pct < 100){ msg = 'Casi listo: revisa lo que falta.';            color = '#6A9A2F'; }
    else               { msg = '¡Excelente! El puesto cumple todos los aspectos.'; color = '#2F5D3A'; }
    $contador.textContent = `${ok} de ${total} aspectos cumplidos`;
    $progreso.style.width = pct + '%';
    $progreso.style.background = color;
    $porcentaje.textContent = pct + '%';
    $mensaje.textContent = msg;
  }
  checks.forEach(c => c.addEventListener('change', actualizarQA));
  actualizarQA();

  
  const $buscar = document.getElementById('buscarTermino');
  const $select = document.getElementById('filtrarCategoria');
  const $estado = document.getElementById('estadoGlosario');
  const $cont = document.getElementById('contenedorGlosario');
  let terminos = [];

  const claseCat = cat => 'k-' + norm(cat).split(' ')[0];

  async function cargarJSON() {
    try {
      const r = await fetch('glosario/glosario_sst.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (err) {
      const el = document.getElementById('glosario-respaldo');
      if (el && el.textContent.trim().startsWith('{')) {
        console.info('Se usa la copia de respaldo del glosario incluida en index.html.');
        return JSON.parse(el.textContent);
      }
      throw err;
    }
  }

  function resaltar(texto, q) {
    if (!q) return esc(texto);
    const n = norm(texto), nq = norm(q);
    let out = '', i = 0, p;
    while ((p = n.indexOf(nq, i)) !== -1) {
      out += esc(texto.slice(i, p)) + '<mark>' + esc(texto.slice(p, p + nq.length)) + '</mark>';
      i = p + nq.length;
    }
    return out + esc(texto.slice(i));
  }

  function pintar() {
    const q = $buscar.value.trim();
    const nq = norm(q);
    const cat = $select.value;
    const lista = terminos.filter(t =>
      (!cat || t.categoria === cat) &&
      (!nq || norm(`${t.termino} ${t.definicion} ${t.ejemplo} ${t.categoria}`).includes(nq))
    );
    $cont.innerHTML = lista.length
      ? lista.map(t => `
        <article class="termino ${claseCat(t.categoria)}">
          <span class="num">Término ${t.id}</span>
          <h3>${resaltar(t.termino, q)}</h3>
          <span class="cat">${esc(t.categoria)}</span>
          <h4>Definición técnica</h4>
          <p>${resaltar(t.definicion, q)}</p>
          <h4>Ejemplo aplicado</h4>
          <p class="ejemplo">${resaltar(t.ejemplo, q)}</p>
        </article>`).join('')
      : '<p class="sin-resultados">No se encontraron términos. Prueba con otra palabra o cambia la categoría.</p>';
    $estado.textContent = `Mostrando ${lista.length} de ${terminos.length} términos`;
  }

  cargarJSON().then(data => {
    terminos = data.terminos;
    data.categorias.forEach(c => {
      const o = document.createElement('option');
      o.value = c; o.textContent = c;
      $select.appendChild(o);
    });
    pintar();
  }).catch(err => {
    console.error(err);
    $estado.textContent = 'No se pudo cargar el glosario. Abre la página con un servidor local y verifica que glosario/glosario_sst.json exista.';
  });

  let t;
  $buscar.addEventListener('input', () => { clearTimeout(t); t = setTimeout(pintar, 120); });
  $select.addEventListener('change', pintar);
})();
