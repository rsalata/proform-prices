(() => {
  'use strict';
  const products = window.PROFORM_PRODUCTS || [];
  const search = document.getElementById('search');
  const results = document.getElementById('results');
  const count = document.getElementById('count');
  const more = document.getElementById('more');
  const compareInputs = Array.from({length: 5}, (_, i) => document.getElementById(`partNo${i + 1}`));
  const compareResults = Array.from({length: 5}, (_, i) => document.getElementById(`partResult${i + 1}`));
  const compareMessage = document.getElementById('compareMessage');
  const compareList = document.getElementById('compareList');
  const pageSize = 40;
  let visible = pageSize;

  const normalized = text => String(text || '').toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const index = products.map(product => ({
    product,
    number: normalized(product.partNo),
    compactNumber: normalized(product.partNo).replace(/[^a-z0-9]/g, ''),
    words: normalized([product.name, product.description, product.terms, product.retailerName].join(' ')),
  }));
  const currency = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
  const exactParts = new Map(index.map(item => [item.number, item.product]));
  const compactParts = new Map();
  index.forEach(item => {
    if (compactParts.has(item.compactNumber) && compactParts.get(item.compactNumber) !== item.product) {
      compactParts.set(item.compactNumber, null);
    } else if (!compactParts.has(item.compactNumber)) {
      compactParts.set(item.compactNumber, item.product);
    }
  });

  function renderCompare(slot) {
    const target = compareResults[slot];
    const query = normalized(compareInputs[slot].value).trim();
    target.replaceChildren();
    if (!query) return;
    const part = exactParts.get(query) || compactParts.get(query.replace(/[^a-z0-9]/g, ''));
    if (!part) {
      const message = document.createElement('span');
      message.className = 'compare-empty';
      message.textContent = matches(query).length ? 'Enter the full part number.' : 'Part not found.';
      target.append(message);
      return;
    }
    const title = document.createElement('span');
    title.textContent = part.name || part.description || part.partNo;
    target.append(title);
    const price = document.createElement('span');
    price.className = part.retailPrice == null ? 'price unavailable' : 'price';
    price.textContent = part.retailPrice == null ? 'Retail price unavailable' : currency.format(part.retailPrice);
    target.append(price);
    if (part.retailPriceSource === 'UPP 2027' || part.retailPriceSource === 'Retail 2026 archive') {
      const note = document.createElement('span');
      note.className = 'effective';
      note.textContent = part.retailPriceSource === 'UPP 2027' ? 'Effective February 1, 2027' : 'Older 2026 retail price';
      target.append(note);
    }
  }

  function addToLookup(part) {
    const slot = compareInputs.findIndex(input => !input.value.trim());
    if (slot === -1) {
      compareMessage.textContent = 'All five slots are filled. Clear a slot to add another part.';
      return;
    }
    compareInputs[slot].value = part.partNo;
    renderCompare(slot);
    compareMessage.textContent = `${part.partNo} added to Part ${slot + 1}.`;
    if (typeof compareList.scrollIntoView === 'function') compareList.scrollIntoView({behavior: 'smooth', block: 'start'});
  }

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
    } else if (product.retailPriceSource === 'Retail 2026 archive') {
      const historical = document.createElement('span');
      historical.className = 'effective';
      historical.textContent = 'Older 2026 retail price';
      foot.append(historical);
    }
    article.append(foot);
    const add = document.createElement('button');
    add.type = 'button';
    add.textContent = 'Add to five-part lookup';
    add.addEventListener('click', () => addToLookup(product));
    article.append(add);
    const section = (window.PROFORM_FEATURED || {})[product.partNo];
    if (section) {
      const detail = document.createElement('a');
      detail.href = 'guide.html#' + section;
      detail.textContent = 'View detailed guide';
      detail.style.cssText = 'display:inline-block;margin:12px;';
      detail.addEventListener('click', event => {
        if (window.parent !== window && typeof window.parent.openGuide === 'function') {
          event.preventDefault(); window.parent.openGuide(section);
        }
      });
      article.append(detail);
    }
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
  compareInputs.forEach((input, slot) => input.addEventListener('input', () => {
    compareMessage.textContent = '';
    renderCompare(slot);
  }));
  more.addEventListener('click', () => { visible += pageSize; render(); });
})();
