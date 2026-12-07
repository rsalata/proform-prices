(() => {
  const prices = new Map((window.PROFORM_PRODUCTS || []).map(p => [p.partNo, p]));
  const money = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'});
  document.querySelectorAll('.part-actions').forEach(el => {
    const partNo = el.querySelector('[data-share]')?.dataset.share.match(/-(\d[\w-]*)$/)?.[1];
    if (!partNo) return;
    const p = prices.get(partNo);
    const line = document.createElement('p'); line.className = 'price-line';
    line.textContent = p?.retailPrice == null ? 'Retail price unavailable' : 'Retail ' + money.format(p.retailPrice);
    if (p?.retailPriceSource === 'UPP 2027' || p?.retailPriceSource === 'Retail 2026 archive') {
      const note = document.createElement('small');
      note.textContent = p.retailPriceSource === 'UPP 2027' ? 'Effective February 1, 2027' : 'Older 2026 retail price';
      line.append(note);
    }
    el.append(line);
  });
})();
