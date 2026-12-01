const form = document.querySelector('form'), query = form.querySelector('input'), type = form.querySelector('select');
const list = document.querySelector('section'), status = document.querySelector('[role=status]');
const caseId = new URL(location.href).searchParams.get('case');
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
try {
  const response = await fetch('./catalog.json');
  if (!response.ok) throw Error('Catalog HTTP ' + response.status);
  const { assets } = await response.json();
  function render() {
    const text = query.value.trim().toLowerCase();
    const matches = assets.filter(a => (!caseId || a.cases.includes(caseId)) && (!type.value || a.assetType === type.value)
      && [a.ref,a.name,a.summary,...a.tags,...a.cases].join(' ').toLowerCase().includes(text));
    list.replaceChildren();
    status.textContent = matches.length ? '' : 'No matching assets / 没有匹配的资产';
    for (const asset of matches) {
      const item = document.createElement('article');
      item.append(element('h2',asset.name),element('code',asset.ref),element('p',asset.summary));
      if (asset.attribution) item.append(element('p',asset.attribution));
      for (const id of asset.cases) {
        const link = element('a',id);
        link.href = '../' + encodeURIComponent(id) + '/';
        item.append(link);
      }
      list.append(item);
    }
  }
  form.addEventListener('submit', event => { event.preventDefault(); render(); });
  form.addEventListener('input', render);
  render();
} catch (error) { status.textContent = error.message; }
