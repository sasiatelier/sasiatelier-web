/* Vlnka: jednopísmenné předložky a spojky (a, i, k, o, s, u, v, z) nesmí zůstat
   na konci řádku. Za každou dá nezlomitelnou mezeru, i za „a“ uprostřed věty. */
(function () {
  const re = /(^|[\s(„"])([aiouvzskAIOUVZSK])\s+(?=\S)/g;
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: n => n.parentElement.closest('script, style, textarea, code') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
  let n;
  while ((n = tw.nextNode())) {
    const t = n.textContent, v = t.replace(re, '$1$2\u00A0').replace(re, '$1$2\u00A0');
    if (v !== t) n.textContent = v;
  }
})();
