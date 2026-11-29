(function () {
  'use strict';

  var WA_NUMBER = '524152157489';
  var STORE_KEY = 'elmaizal.v1';

  var GUISOS = ['Salsa verde', 'Picadillo', 'Mole', 'Deshebrada', 'Huevo con papas',
    'Huevo con chorizo', 'Chicharrón', 'Nopales con huevo', 'Frijoles con queso'];

  // option: { title, choices[] } -> se pregunta antes de agregar
  var MENU = [
    { id: 'antojitos', title: 'Antojitos', items: [
      { id: 'gorditas', name: 'Gorditas', price: 25 },
      { id: 'flautas', name: 'Flautas', price: 25 },
      { id: 'sopes', name: 'Sopes', price: 29 },
      { id: 'migadas', name: 'Migadas', price: 89 },
      { id: 'tacos', name: 'Tacos', price: 25 },
      { id: 'quesadillas', name: 'Quesadillas', price: 29,
        option: { title: '¿Cómo las quieres?', choices: ['Fritas', 'Normales'] } }
    ]},
    { id: 'guisos', title: 'Guisos de la casa', note: 'Incluyen arroz, frijoles y tortillas', guisos: true, items: [
      { id: 'guiso', name: 'Guiso de la casa', price: 99, desc: 'Con arroz, frijoles y tortillas', pickGuiso: true }
    ]},
    { id: 'fuertes', title: 'Platillos fuertes', items: [
      { id: 'chilaquiles', name: 'Chilaquiles con pollo', price: 99,
        option: { title: '¿Cómo los quieres?', choices: ['Rojos', 'Verdes'] } },
      { id: 'huevos', name: 'Huevos al gusto', price: 89 },
      { id: 'milanesa', name: 'Milanesa con spaghetti verde', price: 149, desc: 'De pollo o res',
        option: { title: '¿De qué la quieres?', choices: ['Pollo', 'Res'] } },
      { id: 'pollo', name: 'Pollo a la plancha con spaghetti', price: 139 }
    ]},
    { id: 'bebidas', title: 'Bebidas', items: [
      { id: 'cafe', name: 'Café', price: 29 },
      { id: 'agua', name: 'Agua', price: 19 },
      { id: 'aguadia', name: 'Agua del día', price: 25 },
      { id: 'refrescos', name: 'Refrescos', price: 29 }
    ]}
  ];

  var byId = {};
  MENU.forEach(function (c) { c.items.forEach(function (i) { byId[i.id] = i; }); });

  // ---------- estado ----------
  var state = { cart: [], form: { name: '', delivery: 'Recoger', address: '', comments: '' } };

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (s && Array.isArray(s.cart)) {
        state.cart = s.cart.filter(function (l) { return byId[l.id] && l.qty > 0; });
        if (s.form) Object.keys(state.form).forEach(function (k) { if (typeof s.form[k] === 'string') state.form[k] = s.form[k]; });
      }
    } catch (e) {}
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  // ---------- utilidades ----------
  var $ = function (id) { return document.getElementById(id); };
  var money = function (n) { return '$' + n; };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function total() { return state.cart.reduce(function (t, l) { return t + byId[l.id].price * l.qty; }, 0); }
  function count() { return state.cart.reduce(function (t, l) { return t + l.qty; }, 0); }
  var toastTimer;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1600);
  }

  // ---------- menú ----------
  function renderMenu() {
    var html = '';
    MENU.forEach(function (cat) {
      html += '<section id="' + cat.id + '"><div class="section-band"><h2>' + esc(cat.title) + '</h2>' +
        (cat.note ? '<p>' + esc(cat.note) + '</p>' : '') + '</div>';
      if (cat.guisos) {
        html += '<ul class="guisos" id="guisoChips" aria-label="Elige tu guiso">' +
          GUISOS.map(function (g) { return '<li><button type="button" class="chip" data-guiso="' + esc(g) + '" aria-pressed="false">' + esc(g) + '</button></li>'; }).join('') + '</ul>' +
          '<p class="guiso-error" id="guisoError" role="alert" hidden>Seleccione una opción</p>';
      }
      html += '<ul class="items">';
      cat.items.forEach(function (it) {
        html += '<li class="item"><span class="name">' + esc(it.name) + '</span>' +
          (it.desc ? '<span class="opts">' + esc(it.desc) + '</span>' : '') +
          (it.option && !it.desc ? '<span class="opts">' + esc(it.option.choices.length <= 3 ? it.option.choices.join(' · ') : 'Elige tu guiso') + '</span>' : '') +
          '<span class="price">' + money(it.price) + '</span>' +
          '<span class="act" data-act-id="' + it.id + '">' +
          '<button type="button" class="trash" data-del="' + it.id + '" aria-label="Quitar ' + esc(it.name) + ' del pedido" hidden>' +
          '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button>' +
          '<span class="addwrap"><button class="btn add" data-add="' + it.id + '" aria-label="Agregar ' + esc(it.name) + '">Agregar</button>' +
          '<span class="badge" hidden aria-hidden="true">0</span></span></span></li>';
      });
      html += '</ul></section>';
    });
    $('menu').innerHTML = html;
  }

  // ---------- opciones ----------
  var pending = null;
  var optDialog = $('optDialog');

  function askOption(item) {
    pending = item;
    $('optTitle').textContent = item.name;
    $('optHint').textContent = item.option.title + ' — ' + money(item.price);
    $('optChoices').innerHTML = item.option.choices.map(function (c, i) {
      return '<label class="choice"><input type="radio" name="opt" value="' + esc(c) + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(c) + '</label>';
    }).join('');
    optDialog.showModal();
  }

  function addToCart(id, opt) {
    var line = state.cart.filter(function (l) { return l.id === id && (l.opt || '') === (opt || ''); })[0];
    if (line) line.qty++;
    else state.cart.push({ id: id, opt: opt || '', qty: 1, note: '' });
    save(); renderCart();
    toast('Agregado: ' + byId[id].name + (opt ? ' (' + opt + ')' : ''));
  }

  var selectedGuiso = '';
  $('menu').addEventListener('click', function (e) {
    var chip = e.target.closest('[data-guiso]');
    if (chip) {
      selectedGuiso = chip.getAttribute('data-guiso');
      document.querySelectorAll('[data-guiso]').forEach(function (c) {
        c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
      });
      $('guisoError').hidden = true;
      return;
    }
    var del = e.target.closest('[data-del]');
    if (del) {
      var did = del.getAttribute('data-del');
      state.cart = state.cart.filter(function (l) { return l.id !== did; });
      save(); renderCart(); toast('Quitado: ' + byId[did].name);
      return;
    }
    var b = e.target.closest('[data-add]'); if (!b) return;
    var item = byId[b.getAttribute('data-add')];
    if (item.pickGuiso) {
      if (!selectedGuiso) { $('guisoError').hidden = false; return; }
      addToCart(item.id, selectedGuiso);
    } else if (item.option) askOption(item);
    else addToCart(item.id, '');
  });
  $('optForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var r = optDialog.querySelector('input[name=opt]:checked');
    optDialog.close();
    if (pending && r) addToCart(pending.id, r.value);
    pending = null;
  });
  $('optCancel').addEventListener('click', function () { optDialog.close(); pending = null; });

  // ---------- carrito ----------
  var cartDialog = $('cartDialog');

  function lineLabel(l) { return byId[l.id].name + (l.opt ? ' (' + l.opt + ')' : ''); }

  function refreshBadges() {
    document.querySelectorAll('[data-act-id]').forEach(function (a) {
      var id = a.getAttribute('data-act-id');
      var q = state.cart.reduce(function (t, l) { return l.id === id ? t + l.qty : t; }, 0);
      var badge = a.querySelector('.badge'), trash = a.querySelector('.trash');
      var prev = +badge.textContent;
      badge.textContent = q; badge.hidden = q === 0; trash.hidden = q === 0;
      a.querySelector('.add').classList.toggle('in-cart', q > 0);
      if (q > prev) { badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); }
    });
  }

  function renderCart() {
    refreshBadges();
    var n = count();
    $('cartBar').hidden = n === 0 && !cartDialog.open;
    document.body.classList.toggle('has-cart', n > 0);
    $('cbCount').textContent = n;
    $('cbTotal').textContent = money(total());
    $('cartTotal').textContent = money(total());
    $('cartEmpty').hidden = n > 0;
    $('sendBtn').disabled = n === 0;
    $('sendBtn').style.opacity = n === 0 ? .5 : 1;

    $('cartList').innerHTML = state.cart.map(function (l, i) {
      var it = byId[l.id];
      return '<li data-i="' + i + '"><div class="ci-top"><span class="nm">' + esc(it.name) + '</span><span class="sub">' + money(it.price * l.qty) + '</span></div>' +
        (l.opt ? '<div class="ci-opt">' + esc(l.opt) + ' · ' + money(it.price) + ' c/u</div>' : '<div class="ci-opt">' + money(it.price) + ' c/u</div>') +
        '<div class="ci-ctrl"><div class="qty"><button type="button" data-act="dec" aria-label="Quitar uno">−</button><span>' + l.qty +
        '</span><button type="button" data-act="inc" aria-label="Agregar uno">+</button></div>' +
        '<button type="button" class="rm" data-act="rm">Quitar</button></div>' +
        '<input type="text" class="ci-note" data-note placeholder="Nota (ej. sin cebolla)" maxlength="120" value="' + esc(l.note) + '"></li>';
    }).join('');
  }

  $('cartList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var i = +b.closest('li').getAttribute('data-i'), l = state.cart[i];
    var act = b.getAttribute('data-act');
    if (act === 'inc') l.qty++;
    else if (act === 'dec') { l.qty--; if (l.qty <= 0) state.cart.splice(i, 1); }
    else if (act === 'rm') state.cart.splice(i, 1);
    save(); renderCart();
  });
  $('cartList').addEventListener('input', function (e) {
    if (!e.target.hasAttribute('data-note')) return;
    state.cart[+e.target.closest('li').getAttribute('data-i')].note = e.target.value;
    save();
  });

  $('cartBar').addEventListener('click', function () { cartDialog.showModal(); });
  $('cartClose').addEventListener('click', function () { cartDialog.close(); });
  cartDialog.addEventListener('close', renderCart);
  [optDialog, cartDialog].forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); // clic en el fondo
  });
  $('clearBtn').addEventListener('click', function () {
    if (!state.cart.length || confirm('¿Vaciar todo el pedido?')) { state.cart = []; save(); renderCart(); }
  });

  // ---------- formulario ----------
  var form = $('orderForm');
  function syncAddr() {
    $('addrWrap').hidden = state.form.delivery !== 'A domicilio';
  }
  function restoreForm() {
    $('fName').value = state.form.name;
    $('fAddr').value = state.form.address;
    $('fComments').value = state.form.comments;
    form.querySelectorAll('input[name=delivery]').forEach(function (r) { r.checked = r.value === state.form.delivery; });
    syncAddr();
  }
  form.addEventListener('input', function () {
    state.form.name = $('fName').value;
    state.form.address = $('fAddr').value;
    state.form.comments = $('fComments').value;
    var r = form.querySelector('input[name=delivery]:checked'); if (r) state.form.delivery = r.value;
    syncAddr(); save();
    $('formError').hidden = true;
  });

  function buildMessage() {
    var f = state.form, L = [];
    L.push('*Pedido — El Maizal*', '');
    L.push('Nombre: ' + f.name.trim());
    L.push('Entrega: ' + f.delivery + (f.delivery === 'A domicilio' ? ' — ' + f.address.trim() : ''));
    L.push('', '*Productos:*');
    state.cart.forEach(function (l) {
      var it = byId[l.id];
      L.push('• ' + l.qty + ' x ' + it.name + (l.opt ? ' (' + l.opt + ')' : '') + ' — ' + money(it.price * l.qty));
      if (l.note.trim()) L.push('   Nota: ' + l.note.trim());
    });
    L.push('', '*Total: ' + money(total()) + '*');
    if (f.comments.trim()) L.push('', 'Comentarios: ' + f.comments.trim());
    return L.join('\n');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = state.form, err = '';
    if (!state.cart.length) err = 'Agrega al menos un platillo.';
    else if (!f.name.trim()) err = 'Escribe tu nombre.';
    else if (f.delivery === 'A domicilio' && !f.address.trim()) err = 'Escribe tu dirección para el domicilio.';
    if (err) { var el = $('formError'); el.textContent = err; el.hidden = false; return; }
    var url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(buildMessage());
    window.open(url, '_blank', 'noopener');
  });

  // ---------- inicio ----------
  load();
  renderMenu();
  restoreForm();
  renderCart();
})();
