(function () {
  'use strict';

  const API = '';
  const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=85';
  const samplePackages = [
    { id: 'demo-bali', name: 'Bali Island Escape', species: 'Bali, Indonesia', sex: '6 Days / 5 Nights', breed: 'Beach', imageURL: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1100&q=85', color: JSON.stringify({ price: 48900, rating: '4.9', description: 'A beautiful blend of lush rice terraces, sacred temples, beach clubs and slow island mornings.', includes: 'Boutique stay, daily breakfast, airport transfers and guided Ubud day trip.', itinerary: ['Arrive in Bali and settle into your tropical stay', 'Explore Ubud, rice terraces and local markets', 'Discover waterfalls and a traditional Balinese temple', 'Enjoy a free day by the beach', 'Sunset dinner and leisure time', 'Breakfast and departure'] }) },
    { id: 'demo-maldives', name: 'Maldives Blue Retreat', species: 'Maldives', sex: '4 Days / 3 Nights', breed: 'Romantic', imageURL: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1100&q=85', color: JSON.stringify({ price: 62900, rating: '4.9', description: 'Trade the everyday for turquoise lagoons, overwater views and barefoot island luxury.', includes: 'Island resort stay, breakfast and dinner, speedboat transfers and snorkeling session.', itinerary: ['Speedboat arrival and island welcome', 'Lagoon cruise and guided snorkeling', 'Leisure day with optional water sports', 'Breakfast and return transfer'] }) },
    { id: 'demo-dubai', name: 'Dubai City & Desert', species: 'Dubai, UAE', sex: '5 Days / 4 Nights', breed: 'Culture', imageURL: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1100&q=85', color: JSON.stringify({ price: 38900, rating: '4.8', description: 'A lively city break with iconic architecture, souks, waterfront evenings and a desert adventure.', includes: 'Hotel stay, breakfast, airport transfers, city tour and desert safari.', itinerary: ['Arrive and explore the Dubai Marina', 'Discover Old Dubai, souks and the creek', 'Desert safari with sunset experience', 'Burj Khalifa area and free shopping time', 'Breakfast and departure'] }) },
    { id: 'demo-singapore', name: 'Singapore City Lights', species: 'Singapore', sex: '4 Days / 3 Nights', breed: 'Family', imageURL: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1100&q=85', color: JSON.stringify({ price: 42900, rating: '4.8', description: 'A polished city escape filled with gardens, waterfront attractions, great food and family fun.', includes: 'Central hotel stay, breakfast, airport transfers and Gardens by the Bay entry.', itinerary: ['Arrival and Marina Bay evening walk', 'Gardens by the Bay and city highlights', 'Sentosa island and leisure time', 'Breakfast and departure'] }) },
    { id: 'demo-kerala', name: 'Kerala Backwater Calm', species: 'Alleppey & Munnar, India', sex: '6 Days / 5 Nights', breed: 'Nature', imageURL: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1100&q=85', color: JSON.stringify({ price: 27900, rating: '4.9', description: 'Tea-scented hills, winding roads and a peaceful houseboat stay through Kerala backwaters.', includes: 'Selected stays, breakfast, private transfers and one backwater cruise.', itinerary: ['Arrive in Kochi and transfer to Munnar', 'Explore tea gardens and hill viewpoints', 'Drive to Alleppey', 'Houseboat backwater experience', 'Local village visit and leisure', 'Return transfer'] }) },
    { id: 'demo-thailand', name: 'Thailand Tropical Trail', species: 'Phuket & Krabi, Thailand', sex: '7 Days / 6 Nights', breed: 'Adventure', imageURL: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1100&q=85', color: JSON.stringify({ price: 55900, rating: '4.8', description: 'Island-hopping days, dramatic limestone cliffs and laid-back beach evenings in southern Thailand.', includes: 'Beach stays, breakfast, intercity transfer and island-hopping boat trip.', itinerary: ['Arrive in Phuket', 'Explore Phuket old town and beaches', 'Island-hopping excursion', 'Transfer to Krabi', 'Four Islands tour', 'Leisure day', 'Departure'] }) }
  ];

  const grid = document.getElementById('packageGrid');
  const status = document.getElementById('apiStatus');
  const count = document.getElementById('packageCount');
  const empty = document.getElementById('emptyState');
  let packages = [];
  let apiOnline = false;
  let toastTimer;

  function parseMeta(item) {
    try {
      const parsed = JSON.parse(item.color || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) { return {}; }
  }

  function normalize(item, preview) {
    const meta = parseMeta(item);
    return {
      id: item.id,
      name: item.name || 'Untitled journey',
      destination: item.species || 'Destination on request',
      duration: item.sex || 'Duration on request',
      category: item.breed || 'Explore',
      image: item.imageURL || FALLBACK_IMAGE,
      price: Number(meta.price) || 0,
      rating: meta.rating || 'New',
      description: meta.description || 'A thoughtfully planned escape. Contact our travel team for the full experience details.',
      includes: meta.includes || 'Details available on request.',
      itinerary: Array.isArray(meta.itinerary) ? meta.itinerary : [],
      preview: Boolean(preview),
      raw: item
    };
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function money(value) {
    return value ? '₹' + Number(value).toLocaleString('en-IN') : 'Price on request';
  }

  function setStatus(online, message) {
    apiOnline = online;
    status.className = 'api-status ' + (online ? 'online' : 'offline');
    status.innerHTML = '<span class="status-dot"></span><span>' + escapeHtml(message) + '</span>';
  }

  async function request(path, options) {
    const response = await fetch(API + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, options || {}));
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error('API ' + response.status + (detail ? ': ' + detail.slice(0, 180) : ''));
    }
    if (response.status === 204) return {};
    return response.json();
  }

  async function loadPackages() {
    try {
      const data = await request('/pets?limit=50');
      const rows = Array.isArray(data.pets) ? data.pets : [];
      packages = rows.map(row => normalize(row, false));
      setStatus(true, 'Live collection connected · Changes save to the existing MySQL database');
      if (!packages.length) {
        packages = samplePackages.map(row => normalize(row, true));
        setStatus(true, 'API connected · Showing curated preview packages until your first tour is added');
      }
    } catch (error) {
      packages = samplePackages.map(row => normalize(row, true));
      setStatus(false, 'Demo preview · API unavailable (' + error.message + ')');
    }
    renderPackages();
  }

  function renderPackages(list) {
    const items = list || packages;
    count.textContent = items.length + (items.length === 1 ? ' journey' : ' journeys');
    grid.innerHTML = items.map(item => `
      <article class="package-card">
        <div class="package-image"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.destination)}" loading="lazy" onerror="this.src='${FALLBACK_IMAGE}'"/><span class="package-tag">${escapeHtml(item.category.toUpperCase())}</span>${item.preview ? '<span class="preview-tag">CURATED PREVIEW</span>' : ''}</div>
        <div class="package-body"><div class="package-meta"><span>⌖ ${escapeHtml(item.destination)}</span><span>★ ${escapeHtml(item.rating)}</span></div><h3>${escapeHtml(item.name)}</h3><p class="package-description">${escapeHtml(item.description)}</p><div class="package-foot"><div><div class="price-label">STARTING FROM / PERSON</div><div class="price">${money(item.price)}</div></div><div class="card-actions"><button class="details-link" data-details="${escapeHtml(item.id)}">Explore ↗</button>${item.preview ? '' : '<button class="delete-link" data-delete="' + escapeHtml(item.id) + '" title="Remove package">Remove</button>'}</div></div></div>
      </article>`).join('');
    empty.classList.toggle('hidden', items.length > 0);
    grid.classList.toggle('hidden', items.length === 0);
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 3200);
  }

  function openDetail(id) {
    const item = packages.find(pkg => String(pkg.id) === String(id));
    if (!item) return;
    const itinerary = item.itinerary.length ? '<ol>' + item.itinerary.map(step => '<li>' + escapeHtml(step) + '</li>').join('') + '</ol>' : '<p>Detailed day-by-day itinerary can be added when this package is published.</p>';
    document.getElementById('detailContent').innerHTML = `
      <div class="detail-hero"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.destination)}" onerror="this.src='${FALLBACK_IMAGE}'"/></div>
      <div class="detail-content"><div class="eyebrow"><span></span> ${escapeHtml(item.category.toUpperCase())} · ${escapeHtml(item.destination.toUpperCase())}</div><h2 id="detailTitle">${escapeHtml(item.name)}</h2><div class="detail-facts"><span>◷ ${escapeHtml(item.duration)}</span><span>★ ${escapeHtml(item.rating)} guest rating</span><strong>${money(item.price)} / person</strong></div><p>${escapeHtml(item.description)}</p><h3>Your journey, at a glance</h3>${itinerary}<h3>Included in this escape</h3><p>${escapeHtml(item.includes)}</p>${item.preview ? '<p class="form-message">This is a curated preview package. Add it to your live collection using “Add a tour” to save it in the backend.</p>' : ''}</div>`;
    document.getElementById('detailModal').classList.remove('hidden');
  }

  function filterPackages() {
    const query = document.getElementById('searchInput').value.trim().toLowerCase();
    const style = document.getElementById('styleFilter').value;
    const budget = document.getElementById('budgetFilter').value;
    const filtered = packages.filter(item => {
      const matchesText = !query || (item.name + ' ' + item.destination + ' ' + item.description).toLowerCase().includes(query);
      const matchesStyle = style === 'all' || item.category.toLowerCase() === style.toLowerCase();
      const matchesBudget = budget === 'all' || (budget === 'budget' && item.price > 0 && item.price < 30000) || (budget === 'mid' && item.price >= 30000 && item.price <= 60000) || (budget === 'premium' && item.price > 60000);
      return matchesText && matchesStyle && matchesBudget;
    });
    renderPackages(filtered);
  }

  function openPackageForm() {
    document.getElementById('formMessage').textContent = '';
    document.getElementById('packageModal').classList.remove('hidden');
  }

  document.getElementById('addPackageBtn').addEventListener('click', openPackageForm);
  document.getElementById('searchForm').addEventListener('submit', event => { event.preventDefault(); filterPackages(); document.getElementById('packages').scrollIntoView({ behavior: 'smooth' }); });
  ['searchInput', 'styleFilter', 'budgetFilter'].forEach(id => document.getElementById(id).addEventListener('input', filterPackages));
  document.getElementById('clearFilters').addEventListener('click', () => { document.getElementById('searchInput').value = ''; document.getElementById('styleFilter').value = 'all'; document.getElementById('budgetFilter').value = 'all'; renderPackages(); });
  document.getElementById('resetSearch').addEventListener('click', () => { document.getElementById('clearFilters').click(); });
  document.getElementById('packageGrid').addEventListener('click', async event => {
    const detailButton = event.target.closest('[data-details]');
    const deleteButton = event.target.closest('[data-delete]');
    if (detailButton) openDetail(detailButton.dataset.details);
    if (deleteButton) {
      const id = deleteButton.dataset.delete;
      if (!confirm('Remove this tour package from the live collection?')) return;
      try { await request('/pets/' + encodeURIComponent(id), { method: 'DELETE' }); showToast('Tour package removed.'); await loadPackages(); }
      catch (error) { showToast('Could not remove package: ' + error.message); }
    }
  });
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.close).classList.add('hidden')));
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => backdrop.addEventListener('click', event => { if (event.target === backdrop) backdrop.classList.add('hidden'); }));
  document.getElementById('packageForm').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const price = Number(values.get('price'));
    const meta = { price, rating: 'New', description: String(values.get('description') || 'A new journey curated by WanderNest.').slice(0, 105), includes: String(values.get('includes') || 'Details available on request.').slice(0, 45) };
    // The unchanged legacy Go/GORM model stores Color as a short string column.
    // Keep this compact JSON below the common 255-character VARCHAR limit.
    const compactMeta = JSON.stringify(meta);
    if (compactMeta.length > 245) { message.textContent = 'Please shorten the description or inclusions and try again.'; return; }
    const payload = {
      name: String(values.get('name')).trim(),
      sex: String(values.get('duration')).trim(),
      species: String(values.get('destination')).trim(),
      color: compactMeta,
      breed: String(values.get('category')),
      imageURL: String(values.get('imageURL') || '').trim()
    };
    const message = document.getElementById('formMessage');
    if (!apiOnline) { message.textContent = 'The backend API is unavailable. Start the application service and try again.'; return; }
    message.textContent = 'Saving package…';
    try {
      await request('/pets', { method: 'POST', body: JSON.stringify(payload) });
      form.reset();
      document.getElementById('packageModal').classList.add('hidden');
      showToast('Your new journey is now in the live collection.');
      await loadPackages();
    } catch (error) { message.textContent = 'Save failed: ' + error.message; }
  });
  document.querySelectorAll('[data-destination]').forEach(link => link.addEventListener('click', () => { const input = document.getElementById('searchInput'); input.value = link.dataset.destination; setTimeout(filterPackages, 0); }));
  document.getElementById('menuToggle').addEventListener('click', () => document.querySelector('.main-nav').classList.toggle('open'));
  document.getElementById('year').textContent = new Date().getFullYear();
  loadPackages();
})();
