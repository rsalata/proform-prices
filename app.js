(() => {
  'use strict';
  const products = window.PROFORM_PRODUCTS || [];
  const search = document.getElementById('search');
  const results = document.getElementById('results');
  const count = document.getElementById('count');
  const more = document.getElementById('more');
  const pageSize = 40;
  let visible = pageSize;

  const normalized = text => String(text || '').toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const index = products.map(product => ({
    product,
    number: normalized(product.partNo),
    compactNumber: normalized(product.partNo).replace(/[^a-z0-9]/g, ''),
    words: normalized([product.name, product.description, product.terms, product.jegsName].join(' ')),
  }));
  const currency = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});

  function matches(query) {
    const cleanQuery = normalized(query).trim();
    const terms = cleanQuery.split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return index.filter(({number, compactNumber, words}) => terms.every(term => {
      const compactTerm = term.replace(/[^a-z0-9]/g, '');
      return number.includes(term) || (compactTerm && compactNumber.includes(compactTerm)) || words.includes(term);
    }))
      .sort((a, b) => {
        const rank = item => item.number === cleanQuery ? 0 : item.number.startsWith(cleanQuery) ? 1 : item.number.includes(cleanQuery) ? 2 : 3;
        return rank(a) - rank(b) || a.number.localeCompare(b.number);
      }).map(item => item.product);
  }

  function card(product) {
    const article = document.createElement('article');
    article.className = 'card';
    const heading = document.createElement('div');
    heading.className = 'card-head';
    const title = document.createElement('h2');
    title.textContent = product.name || product.description || 'Product';
    const number = document.createElement('span');
    number.className = 'part';
    number.textContent = product.partNo;
    heading.append(title, number);
    article.append(heading);
    if (product.description && product.description !== product.name) {
      const description = document.createElement('p');
      description.className = 'description';
      description.textContent = product.description;
      article.append(description);
    }
    const foot = document.createElement('div');
    foot.className = 'card-foot';
    const price = document.createElement('span');
    const amount = product.retailPrice;
    price.className = amount == null ? 'price unavailable' : 'price';
    price.textContent = amount == null ? 'Retail price unavailable' : `Retail price: ${currency.format(amount)}`;
    foot.append(price);
    if (product.retailPriceSource === 'UPP 2027') {
      const effective = document.createElement('span');
      effective.className = 'effective';
      effective.textContent = 'Effective February 1, 2027';
      foot.append(effective);
    } else if (product.retailPriceSource === 'JEGS 2026 archive') {
      const historical = document.createElement('span');
      historical.className = 'effective';
      historical.textContent = 'Older 2026 JEGS price';
      foot.append(historical);
    } else if (product.jegsUrl && /^https:\/\/www\.jegs\.com\//i.test(product.jegsUrl)) {
      const link = document.createElement('a');
      link.href = product.jegsUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'View at JEGS';
      foot.append(link);
    }
    article.append(foot);
    return article;
  }

  function render() {
    const query = search.value.trim();
    results.replaceChildren();
    if (!query) {
      count.textContent = '';
      more.hidden = true;
      return;
    }
    const found = matches(query);
    count.textContent = `${found.length} ${found.length === 1 ? 'product' : 'products'} found`;
    if (!found.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'No products found. Try another part number or a word from the description.';
      results.append(empty);
    } else {
      results.append(...found.slice(0, visible).map(card));
    }
    more.hidden = found.length <= visible;
    if (!more.hidden) more.textContent = `Show more (${found.length - visible} remaining)`;
  }

  search.addEventListener('input', () => { visible = pageSize; render(); });
  more.addEventListener('click', () => { visible += pageSize; render(); });
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('service-worker.js'));
})();
