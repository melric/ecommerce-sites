// Demo cart. Items are kept in this browser only. Nothing is sent anywhere.
(function () {
  var KEY = 'ecommerce-demo-cart';
  var MAX_QTY = 99;
  var items = load();
  var toastTimer;

  function load() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY));
      if (!Array.isArray(data)) return [];
      return data.filter(function (i) {
        return i && typeof i.id === 'string' && typeof i.name === 'string' &&
          /^images\/[\w.-]+$/.test(i.image) && i.price > 0 && i.qty >= 1;
      });
    } catch (e) { return []; }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    render();
  }

  function count() { return items.reduce(function (n, i) { return n + i.qty; }, 0); }
  function money(cents) { return '$' + (cents / 100).toFixed(2); }
  function cents(text) { return Math.round(parseFloat(text.replace(/[^0-9.]/g, '')) * 100); }
  function clean(text) { return text.replace(/\s+/g, ' ').trim(); }

  function add(item) {
    var found = items.find(function (i) { return i.id === item.id; });
    if (found) found.qty = Math.min(MAX_QTY, found.qty + item.qty);
    else items.push(item);
    save();
    toast(item.name);
  }

  function toast(name) {
    var $toast = $('.cart-toast');
    if (!$toast.length) {
      $toast = $('<div class="cart-toast" role="status"><span></span> <a href="cart.html">View cart</a></div>').appendTo('body');
    }
    $toast.find('span').text(name + ' added to cart.');
    $toast.addClass('cart-toast--open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $toast.removeClass('cart-toast--open'); }, 4000);
  }

  function row(item) {
    var $row = $(
      '<li class="cart-item">' +
        '<a class="cart-item__image" href="product-page.html"><img alt=""></a>' +
        '<div class="cart-item__info"><a class="cart-item__name" href="product-page.html"></a><p class="cart-item__desc"></p><p class="cart-item__price"></p></div>' +
        '<div class="cart-item__qty"><button type="button" data-step="-1">&minus;</button><span aria-live="polite"></span><button type="button" data-step="1">+</button></div>' +
        '<div class="cart-item__total"></div>' +
        '<button type="button" class="cart-item__remove">Remove</button>' +
      '</li>');
    $row.attr('data-id', item.id);
    $row.find('img').attr('src', item.image);
    $row.find('.cart-item__image').attr('aria-label', item.name);
    $row.find('.cart-item__name').text(item.name);
    $row.find('.cart-item__desc').text(item.desc || '');
    $row.find('.cart-item__price').text(money(item.price) + ' each');
    $row.find('.cart-item__qty span').text(item.qty);
    $row.find('[data-step="-1"]').attr('aria-label', 'Reduce quantity of ' + item.name).prop('disabled', item.qty <= 1);
    $row.find('[data-step="1"]').attr('aria-label', 'Increase quantity of ' + item.name).prop('disabled', item.qty >= MAX_QTY);
    $row.find('.cart-item__total').text(money(item.price * item.qty));
    $row.find('.cart-item__remove').attr('aria-label', 'Remove ' + item.name);
    return $row;
  }

  function render() {
    var n = count();
    $('.cart-box .counter').text(n > 99 ? '99+' : n);
    $('.cart-box').attr('aria-label', 'Cart, ' + n + (n === 1 ? ' item' : ' items'));
    if (!$('.cart-page').length) return;
    var total = items.reduce(function (sum, i) { return sum + i.price * i.qty; }, 0);
    $('.cart-list').empty().append(items.map(row));
    $('.cart-count').text(n + (n === 1 ? ' item' : ' items'));
    $('.cart-subtotal, .cart-total').text(money(total));
    $('.cart-empty').prop('hidden', n > 0);
    $('.cart-layout').prop('hidden', n === 0);
  }

  $(function () {
    // Product cards on the homepage and category page
    $(document).on('click', '.cat-list .addtocart-btn', function () {
      var $card = $(this).closest('.cat-list');
      var image = $card.find('.item-pic').attr('src');
      add({
        id: image,
        name: clean($card.find('.prdct-listing__title').text()),
        desc: clean($card.find('.short-desc').text()),
        image: image,
        price: cents($card.find('.item-price').text()),
        qty: 1
      });
    });

    // Product page
    $(document).on('click', '#add-to-cart', function () {
      var subscribe = $('#repeat-delivery').is(':checked');
      var price = cents($('.pdp-price').text());
      add({
        id: subscribe ? 'pdp-subscribe' : 'pdp-one-time',
        name: clean($('.product-name').text()),
        desc: subscribe ? 'Subscribe & save 10%' : 'One time purchase',
        image: 'images/pdp-product-pic.jpg',
        price: subscribe ? Math.round(price * 0.9) : price,
        qty: parseInt($('.qty-select select').val(), 10) || 1
      });
    });

    // Cart page
    $(document).on('click', '.cart-item [data-step]', function () {
      var id = $(this).closest('.cart-item').attr('data-id');
      var step = Number($(this).attr('data-step'));
      var item = items.find(function (i) { return i.id === id; });
      if (!item) return;
      item.qty = Math.min(MAX_QTY, Math.max(1, item.qty + step));
      save();
      // The list was redrawn, so put keyboard focus back on the same button
      var $row = $('.cart-item').filter(function () { return $(this).attr('data-id') === id; });
      var $btn = $row.find('[data-step="' + step + '"]');
      ($btn.prop('disabled') ? $row.find('[data-step="' + (-step) + '"]') : $btn).trigger('focus');
    });
    $(document).on('click', '.cart-item__remove', function () {
      var id = $(this).closest('.cart-item').attr('data-id');
      items = items.filter(function (i) { return i.id !== id; });
      save();
      $('.cart-page .page-title').trigger('focus');
    });

    render();
  });

  // Keep the count right across tabs and when going back
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) { items = load(); render(); } });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { items = load(); render(); } });
})();
