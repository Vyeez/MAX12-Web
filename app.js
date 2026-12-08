const seed = {
  kategori: [
    {id: 1, nama: 'Instalasi cermin', deskripsi: 'Karya dengan susunan pecahan cermin'},
    {id: 2, nama: 'Relief kertas', deskripsi: 'Karya kertas berlapis yang membentuk relief'},
  ],
  instalasi: [
    {id: 1, nama: 'Realitas', lokasi: ''},
    {id: 2, nama: 'Imajinasi', lokasi: ''},
  ],
  kreator: [
    {id: 1, nama: 'Tim Artistik MAX 12', jenis: 'Tim Artistik', nim: '', email: ''},
  ],
  karya: [
    {
      id: 1,
      judul: 'Pigmented Reality',
      kategori: 1,
      instalasi: 1,
      media: 'Cermin',
      tahun: '',
      gambar: 'assets/pigmented-reality.jpg',
      deskripsi: 'Panel berwarna merah dipenuhi pecahan cermin yang disusun membentuk sosok kepala di bagian tengah. Setiap pecahan cermin memantulkan pengunjung yang berdiri di depannya sehingga menghadirkan banyak versi dari orang yang berkaca.',
    },
    {
      id: 2,
      judul: 'The Lady of a Thousand Dreams',
      kategori: 2,
      instalasi: 2,
      media: 'Kertas berlapis',
      tahun: '',
      gambar: 'assets/the-lady-of-a-thousand-dreams.jpg',
      deskripsi: 'Relief kertas berlapis dengan latar biru dan merah muda yang bertingkat menuju pusat. Siluet di tengah dikelilingi bintang, bulan, serta ikon rumah, hati, jam pasir, dan buku yang melambangkan beragam imajinasi.',
    },
  ],
  kepemilikan: [
    {karya: 1, kreator: 1, peran: 'Tim artistik'},
    {karya: 2, kreator: 1, peran: 'Tim artistik'},
  ],
  pengunjung: [
    {id: 1, nama: 'Nara Demo', email: 'nara@example.test', telepon: '', semester: '3', prodi: 'Sistem Informasi', instansi: 'Komunitas Demo'},
    {id: 2, nama: 'Raka Demo', email: 'raka@example.test', telepon: '', semester: '5', prodi: 'Desain Komunikasi Visual', instansi: 'Kampus Demo'},
  ],
  kunjungan: [
    {id: 1, pengunjung: 1, tanggal: '2026-11-05', waktu: '09:15'},
    {id: 2, pengunjung: 1, tanggal: '2026-11-05', waktu: '10:20'},
    {id: 3, pengunjung: 2, tanggal: '2026-11-05', waktu: '11:05'},
  ],
};

const storageKey = 'max12-demo-v1';
const sessionKey = 'max12-session-v1';
const ADMIN_EMAIL = 'admin@max12';
const ADMIN_PASS = 'adm.max';

const authGate = document.querySelector('#auth-gate');
const appShell = document.querySelector('#app-shell');
const authError = document.querySelector('#auth-error');
const tabVisitor = document.querySelector('#tab-visitor');
const tabAdmin = document.querySelector('#tab-admin');
const panelVisitor = document.querySelector('#panel-visitor');
const panelAdmin = document.querySelector('#panel-admin');
const roleBadge = document.querySelector('#role-badge');
const logoutBtn = document.querySelector('#logout-btn');

const status = document.querySelector('#status');
const main = document.querySelector('main');
const dialog = document.querySelector('#editor');
const form = document.querySelector('#record');
const inputArea = document.querySelector('#fields');
const error = document.querySelector('#form-error');
const detailDialog = document.querySelector('#detail-dialog');
const master = ['kategori', 'instalasi', 'kreator'];

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function notify(message) {
  status.hidden = false;
  status.textContent = message;
}

let data = structuredClone(seed);
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Object.keys(seed).every((key) => Array.isArray(saved[key]))) {
    data = saved;
    data.karya = data.karya.map((item) => {
      if (item.gambar) return item;
      const seedMatch = seed.karya.find((s) => s.id === item.id);
      return seedMatch?.gambar ? {...item, gambar: seedMatch.gambar} : item;
    });
  }
} catch {
  notify('Penyimpanan lokal tidak dapat dibaca. Data contoh dimuat kembali.');
}

let session = null;
try {
  const savedSession = JSON.parse(localStorage.getItem(sessionKey));
  if (savedSession && (savedSession.role === 'admin' || savedSession.role === 'pengunjung')) {
    session = savedSession;
  }
} catch {
  session = null;
}

const isAdmin = () => session?.role === 'admin';

function saveData(next) {
  localStorage.setItem(storageKey, JSON.stringify(next));
  data = next;
}

function saveSession(nextSession) {
  session = nextSession;
  if (nextSession) localStorage.setItem(sessionKey, JSON.stringify(nextSession));
  else localStorage.removeItem(sessionKey);
}

const findById = (entity, id) => data[entity].find((entry) => entry.id === id);
const related = (entity, id) => findById(entity, id)?.nama ?? '—';

function creatorsOfArtwork(artworkId) {
  return data.kepemilikan
    .filter((link) => link.karya === artworkId)
    .map((link) => ({
      kreator: findById('kreator', link.kreator),
      peran: link.peran || 'Kreator',
    }))
    .filter((item) => Boolean(item.kreator));
}

function creatorSummary(artworkId) {
  const list = creatorsOfArtwork(artworkId);
  return list.length ? list.map((item) => item.kreator.nama).join(', ') : 'Belum tercatat';
}

function visitCountFor(visitorId) {
  return data.kunjungan.filter((visit) => visit.pengunjung === visitorId).length;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr + 'T00:00:00Z');
  return Number.isNaN(parsed.getTime()) ? dateStr : dateFormatter.format(parsed);
}

function visitorAffiliation(visitor) {
  if (!visitor) return '—';
  const parts = [];
  if (visitor.prodi) parts.push(visitor.prodi);
  if (visitor.semester) parts.push('Smt ' + visitor.semester);
  if (parts.length) return parts.join(' · ');
  return visitor.instansi || '—';
}

const field = (key, label, options = {}) => ({key, label, ...options});
const required = {required: true};
const emailField = field('email', 'Email', {type: 'email', maxLength: 100});

const screens = {
  karya: {
    title: 'Katalog Karya',
    description: 'Telusuri karya pameran berdasarkan judul atau kategori, lalu pilih karya untuk melihat detail lengkap.',
    action: 'Tambah karya',
    fields: [
      field('judul', 'Judul karya', {...required, maxLength: 150}),
      field('kategori', 'Kategori', {pick: 'kategori', ...required}),
      field('instalasi', 'Lokasi instalasi', {pick: 'instalasi', ...required}),
      field('media', 'Media atau bahan', {maxLength: 100}),
      field('tahun', 'Tahun', {type: 'number', min: 1901, max: 2155}),
      field('gambar', 'Path atau URL foto karya', {maxLength: 255}),
      field('deskripsi', 'Deskripsi karya', {type: 'textarea'}),
    ],
  },
  kategori: {
    title: 'Kategori Karya',
    description: 'Kelompokkan karya berdasarkan bentuk dan medianya beserta daftar karya yang terhubung.',
    action: 'Tambah kategori',
    fields: [
      field('nama', 'Nama kategori', {...required, maxLength: 50}),
      field('deskripsi', 'Deskripsi', {type: 'textarea'}),
    ],
  },
  instalasi: {
    title: 'Lokasi Instalasi',
    description: 'Ruang atau zona instalasi tempat karya dipamerkan beserta karya di dalamnya.',
    action: 'Tambah instalasi',
    fields: [
      field('nama', 'Nama instalasi', {...required, maxLength: 100}),
      field('lokasi', 'Lokasi denah', {maxLength: 50}),
    ],
  },
  kreator: {
    title: 'Kreator',
    description: 'Daftar kreator dan tim artistik beserta karya dan peran yang terlibat.',
    action: 'Tambah kreator',
    fields: [
      field('nama', 'Nama kreator', {...required, maxLength: 100}),
      field('jenis', 'Jenis kreator', {choices: ['Mahasiswa', 'Tim Artistik'], ...required}),
      field('nim', 'NIM', {maxLength: 15}),
      emailField,
    ],
  },
  pengunjung: {
    title: 'Pengunjung',
    description: 'Daftar identitas pengunjung; pengunjung yang sama dapat mencatat kunjungan berkali-kali.',
    action: 'Daftar pengunjung',
    columns: ['Nama pengunjung', 'Prodi & Semester', 'Email / Telepon', 'Jumlah kunjungan', 'Aksi'],
    values: (row) => [
      row.nama,
      visitorAffiliation(row),
      [row.email, row.telepon].filter(Boolean).join(' · '),
      String(visitCountFor(row.id)) + ' kali',
      row.id,
    ],
    fields: [
      field('nama', 'Nama lengkap', {...required, maxLength: 100}),
      field('prodi', 'Program studi (Prodi)', {maxLength: 100}),
      field('semester', 'Semester', {type: 'number', min: 1, max: 14}),
      emailField,
      field('telepon', 'Nomor telepon', {type: 'tel', maxLength: 15}),
      field('instansi', 'Asal instansi (opsional)', {maxLength: 100}),
    ],
  },
  kunjungan: {
    title: 'Kunjungan',
    description: 'Catat kedatangan pengunjung dan pantau riwayat kunjungan terbaru. Pengunjung terdaftar dapat berkunjung lebih dari satu kali.',
    action: 'Catat kunjungan',
    columns: ['Pengunjung', 'Prodi & Semester', 'Tanggal', 'Waktu masuk'],
    values: (row) => {
      const visitor = findById('pengunjung', row.pengunjung);
      return [
        visitor?.nama ?? '—',
        visitorAffiliation(visitor),
        formatDate(row.tanggal),
        row.waktu || '—',
      ];
    },
    fields: [
      field('pengunjung', 'Pengunjung', {pick: 'pengunjung', ...required}),
      field('tanggal', 'Tanggal kunjungan', {type: 'date', ...required}),
      field('waktu', 'Waktu masuk', {type: 'time'}),
    ],
  },
};

function node(tag, text = '', className = '') {
  const el = document.createElement(tag);
  if (text !== '') el.textContent = text;
  if (className) el.className = className;
  return el;
}

function link(text, route, className = '') {
  const el = node('a', text, className);
  el.href = '#' + route;
  return el;
}

function buildPlaceholder(caption = 'Dokumentasi foto asli karya belum tersedia') {
  const box = node('div', '', 'artwork-placeholder');
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Placeholder visual karya: ' + caption);
  box.append(
    node('span', 'Placeholder Visual', 'placeholder-tag'),
    node('p', caption, 'placeholder-note'),
  );
  return box;
}

function buildArtworkVisual(artwork, isDetail = false) {
  if (artwork?.gambar) {
    const wrap = node('div', '', 'artwork-photo-wrap' + (isDetail ? ' is-detail' : ''));
    const img = document.createElement('img');
    img.className = 'artwork-photo';
    img.src = artwork.gambar;
    img.alt = `Dokumentasi karya ${artwork.judul}`;
    img.loading = 'lazy';
    img.onerror = () => {
      wrap.replaceWith(buildPlaceholder('Foto tidak dapat dimuat · Placeholder visual ditampilkan.'));
    };
    wrap.append(img, node('span', 'Dokumentasi Karya', 'photo-badge'));
    return wrap;
  }
  return buildPlaceholder();
}

function buildArtworkCard(artwork) {
  const card = node('article', '', 'artwork-card');
  const categoryName = related('kategori', artwork.kategori);
  const installationName = related('instalasi', artwork.instalasi);

  const body = node('div', '', 'artwork-body');
  const badges = node('div', '', 'artwork-meta-badges');
  badges.append(
    node('span', categoryName, 'badge'),
    node('span', 'Instalasi: ' + installationName, 'badge badge-accent'),
  );

  const title = node('h2', artwork.judul, 'artwork-title');
  const descText = artwork.deskripsi || 'Deskripsi karya belum ditambahkan.';
  const shortDesc = descText.length > 130 ? descText.slice(0, 127) + '...' : descText;
  const desc = node('p', shortDesc, 'artwork-desc');

  const specs = node('div', '', 'artwork-specs');
  const mediaLine = node('span');
  mediaLine.append(node('strong', 'Media: '), document.createTextNode(artwork.media || '—'));
  const creatorLine = node('span');
  creatorLine.append(node('strong', 'Kreator: '), document.createTextNode(creatorSummary(artwork.id)));
  specs.append(mediaLine, creatorLine);

  body.append(badges, title, desc, specs);

  const footer = node('div', '', 'artwork-footer');
  const detailBtn = node('button', 'Lihat detail', 'primary btn-sm');
  detailBtn.type = 'button';
  detailBtn.onclick = () => openArtworkDetail(artwork.id);
  footer.append(detailBtn);

  if (isAdmin()) {
    const editBtn = node('button', 'Ubah', 'btn-sm');
    editBtn.type = 'button';
    editBtn.onclick = () => openEditor('karya', artwork.id);
    footer.append(editBtn);
  }

  card.append(buildArtworkVisual(artwork, false), body, footer);
  return card;
}

function openArtworkDetail(artworkId) {
  const artwork = findById('karya', artworkId);
  if (!artwork) return;

  const category = findById('kategori', artwork.kategori);
  const installation = findById('instalasi', artwork.instalasi);
  const creators = creatorsOfArtwork(artwork.id);

  document.querySelector('#detail-kicker').textContent = category?.nama ?? 'Karya Pameran';
  document.querySelector('#detail-title').textContent = artwork.judul;

  const body = document.querySelector('#detail-body');
  body.replaceChildren();

  const visual = buildArtworkVisual(artwork, true);
  const description = node('p', artwork.deskripsi || 'Belum ada deskripsi untuk karya ini.');

  const meta = node('dl', '', 'detail-meta-grid');
  const specs = [
    ['Kategori', category?.nama ?? '—'],
    ['Lokasi instalasi', installation ? (installation.lokasi ? `${installation.nama} (${installation.lokasi})` : installation.nama) : '—'],
    ['Media atau bahan', artwork.media || '—'],
    ['Tahun', artwork.tahun ? String(artwork.tahun) : 'Belum tercatat'],
  ];
  for (const [term, val] of specs) {
    const item = node('div');
    item.append(node('dt', term), node('dd', val));
    meta.append(item);
  }

  const creatorSection = node('div');
  creatorSection.append(node('h3', 'Kreator dan Peran'));
  if (creators.length) {
    const list = node('ul', '', 'creator-list');
    for (const {kreator, peran} of creators) {
      const li = node('li');
      const info = node('div');
      info.append(
        node('strong', kreator.nama),
        node('span', ' · ' + kreator.jenis, 'relation-sub'),
      );
      li.append(info, node('span', peran, 'badge badge-accent'));
      list.append(li);
    }
    creatorSection.append(list);
  } else {
    creatorSection.append(node('p', 'Belum ada kreator yang dikaitkan.', 'relation-sub'));
  }

  body.append(visual, description, meta, creatorSection);

  const editBtn = document.querySelector('#detail-edit');
  editBtn.hidden = !isAdmin();
  editBtn.onclick = () => {
    detailDialog.close();
    openEditor('karya', artwork.id);
  };
  detailDialog.showModal();
}

function table(columns, rows, open, extraBuilder) {
  const wrap = node('div', '', 'table-wrap');
  const grid = node('table');
  grid.setAttribute('role', 'table');
  const head = grid.createTHead();
  head.setAttribute('role', 'rowgroup');
  const header = head.insertRow();
  header.setAttribute('role', 'row');
  for (const name of columns) {
    const cell = node('th', name);
    cell.scope = 'col';
    cell.setAttribute('role', 'columnheader');
    header.append(cell);
  }
  const body = grid.createTBody();
  body.setAttribute('role', 'rowgroup');
  for (const {id, values} of rows) {
    const row = body.insertRow();
    row.setAttribute('role', 'row');
    values.forEach((value, column) => {
      const cell = row.insertCell();
      cell.setAttribute('role', 'cell');
      if (extraBuilder && column === columns.length - 1) {
        const label = node('span', columns[column], 'mobile-label');
        label.setAttribute('aria-hidden', 'true');
        cell.append(label, extraBuilder(id, value));
      } else if (column === 0 && open) {
        const button = node('button', value, 'table-edit');
        button.type = 'button';
        button.setAttribute('aria-label', 'Ubah ' + value);
        button.onclick = () => open(id);
        cell.append(button);
      } else {
        if (column > 0) {
          const label = node('span', columns[column], 'mobile-label');
          label.setAttribute('aria-hidden', 'true');
          cell.append(label);
        }
        cell.append(node('span', value || '—'));
      }
    });
  }
  wrap.append(grid);
  return wrap;
}

function renderSummary() {
  const feature = node('section', '', 'exhibit');
  const copy = node('div', '', 'exhibit-copy');
  const greeting = isAdmin()
    ? 'Panel pengelola aktif: Anda dapat mengelola karya, kategori, instalasi, kreator, serta mencatat kunjungan.'
    : `Selamat datang, ${session.nama}. Nikmati penjelajahan katalog karya instalasi pameran bertema Surealisme.`;

  copy.append(
    node('p', 'Pameran Seni Kontemporer', 'eyebrow'),
    node('h1', 'Pameran Seni MAX 12'),
    node('p', 'Tema: Surealisme', 'theme-pill'),
    node('p', greeting, 'lead'),
  );
  const actions = node('div', '', 'exhibit-actions');
  actions.append(link('Jelajahi karya', 'karya', 'primary cta-accent'));
  if (isAdmin()) {
    actions.append(link('Catat kunjungan', 'kunjungan', 'btn-link cta-outline-light'));
  } else {
    actions.append(link('Lihat lokasi instalasi', 'instalasi', 'btn-link cta-outline-light'));
  }
  copy.append(actions);

  const motif = node('div', '', 'surreal-motif');
  motif.setAttribute('aria-hidden', 'true');
  const orbit = node('div', '', 'surreal-orbit');
  const portal = node('div', '', 'surreal-portal');
  portal.append(node('div', '', 'surreal-prism'));
  orbit.append(portal);
  motif.append(orbit, node('span', 'Realitas · Imajinasi', 'surreal-caption'));

  feature.append(copy, motif);

  const stats = node('dl', '', 'stats');
  const metrics = [
    ['Karya dalam katalog', data.karya.length],
    ['Kreator & tim', data.kreator.length],
    ['Catatan kunjungan', data.kunjungan.length],
    ['Lokasi instalasi', data.instalasi.length],
  ];
  for (const [title, count] of metrics) {
    const item = node('div');
    item.append(node('dt', title), node('dd', String(count)));
    stats.append(item);
  }

  const heading = node('div', '', 'heading');
  const headingCopy = node('div');
  headingCopy.append(
    node('h2', 'Karya dalam pameran'),
    node('p', 'Pilih karya untuk membuka detail media, lokasi instalasi, dan peran kreator.'),
  );
  heading.append(headingCopy, link('Lihat semua karya', 'karya', 'btn-link'));

  const grid = node('div', '', 'catalog-grid');
  for (const artwork of data.karya) {
    grid.append(buildArtworkCard(artwork));
  }

  main.append(feature, stats, heading, grid);
}

function renderCatalog() {
  const screen = screens.karya;
  const titleWrap = node('div');
  titleWrap.append(node('h1', screen.title), node('p', screen.description));
  const heading = node('div', '', 'heading');
  heading.append(titleWrap);
  if (isAdmin()) {
    const addBtn = node('button', screen.action, 'primary');
    addBtn.type = 'button';
    addBtn.onclick = () => openEditor('karya');
    heading.append(addBtn);
  }
  main.append(heading);

  const toolbar = node('div', '', 'toolbar');

  const searchWrap = node('div', '', 'toolbar-field');
  const search = node('input');
  search.type = 'search';
  search.id = 'karya-search';
  search.placeholder = 'Cari judul karya, media, atau kreator...';
  const searchLabel = node('label', 'Cari judul karya');
  searchLabel.htmlFor = search.id;
  searchWrap.append(searchLabel, search);

  const filterWrap = node('div', '', 'toolbar-field filter-field');
  const categorySelect = node('select');
  categorySelect.id = 'karya-category-filter';
  categorySelect.add(new Option('Semua kategori', ''));
  for (const cat of data.kategori) {
    categorySelect.add(new Option(cat.nama, String(cat.id)));
  }
  const filterLabel = node('label', 'Saring kategori');
  filterLabel.htmlFor = categorySelect.id;
  filterWrap.append(filterLabel, categorySelect);

  const countInfo = node('p', '', 'toolbar-count');
  toolbar.append(searchWrap, filterWrap, countInfo);

  const results = node('div');
  results.setAttribute('aria-live', 'polite');
  main.append(toolbar, results);

  const url = new URL(location.href);
  const hashParams = new URLSearchParams(url.hash.split('?')[1]);
  search.value = hashParams.get('cari') ?? '';
  categorySelect.value = hashParams.get('kategori') ?? '';

  const showResults = () => {
    const query = search.value.trim().toLocaleLowerCase('id-ID');
    const selectedCategory = categorySelect.value;

    const filtered = data.karya.filter((artwork) => {
      if (selectedCategory && String(artwork.kategori) !== selectedCategory) return false;
      if (!query) return true;
      const haystack = [
        artwork.judul,
        artwork.media,
        related('kategori', artwork.kategori),
        related('instalasi', artwork.instalasi),
        creatorSummary(artwork.id),
      ].join(' ').toLocaleLowerCase('id-ID');
      return haystack.includes(query);
    });

    countInfo.textContent = `Menampilkan ${filtered.length} dari ${data.karya.length} karya`;

    if (!filtered.length) {
      const emptyMsg = (query || selectedCategory)
        ? 'Tidak ada karya yang cocok dengan pencarian atau kategori yang dipilih.'
        : 'Belum ada karya dalam katalog.';
      results.replaceChildren(node('p', emptyMsg, 'empty'));
      return;
    }

    const grid = node('div', '', 'catalog-grid');
    for (const artwork of filtered) {
      grid.append(buildArtworkCard(artwork));
    }
    results.replaceChildren(grid);
  };

  const syncParams = () => {
    const params = new URLSearchParams();
    if (search.value.trim()) params.set('cari', search.value.trim());
    if (categorySelect.value) params.set('kategori', categorySelect.value);
    url.hash = 'karya' + (params.size ? '?' + params : '');
    history.replaceState(null, '', url);
    showResults();
  };

  search.oninput = syncParams;
  categorySelect.onchange = syncParams;
  showResults();
}

function renderMaster(route) {
  const screen = screens[route];
  const titleWrap = node('div');
  titleWrap.append(node('h1', screen.title), node('p', screen.description));
  const heading = node('div', '', 'heading');
  heading.append(titleWrap);
  if (isAdmin()) {
    const addBtn = node('button', screen.action, 'primary');
    addBtn.type = 'button';
    addBtn.onclick = () => openEditor(route);
    heading.append(addBtn);
  }
  main.append(heading);

  const tabs = node('nav', '', 'tabs');
  tabs.setAttribute('aria-label', 'Jelajah kategori, instalasi, dan kreator');
  for (const key of master) {
    const tab = link(screens[key].title, key);
    if (key === route) tab.setAttribute('aria-current', 'page');
    tabs.append(tab);
  }
  main.append(tabs);

  const toolbar = node('div', '', 'toolbar');
  const searchWrap = node('div', '', 'toolbar-field');
  const search = node('input');
  search.type = 'search';
  search.id = 'table-search';
  search.placeholder = 'Cari ' + screen.title.toLowerCase() + '...';
  const searchLabel = node('label', 'Cari ' + screen.title.toLowerCase());
  searchLabel.htmlFor = search.id;
  searchWrap.append(searchLabel, search);
  const countInfo = node('p', '', 'toolbar-count');
  toolbar.append(searchWrap, countInfo);

  const results = node('div');
  results.setAttribute('aria-live', 'polite');
  main.append(toolbar, results);

  const getRelatedWorks = (entry) => {
    if (route === 'kategori') {
      return data.karya
        .filter((work) => work.kategori === entry.id)
        .map((work) => ({work, note: related('instalasi', work.instalasi)}));
    }
    if (route === 'instalasi') {
      return data.karya
        .filter((work) => work.instalasi === entry.id)
        .map((work) => ({work, note: related('kategori', work.kategori)}));
    }
    return data.kepemilikan
      .filter((linkItem) => linkItem.kreator === entry.id)
      .map((linkItem) => ({
        work: findById('karya', linkItem.karya),
        note: linkItem.peran || 'Kreator',
      }))
      .filter((item) => Boolean(item.work));
  };

  const showResults = () => {
    const query = search.value.trim().toLocaleLowerCase('id-ID');
    const items = data[route].filter((entry) => {
      if (!query) return true;
      const worksText = getRelatedWorks(entry).map((w) => w.work.judul + ' ' + w.note).join(' ');
      const haystack = [entry.nama, entry.deskripsi, entry.lokasi, entry.jenis, entry.nim, entry.email, worksText]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('id-ID');
      return haystack.includes(query);
    });

    countInfo.textContent = `${items.length} entri`;

    if (!items.length) {
      results.replaceChildren(node('p', 'Tidak ada data yang cocok.', 'empty'));
      return;
    }

    const grid = node('div', '', 'relation-grid');
    for (const entry of items) {
      const card = node('article', '', 'relation-card');
      const head = node('div', '', 'relation-head');
      const info = node('div');
      info.append(node('h2', entry.nama));

      if (route === 'kategori') {
        info.append(node('p', entry.deskripsi || 'Belum ada deskripsi kategori.', 'relation-sub'));
      } else if (route === 'instalasi') {
        info.append(node('p', entry.lokasi ? 'Lokasi denah: ' + entry.lokasi : 'Lokasi denah: Belum ditentukan', 'relation-sub'));
      } else {
        const metaParts = [entry.jenis];
        if (entry.nim) metaParts.push('NIM ' + entry.nim);
        if (entry.email) metaParts.push(entry.email);
        info.append(node('p', metaParts.join(' · '), 'relation-sub'));
      }

      head.append(info);
      if (isAdmin()) {
        const editBtn = node('button', 'Ubah', 'btn-sm');
        editBtn.type = 'button';
        editBtn.onclick = () => openEditor(route, entry.id);
        head.append(editBtn);
      }

      const relatedWorks = getRelatedWorks(entry);
      const worksBox = node('div', '', 'relation-works');
      worksBox.append(node('span', `Karya terkait (${relatedWorks.length})`, 'relation-works-label'));

      if (relatedWorks.length) {
        const chipList = node('div', '', 'work-chip-list');
        for (const {work, note} of relatedWorks) {
          const chip = node('button', `${work.judul} (${note})`, 'work-chip');
          chip.type = 'button';
          chip.onclick = () => openArtworkDetail(work.id);
          chipList.append(chip);
        }
        worksBox.append(chipList);
      } else {
        worksBox.append(node('p', 'Belum ada karya yang terhubung.', 'relation-sub'));
      }

      card.append(head, worksBox);
      grid.append(card);
    }
    results.replaceChildren(grid);
  };

  search.oninput = showResults;
  showResults();
}

function renderVisitorsAndVisits(route) {
  const screen = screens[route];
  const titleWrap = node('div');
  titleWrap.append(node('h1', screen.title), node('p', screen.description));

  const heading = node('div', '', 'heading');
  const actionWrap = node('div', '', 'exhibit-actions');
  if (route === 'kunjungan') {
    const newVisitorBtn = node('button', 'Daftar pengunjung baru');
    newVisitorBtn.type = 'button';
    newVisitorBtn.onclick = () => openEditor('pengunjung');
    actionWrap.append(newVisitorBtn);
  } else {
    const addBtn = node('button', screen.action, 'primary');
    addBtn.type = 'button';
    addBtn.onclick = () => openEditor(route);
    actionWrap.append(addBtn);
  }
  heading.append(titleWrap, actionWrap);
  main.append(heading);

  if (route === 'kunjungan') {
    const panel = node('section', '', 'visit-panel');
    panel.setAttribute('aria-label', 'Formulir pencatatan kunjungan');
    panel.append(
      node('h2', 'Catat Kunjungan Baru'),
      node('p', 'Pilih pengunjung yang sudah terdaftar. Pengunjung yang sama dapat dicatat kembali pada waktu kunjungan berikutnya tanpa membuat identitas ganda.', 'visit-panel-note'),
    );

    const quickForm = node('form', '', 'visit-form-grid');
    const visitorLabel = node('label', 'Pengunjung terdaftar');
    const visitorSelect = node('select');
    visitorSelect.name = 'pengunjung';
    visitorSelect.required = true;
    visitorSelect.add(new Option('Pilih pengunjung...', ''));
    for (const v of data.pengunjung) {
      const aff = visitorAffiliation(v);
      const labelText = aff !== '—' ? `${v.nama} (${aff})` : v.nama;
      visitorSelect.add(new Option(labelText, String(v.id)));
    }
    visitorLabel.append(visitorSelect);

    const dateLabel = node('label', 'Tanggal');
    const dateInput = node('input');
    dateInput.type = 'date';
    dateInput.name = 'tanggal';
    dateInput.required = true;
    dateInput.value = new Date().toISOString().slice(0, 10);
    dateLabel.append(dateInput);

    const timeLabel = node('label', 'Waktu masuk');
    const timeInput = node('input');
    timeInput.type = 'time';
    timeInput.name = 'waktu';
    const now = new Date();
    timeInput.value = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    timeLabel.append(timeInput);

    const submitBtn = node('button', 'Simpan kunjungan', 'primary');
    submitBtn.type = 'submit';

    quickForm.append(visitorLabel, dateLabel, timeLabel, submitBtn);
    quickForm.onsubmit = (event) => {
      event.preventDefault();
      const visitorId = Number(visitorSelect.value);
      if (!visitorId || !dateInput.value) {
        notify('Pilih pengunjung dan tanggal kunjungan terlebih dahulu.');
        return;
      }
      const nextId = Math.max(0, ...data.kunjungan.map((item) => item.id)) + 1;
      const next = {
        ...data,
        kunjungan: [
          ...data.kunjungan,
          {
            id: nextId,
            pengunjung: visitorId,
            tanggal: dateInput.value,
            waktu: timeInput.value,
          },
        ],
      };
      try {
        saveData(next);
        render();
        const visitorName = related('pengunjung', visitorId);
        notify(`Kunjungan untuk ${visitorName} berhasil dicatat (total ${visitCountFor(visitorId)} kali).`);
      } catch {
        notify('Data belum tersimpan. Periksa izin penyimpanan browser.');
      }
    };

    panel.append(quickForm);
    main.append(panel);
  }

  const toolbar = node('div', '', 'toolbar');
  const searchWrap = node('div', '', 'toolbar-field');
  const search = node('input');
  search.type = 'search';
  search.id = 'table-search';
  search.placeholder = 'Cari ' + screen.title.toLowerCase() + '...';
  const label = node('label', 'Cari ' + screen.title.toLowerCase());
  label.htmlFor = search.id;
  searchWrap.append(label, search);
  const countInfo = node('p', '', 'toolbar-count');
  toolbar.append(searchWrap, countInfo);

  const results = node('div');
  results.setAttribute('aria-live', 'polite');
  main.append(toolbar, results);

  const showResults = () => {
    const source = route === 'kunjungan'
      ? data.kunjungan.toSorted((a, b) => (b.tanggal + b.waktu).localeCompare(a.tanggal + a.waktu) || b.id - a.id)
      : data.pengunjung;
    const query = search.value.trim().toLocaleLowerCase('id-ID');
    const rows = source
      .map((row) => ({id: row.id, values: screen.values(row)}))
      .filter((row) => row.values.some((value) => String(value).toLocaleLowerCase('id-ID').includes(query)));

    countInfo.textContent = `${rows.length} catatan`;

    if (!rows.length) {
      const emptyMsg = query
        ? 'Tidak ada hasil untuk pencarian ini.'
        : 'Belum ada data. Gunakan formulir di atas untuk menambahkan.';
      results.replaceChildren(node('p', emptyMsg, 'empty'));
      return;
    }

    const extraBuilder = route === 'pengunjung'
      ? (visitorId) => {
          const btn = node('button', 'Catat kunjungan', 'btn-sm');
          btn.type = 'button';
          btn.onclick = () => {
            openEditor('kunjungan', undefined, {pengunjung: visitorId});
          };
          return btn;
        }
      : null;

    results.replaceChildren(table(screen.columns, rows, (id) => openEditor(route, id), extraBuilder));
  };

  const url = new URL(location.href);
  search.value = new URLSearchParams(url.hash.split('?')[1]).get('cari') ?? '';
  showResults();
  search.oninput = () => {
    const params = new URLSearchParams();
    if (search.value) params.set('cari', search.value);
    url.hash = route + (params.size ? '?' + params : '');
    history.replaceState(null, '', url);
    showResults();
  };
}

function openEditor(route, id, defaults = {}) {
  if (!isAdmin()) return;
  const screen = screens[route];
  const entry = id !== undefined ? findById(route, id) : undefined;
  const existingLinks = route === 'karya'
    ? data.kepemilikan.filter((row) => row.karya === id)
    : [];

  inputArea.replaceChildren();
  error.hidden = true;
  document.querySelector('#editor-title').textContent = entry
    ? 'Ubah ' + screen.title.toLowerCase()
    : screen.action;

  for (const item of screen.fields) {
    const label = node('label', item.label + (item.required ? ' (wajib)' : ''));
    const isSelect = Boolean(item.pick || item.choices);
    const control = node(isSelect ? 'select' : item.type === 'textarea' ? 'textarea' : 'input');
    if (isSelect) {
      control.add(new Option('Pilih ' + item.label.toLowerCase(), ''));
      const choices = item.pick
        ? data[item.pick].map((row) => [row.nama, row.id])
        : item.choices.map((value) => [value, value]);
      for (const [choiceLabel, value] of choices) {
        control.add(new Option(choiceLabel, value));
      }
    } else if (control.tagName === 'INPUT') {
      control.type = item.type ?? 'text';
    }
    for (const key of ['required', 'maxLength', 'min', 'max']) {
      if (item[key] !== undefined) control[key] = item[key];
    }
    const initialValue = entry?.[item.key] ?? defaults[item.key] ?? '';
    control.value = initialValue;
    if (route === 'kunjungan' && !entry && item.key === 'tanggal' && !initialValue) {
      control.value = new Date().toISOString().slice(0, 10);
    }
    control.name = item.key;
    label.append(control);
    inputArea.append(label);
  }

  if (route === 'karya') {
    const pickerWrap = node('div');
    pickerWrap.append(node('label', 'Kreator dan perannya'));
    const picker = node('div', '', 'creator-picker');
    for (const creator of data.kreator) {
      const linkMatch = existingLinks.find((item) => item.kreator === creator.id);
      const row = node('div', '', 'creator-picker-row');

      const checkbox = node('input');
      checkbox.type = 'checkbox';
      checkbox.name = 'kreator';
      checkbox.value = String(creator.id);
      checkbox.checked = Boolean(linkMatch);

      const nameSpan = node('span', creator.nama);

      const roleInput = node('input');
      roleInput.type = 'text';
      roleInput.name = 'peran_' + creator.id;
      roleInput.placeholder = 'Peran (mis. Tim artistik)';
      roleInput.maxLength = 50;
      roleInput.value = linkMatch?.peran ?? '';

      row.append(checkbox, nameSpan, roleInput);
      picker.append(row);
    }
    pickerWrap.append(picker);
    inputArea.append(pickerWrap);
  }

  form.onsubmit = (event) => {
    event.preventDefault();
    const inputs = new FormData(form);
    const row = {id: id ?? (Math.max(0, ...data[route].map((item) => item.id)) + 1)};

    for (const item of screen.fields) {
      const value = String(inputs.get(item.key) ?? '').trim();
      if (item.required && !value) {
        error.textContent = item.label + ' wajib diisi.';
        error.hidden = false;
        form.elements[item.key].focus();
        return;
      }
      row[item.key] = item.pick ? Number(value) : value;
    }

    if (route === 'kreator' && row.nim && data.kreator.some((item) => item.id !== id && item.nim === row.nim)) {
      error.textContent = 'NIM ini sudah terdaftar.';
      error.hidden = false;
      form.elements.nim.focus();
      return;
    }

    const next = {
      ...data,
      [route]: entry
        ? data[route].map((item) => (item.id === id ? row : item))
        : [...data[route], row],
    };

    if (route === 'karya') {
      const selectedCreators = inputs.getAll('kreator').map((val) => Number(val));
      next.kepemilikan = [
        ...data.kepemilikan.filter((item) => item.karya !== row.id),
        ...selectedCreators.map((creatorId) => ({
          karya: row.id,
          kreator: creatorId,
          peran: String(inputs.get('peran_' + creatorId) ?? '').trim() || 'Kreator',
        })),
      ];
    }

    try {
      saveData(next);
    } catch {
      error.textContent = 'Data belum tersimpan. Periksa izin penyimpanan browser.';
      error.hidden = false;
      return;
    }

    dialog.close();
    render();
    notify(screen.title + ' berhasil disimpan di browser ini.');
    main.focus();
  };

  dialog.showModal();
}

function applyRoleVisibility() {
  const admin = isAdmin();
  document.querySelectorAll('[data-admin-only]').forEach((el) => {
    el.hidden = !admin;
  });

  if (admin) {
    roleBadge.textContent = 'Admin Pengelola';
  } else if (session) {
    roleBadge.textContent = `Pengunjung · ${session.nama} (${session.prodi}, Smt ${session.semester})`;
  }
}

function showAuthGate() {
  appShell.hidden = true;
  authGate.hidden = false;
  authError.hidden = true;
  const dateInput = panelVisitor.elements.tanggal;
  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().slice(0, 10);
  }
}

function enterApp() {
  authGate.hidden = true;
  appShell.hidden = false;
  appShell.classList.remove('is-entering');
  void appShell.offsetWidth;
  appShell.classList.add('is-entering');
  applyRoleVisibility();
  render();
}

function switchAuthTab(mode) {
  const visitorMode = mode === 'visitor';
  authError.hidden = true;

  tabVisitor.classList.toggle('is-active', visitorMode);
  tabVisitor.setAttribute('aria-selected', String(visitorMode));
  tabAdmin.classList.toggle('is-active', !visitorMode);
  tabAdmin.setAttribute('aria-selected', String(!visitorMode));

  panelVisitor.hidden = !visitorMode;
  panelAdmin.hidden = visitorMode;
  panelVisitor.classList.toggle('is-active', visitorMode);
  panelAdmin.classList.toggle('is-active', !visitorMode);
}

tabVisitor.onclick = () => switchAuthTab('visitor');
tabAdmin.onclick = () => switchAuthTab('admin');

panelVisitor.onsubmit = (event) => {
  event.preventDefault();
  authError.hidden = true;
  const fd = new FormData(panelVisitor);
  const nama = String(fd.get('nama') ?? '').trim();
  const semester = String(fd.get('semester') ?? '').trim();
  const prodi = String(fd.get('prodi') ?? '').trim();
  const tanggal = String(fd.get('tanggal') ?? '').trim();

  if (!nama || !semester || !prodi || !tanggal) {
    authError.textContent = 'Lengkapi nama lengkap, semester, prodi, dan tanggal kehadiran.';
    authError.hidden = false;
    return;
  }

  let visitor = data.pengunjung.find(
    (p) =>
      p.nama.toLocaleLowerCase('id-ID') === nama.toLocaleLowerCase('id-ID') &&
      String(p.prodi ?? '').toLocaleLowerCase('id-ID') === prodi.toLocaleLowerCase('id-ID') &&
      String(p.semester ?? '') === semester,
  );

  let nextVisitors = data.pengunjung;
  if (!visitor) {
    const nextVisitorId = Math.max(0, ...data.pengunjung.map((p) => p.id)) + 1;
    visitor = {
      id: nextVisitorId,
      nama,
      semester,
      prodi,
      email: '',
      telepon: '',
      instansi: `${prodi} (Smt ${semester})`,
    };
    nextVisitors = [...data.pengunjung, visitor];
  }

  const now = new Date();
  const waktu = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  const nextVisitId = Math.max(0, ...data.kunjungan.map((k) => k.id)) + 1;

  const nextData = {
    ...data,
    pengunjung: nextVisitors,
    kunjungan: [
      ...data.kunjungan,
      {
        id: nextVisitId,
        pengunjung: visitor.id,
        tanggal,
        waktu,
      },
    ],
  };

  try {
    saveData(nextData);
  } catch {
    authError.textContent = 'Gagal menyimpan data kunjungan di penyimpanan lokal browser.';
    authError.hidden = false;
    return;
  }

  saveSession({
    role: 'pengunjung',
    visitorId: visitor.id,
    nama: visitor.nama,
    semester,
    prodi,
    tanggal,
  });

  location.hash = '#ringkasan';
  enterApp();
  notify(`Selamat datang, ${visitor.nama}. Kehadiran Anda pada ${formatDate(tanggal)} telah dicatat.`);
};

panelAdmin.onsubmit = (event) => {
  event.preventDefault();
  authError.hidden = true;
  const fd = new FormData(panelAdmin);
  const emailInput = String(fd.get('email') ?? '').trim().toLowerCase();
  const passwordInput = String(fd.get('password') ?? '');

  if (emailInput !== ADMIN_EMAIL || passwordInput !== ADMIN_PASS) {
    authError.textContent = 'Email atau kata sandi admin tidak sesuai.';
    authError.hidden = false;
    panelAdmin.elements.password.focus();
    return;
  }

  saveSession({
    role: 'admin',
    email: ADMIN_EMAIL,
  });

  panelAdmin.reset();
  location.hash = '#ringkasan';
  enterApp();
  notify('Berhasil masuk sebagai Admin MAX 12.');
};

logoutBtn.onclick = () => {
  saveSession(null);
  status.hidden = true;
  if (detailDialog.open) detailDialog.close();
  if (dialog.open) dialog.close();
  panelAdmin.reset();
  switchAuthTab('visitor');
  showAuthGate();
};

function render() {
  if (!session) return;

  let route = location.hash.slice(1).split('?')[0] || 'ringkasan';
  if (route === 'konten') return;

  if (!isAdmin() && (route === 'pengunjung' || route === 'kunjungan')) {
    route = 'ringkasan';
    history.replaceState(null, '', '#ringkasan');
  }

  status.hidden = true;

  const isScreen = Object.hasOwn(screens, route);
  const selected = isScreen ? (master.includes(route) ? 'kategori' : route) : 'ringkasan';

  document.querySelectorAll('.top nav a').forEach((anchor) => {
    if (anchor.hash === '#' + selected) anchor.setAttribute('aria-current', 'page');
    else anchor.removeAttribute('aria-current');
  });

  main.classList.remove('is-transitioning');
  main.replaceChildren();

  if (route === 'karya') {
    renderCatalog();
  } else if (master.includes(route)) {
    renderMaster(route);
  } else if ((route === 'pengunjung' || route === 'kunjungan') && isAdmin()) {
    renderVisitorsAndVisits(route);
  } else {
    renderSummary();
  }

  void main.offsetWidth;
  main.classList.add('is-transitioning');
}

document.querySelector('#cancel').onclick = () => dialog.close();
document.querySelector('#detail-close').onclick = () => detailDialog.close();
document.querySelector('#detail-done').onclick = () => detailDialog.close();
document.querySelector('#reset-demo').onclick = () => {
  if (!isAdmin()) return;
  localStorage.removeItem(storageKey);
  data = structuredClone(seed);
  render();
  notify('Data contoh pameran MAX 12 dikembalikan ke kondisi awal.');
};

window.addEventListener('hashchange', render);

if (session) {
  enterApp();
} else {
  showAuthGate();
}
