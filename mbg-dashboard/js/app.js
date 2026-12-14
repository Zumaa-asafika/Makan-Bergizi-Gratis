/* Sistem Informasi Program Makan Bergizi Gratis */
const $ = s => document.querySelector(s);
const fmt = n => Number(n).toLocaleString('id-ID');
const fmt2 = n => Number(n).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const fd = iso => { if (!iso) return '-'; const [y, m, d] = iso.split('-'); return `${+d} ${BLN[m - 1]} ${y}`; };
const ic = (n, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const T = {};
for (const k in DB) T[k] = DB[k].r.map(r => Object.fromEntries(DB[k].c.map((c, i) => [c, r[i]])));
const LS_ALG = 'mbg_alergi_v1', ALG_AWAL = JSON.stringify(T.alergi);
try { const s = localStorage.getItem(LS_ALG); if (s) T.alergi = JSON.parse(s); } catch (e) { }
const saveAlg = () => { try { localStorage.setItem(LS_ALG, JSON.stringify(T.alergi)); } catch (e) { } };
const LS_KJ = 'mbg_kirim_jadwal_v1', KJ_AWAL = JSON.stringify({ kirim: T.kirim, jadwal: T.jadwal });
try { const s = localStorage.getItem(LS_KJ); if (s) { const o = JSON.parse(s); T.kirim = o.kirim; T.jadwal = o.jadwal; } } catch (e) { }
const saveKJ = () => { try { localStorage.setItem(LS_KJ, JSON.stringify({ kirim: T.kirim, jadwal: T.jadwal })); } catch (e) { } };
const by = (a, k) => Object.fromEntries(a.map(x => [x[k], x]));
const SEK = by(T.sekolah, 'id_sekolah'), SIS = by(T.siswa, 'nisn'), BHN = by(T.bahan, 'id_bahan'),
  PKT = by(T.paket, 'id_paket_menu'), JDW = by(T.jadwal, 'id_jadwal'), DPR = by(T.dapur, 'id_sppg');
const S = { date: '2026-12-10' };

const cls = { 'Diterima Lengkap': 'g', 'Diterima': 'g', 'Diterima Sebagian': 'y', 'Dalam Pengiriman': 'n', 'Belum Diterima': 'r', 'Diganti (Alergi)': 'y', Ringan: 'g', Sedang: 'y', Berat: 'r' };
const SI = { 'Diterima Lengkap': 'check', Diterima: 'check', 'Diterima Sebagian': 'alert', 'Dalam Pengiriman': 'clock', 'Belum Diterima': 'alert', 'Diganti (Alergi)': 'alert', Sedang: 'alert', Berat: 'alert' };
const badge = s => `<span class="st ${cls[s] || 'n'}">${SI[s] ? ic(SI[s]) : ''}${esc(s)}</span>`;
const alergiOf = nisn => T.alergi.filter(a => a.nisn === nisn);
let toastT;
const toast = m => { const t = $('#toast'); t.innerHTML = ic('check') + esc(m); t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2500) };

const head = (title, desc) => `<h1 class="page-title">${title}</h1><p class="page-desc">${desc}</p>`;
const PI = { alg: 'alert', chart: 'chart', dist: 'truck', alr: 'alert', dp: 'kitchen', jw: 'cal', pk: 'menu', bh: 'leaf', kr: 'truck', sw: 'users', ksw: 'menu', q1: 'leaf', q2: 'school' };
const panel = (title, sub, id, extra = '') => `<section class="panel"><div class="panel-h"><div><h2>${ic(PI[id] || 'report', 'hi')}${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</div><div class="panel-b" id="${id}"></div></section>`;

/* jendela dialog */
function modal(title, body, foot) {
  const o = document.createElement('div'); o.className = 'mdl';
  o.innerHTML = `<div class="mdl-box" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="mdl-h"><h2>${esc(title)}</h2><button type="button" class="x" aria-label="Tutup">${ic('x')}</button></div><div class="mdl-b">${body}</div><div class="mdl-f">${foot}</div></div>`;
  const k = e => { if (e.key === 'Escape') close(); };
  const close = () => { o.remove(); document.removeEventListener('keydown', k); };
  document.addEventListener('keydown', k);
  o.addEventListener('mousedown', e => { if (e.target === o) close(); });
  o.querySelector('.x').onclick = close;
  o.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  document.body.appendChild(o);
  const f = o.querySelector('select:not(:disabled),input,textarea,button.btn'); if (f) f.focus();
  return { el: o, close };
}
function ask(title, msg, label, fn, danger) {
  const m = modal(title, `<p>${msg}</p>`, `<button type="button" class="btn sec" data-close>Batal</button><button type="button" class="btn ${danger ? 'danger' : ''}" id="ok">${label}</button>`);
  m.el.querySelector('#ok').onclick = () => { m.close(); fn(); };
}

/* tabel: cari, urut (klik judul kolom), halaman */
function grid(el, cols, rows, o = {}) {
  const size = o.size || 10;
  let q = '', sk = -1, asc = 1, p = 0;
  el.innerHTML = (o.search ? `<div class="toolbar"><label class="sbox">${ic('search')}<input type="search" class="search" placeholder="${o.search}" aria-label="Pencarian"></label></div>` : '') +
    `<div class="tw"><table><thead><tr></tr></thead><tbody></tbody></table></div><div class="pager"><span></span><div></div></div>`;
  const thead = el.querySelector('thead tr'), tbody = el.querySelector('tbody'), info = el.querySelector('.pager span'), nav = el.querySelector('.pager div');
  const draw = () => {
    let r = rows;
    if (q) r = r.filter(x => cols.map(c => c.v(x)).join(' ').toLowerCase().includes(q.toLowerCase()));
    if (sk >= 0) r = [...r].sort((a, b) => { const x = cols[sk].v(a), y = cols[sk].v(b); return (x > y ? 1 : x < y ? -1 : 0) * asc });
    const pages = Math.max(1, Math.ceil(r.length / size)); p = Math.min(p, pages - 1);
    thead.innerHTML = cols.map((c, i) => `<th data-i="${i}" class="${c.n ? 'num' : ''}">${c.h}${c.h ? `<span class="sort ${sk == i ? 'on ' + (asc > 0 ? 'up' : 'dn') : ''}">${ic(sk == i ? 'chevron' : 'sort')}</span>` : ''}</th>`).join('');
    tbody.innerHTML = r.slice(p * size, p * size + size).map(x => `<tr>${cols.map(c => `<td class="${c.n ? 'num' : ''}">${c.f ? c.f(x) : esc(c.v(x))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="empty">${ic('inbox')}<br>Data tidak ditemukan.</td></tr>`;
    const a = r.length ? p * size + 1 : 0, b = Math.min(r.length, p * size + size);
    info.textContent = `Menampilkan ${fmt(a)}\u2013${fmt(b)} dari ${fmt(r.length)} data`;
    nav.innerHTML = `<button class="btn sec sm" data-d="-1" ${p == 0 ? 'disabled' : ''}>${ic('chevron', 'flip')}Sebelumnya</button><span>Hal. ${p + 1} dari ${pages}</span><button class="btn sec sm" data-d="1" ${p >= pages - 1 ? 'disabled' : ''}>Berikutnya${ic('chevron')}</button>`;
    thead.querySelectorAll('th').forEach(h => h.onclick = () => { const i = +h.dataset.i; asc = sk == i ? -asc : 1; sk = i; draw() });
    nav.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { p += +b.dataset.d; draw() });
  };
  const inp = el.querySelector('input');
  if (inp) inp.oninput = e => { q = e.target.value; p = 0; draw() };
  draw();
}

function downloadCSV(name, header, rows) {
  const line = r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';');
  const blob = new Blob(['\ufeff' + [header, ...rows].map(line).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

/* ---------- Beranda ---------- */
function dash(v) {
  const k = T.kirim, kt = k.reduce((a, x) => a + x.porsi_terkirim, 0), kd = k.reduce((a, x) => a + x.porsi_diterima, 0);
  const sAlergi = new Set(T.alergi.map(a => a.nisn)).size;
  const st = [['Dapur SPPG', T.dapur.length, 'jadwal', 'kitchen'], ['Sekolah penerima', T.sekolah.length, 'siswa', 'school'], ['Siswa terdaftar', fmt(T.siswa.length), 'siswa', 'users'],
    ['Porsi terkirim', fmt(kt), 'pengiriman', 'truck'], ['Tingkat penerimaan', (kd / kt * 100).toFixed(1).replace('.', ',') + '%', 'pengiriman', 'check'], ['Siswa dengan alergi', fmt(sAlergi), 'siswa', 'alert']];
  const dates = [...new Set(k.map(x => x.tanggal_kirim))].sort(), tot = d => k.filter(x => x.tanggal_kirim === d).reduce((a, x) => a + x.porsi_diterima, 0), mx = Math.max(...dates.map(tot));
  v.innerHTML = head('Program Makan Bergizi Gratis', 'Pantauan distribusi makan bergizi gratis dari dapur SPPG ke sekolah penerima.') +
    `<div class="stats">${st.map(([l, n, t, i]) => `<a class="stat" href="#${t}"><span class="tile">${ic(i)}</span><div><b>${n}</b><span>${l}</span></div>${ic('arrow', 'go')}</a>`).join('')}</div>` +
    panel('Porsi Diterima per Hari', 'Pilih salah satu batang untuk melihat rincian pada tanggal tersebut.', 'chart') +
    `<div class="cols2">${panel('Distribusi ke Sekolah', '', 'dist')}${panel('Siswa dengan Alergi pada Menu Hari Ini', '', 'alr')}</div>`;
  const draw = () => {
    $('#chart').innerHTML = `<div class="chart">${dates.map(d => `<button class="bar ${d == S.date ? 'on' : ''}" data-d="${d}" title="${fd(d)}: ${fmt(tot(d))} porsi"><span>${fmt(tot(d))}</span><i style="height:${Math.max(2, tot(d) / mx * 140)}px"></i></button>`).join('')}</div>` +
      `<div class="axis">${dates.map(d => `<div class="${d == S.date ? 'on' : ''}">${d.slice(8)}/${d.slice(5, 7)}</div>`).join('')}</div>`;
    $('#chart').querySelectorAll('.bar').forEach(c => c.onclick = () => { S.date = c.dataset.d; draw() });
    const rows = k.filter(x => x.tanggal_kirim === S.date), got = new Set(rows.map(x => x.id_sekolah)), miss = T.sekolah.filter(s => !got.has(s.id_sekolah));
    $('#dist').innerHTML = `<p style="margin-bottom:.6rem"><b>${fd(S.date)}</b></p>` + (rows.length ?
      `<div class="tw"><table><thead><tr><th>Sekolah</th><th class="num">Terkirim</th><th class="num">Diterima</th><th>Status</th></tr></thead><tbody>` +
      rows.map(x => `<tr><td>${esc(SEK[x.id_sekolah].nama_sekolah)}</td><td class="num">${fmt(x.porsi_terkirim)}</td><td class="num">${fmt(x.porsi_diterima)}</td><td>${badge(x.status_penerimaan)}</td></tr>`).join('') + '</tbody></table></div>' : '<p class="empty">Belum ada pengiriman pada tanggal ini.</p>') +
      (rows.length && miss.length ? `<p class="note"><b>Belum menerima:</b> ${miss.map(s => esc(s.nama_sekolah)).join(', ')}</p>` : '');
    const hit = [];
    T.jadwal.filter(j => j.tanggal_menu === S.date).forEach(j => T.detail.filter(d => d.id_paket_menu === j.id_paket_menu).forEach(d => T.alergi.filter(a => a.id_bahan === d.id_bahan).forEach(a => hit.push({ j, a }))));
    $('#alr').innerHTML = hit.length ? `<div class="tw"><table><thead><tr><th>Siswa</th><th>Sekolah</th><th>Bahan</th><th>Tingkat</th></tr></thead><tbody>` +
      hit.slice(0, 8).map(({ a }) => { const s = SIS[a.nisn]; return `<tr><td>${esc(s.nama_siswa)}</td><td>${esc(SEK[s.id_sekolah].nama_sekolah)}</td><td>${esc(BHN[a.id_bahan].nama_bahan)}</td><td>${badge(a.tingkat_alergi)}</td></tr>` }).join('') +
      `</tbody></table></div>` + `<p class="note">${hit.length > 8 ? `Menampilkan 8 dari ${hit.length} siswa. ` : ''}<a class="more" href="#siswa">Lihat seluruh data siswa${ic('arrow')}</a></p>` : '<p class="empty">Tidak ada siswa dengan risiko alergi pada menu tanggal ini.</p>';
  };
  draw();
}

/* ---------- Dapur & Jadwal ---------- */
function jadwal(v) {
  v.innerHTML = head('Dapur & Jadwal Menu', 'Daftar dapur SPPG dan jadwal menu harian untuk masing-masing dapur.') +
    panel('Daftar Dapur SPPG', '', 'dp') +
    panel('Jadwal Menu Harian', '', 'jw', `<div class="toolbar" style="margin:0"><label for="jf">Dapur</label><select id="jf"><option value="">Semua dapur</option>${T.dapur.map(d => `<option value="${d.id_sppg}">${esc(d.nama_dapur)}</option>`).join('')}</select><button class="btn sm" id="jadd">${ic('plus')}Tambah Jadwal</button><button class="btn sec sm" id="jreset">${ic('refresh')}Pulihkan Data Awal</button></div>`);
  grid($('#dp'), [{ h: 'Kode', v: r => r.id_sppg }, { h: 'Nama Dapur', v: r => r.nama_dapur }, { h: 'Alamat', v: r => r.alamat },
    { h: 'Kapasitas', n: 1, v: r => r.kapasitas_porsi, f: r => fmt(r.kapasitas_porsi) + ' porsi/hari' },
    { h: 'Sekolah Dilayani', n: 1, v: r => new Set(T.kirim.filter(x => x.id_sppg == r.id_sppg).map(x => x.id_sekolah)).size }], T.dapur, { size: 5 });
  const f = () => {
    const cur = $('#jf').value;
    grid($('#jw'), [{ h: 'Tanggal', v: r => r.tanggal_menu, f: r => fd(r.tanggal_menu) }, { h: 'Hari', v: r => r.keterangan_harian }, { h: 'Dapur', v: r => DPR[r.id_sppg].nama_dapur },
      { h: 'Menu', v: r => PKT[r.id_paket_menu].nama_menu },
      { h: 'Pengiriman', v: r => T.kirim.filter(x => x.id_jadwal == r.id_jadwal).length, f: r => { const n = T.kirim.filter(x => x.id_jadwal == r.id_jadwal).length; return n ? `<span class="st g">${n} sekolah</span>` : '<span class="st y">Belum ada</span>' } },
      { h: '', v: r => '', f: r => `<div class="acts"><button class="btn sec sm" data-jact="edit" data-jid="${r.id_jadwal}">${ic('edit')}Ubah</button><button class="btn sec sm del" data-jact="del" data-jid="${r.id_jadwal}">${ic('trash')}Hapus</button></div>` }],
      T.jadwal.filter(j => !cur || j.id_sppg == cur).sort((a, b) => a.tanggal_menu > b.tanggal_menu ? 1 : -1), { size: 10, search: 'Cari menu atau tanggal...' });
  };
  $('#jf').onchange = f; $('#jadd').onclick = () => KJ.jadwal(null, f); $('#jreset').onclick = () => KJ.reset(f);
  $('#jw').onclick = e => { const b = e.target.closest('[data-jact]'); if (!b) return; const r = T.jadwal.find(x => x.id_jadwal == b.dataset.jid); if (r) b.dataset.jact == 'edit' ? KJ.jadwal(r, f) : KJ.delJadwal(r, f); };
  f();
}

/* ---------- Menu & Bahan ---------- */
function menu(v) {
  v.innerHTML = head('Menu & Bahan Baku', 'Paket menu beserta kebutuhan bahan per porsi, dan persediaan bahan baku di gudang.') +
    panel('Paket Menu', 'Pilih menu untuk melihat kandungan gizi dan kebutuhan bahan per 1 porsi.', 'pk') + panel('Persediaan Bahan Baku', '', 'bh');
  $('#pk').innerHTML = T.paket.map(p => `<div class="acc"><button type="button">${ic('chevron', 'chev')}<b>${esc(p.nama_menu)}</b><em>${p.id_paket_menu}</em></button><div class="acc-b"><p class="gizi">${esc(p.kandungan_gizi)}</p>${T.detail.filter(d => d.id_paket_menu == p.id_paket_menu).map(d => `<span class="tag">${esc(BHN[d.id_bahan].nama_bahan)} &middot; ${String(d.jumlah_kebutuhan).replace('.', ',')} ${BHN[d.id_bahan].satuan}</span>`).join('')}</div></div>`).join('');
  $('#pk').querySelectorAll('.acc>button').forEach(b => b.onclick = () => b.parentElement.classList.toggle('on'));
  const mx = Math.max(...T.bahan.map(b => b.stok));
  grid($('#bh'), [{ h: 'Kode', v: r => r.id_bahan }, { h: 'Nama Bahan', v: r => r.nama_bahan },
    { h: 'Stok', n: 1, v: r => r.stok, f: r => `<div class="meter" style="justify-content:flex-end"><i><b style="width:${r.stok / mx * 100}%"></b></i>${fmt(r.stok)}</div>` }, { h: 'Satuan', v: r => r.satuan }], T.bahan, { size: 10, search: 'Cari bahan...' });
}

/* ---------- Pengiriman ---------- */
function kirim(v) {
  v.innerHTML = head('Pengiriman Harian', 'Catatan pengiriman makanan dari dapur ke sekolah, beserta jumlah porsi yang diterima.') +
    panel('Data Pengiriman', '', 'kr', `<div class="toolbar" style="margin:0"><label for="kd">Tanggal</label><input type="date" id="kd"><label for="ks">Status</label><select id="ks"><option value="">Semua</option>${[...new Set(T.kirim.map(x => x.status_penerimaan))].map(s => `<option>${s}</option>`).join('')}</select><button class="btn sec sm" id="ka">${ic('refresh')}Reset</button><button class="btn sm" id="kadd">${ic('plus')}Tambah Pengiriman</button><button class="btn sec sm" id="kreset">${ic('refresh')}Pulihkan Data Awal</button></div>`);
  const f = () => {
    const d = $('#kd').value, s = $('#ks').value;
    grid($('#kr'), [{ h: 'No. Pengiriman', v: r => r.id_pengiriman }, { h: 'Tanggal', v: r => r.tanggal_kirim, f: r => fd(r.tanggal_kirim) }, { h: 'Dapur', v: r => r.id_sppg }, { h: 'Sekolah', v: r => SEK[r.id_sekolah].nama_sekolah },
      { h: 'Terkirim', n: 1, v: r => r.porsi_terkirim }, { h: 'Diterima', n: 1, v: r => r.porsi_diterima }, { h: 'Status', v: r => r.status_penerimaan, f: r => badge(r.status_penerimaan) },
      { h: '', v: r => '', f: r => `<div class="acts">${r.status_penerimaan == 'Diterima Lengkap' ? '' : `<button class="btn sm" data-id="${r.id_pengiriman}">${ic('check')}Konfirmasi</button>`}<button class="btn sec sm" data-kact="edit" data-kid="${r.id_pengiriman}">${ic('edit')}Ubah</button><button class="btn sec sm del" data-kact="del" data-kid="${r.id_pengiriman}">${ic('trash')}Hapus</button></div>` }],
      T.kirim.filter(x => (!d || x.tanggal_kirim == d) && (!s || x.status_penerimaan == s)), { size: 12, search: 'Cari sekolah atau nomor pengiriman...' });
    $('#kr').querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
      const r = T.kirim.find(x => x.id_pengiriman == b.dataset.id);
      if (!confirm(`Konfirmasi penerimaan lengkap untuk ${SEK[r.id_sekolah].nama_sekolah} (${fd(r.tanggal_kirim)})?`)) return;
      r.porsi_diterima = r.porsi_terkirim; r.status_penerimaan = 'Diterima Lengkap'; saveKJ(); toast('Penerimaan ' + r.id_pengiriman + ' telah dikonfirmasi.'); f();
    });
  };
  $('#kd').onchange = $('#ks').onchange = f; $('#kadd').onclick = () => KJ.kirim(null, f); $('#kreset').onclick = () => KJ.reset(f);
  $('#kr').onclick = e => { const b = e.target.closest('[data-kact]'); if (!b) return; const r = T.kirim.find(x => x.id_pengiriman == b.dataset.kid); if (r) b.dataset.kact == 'edit' ? KJ.kirim(r, f) : KJ.delKirim(r, f); }; $('#ka').onclick = () => { $('#kd').value = ''; $('#ks').value = ''; f() }; f();
}

/* ---------- Siswa & Alergi ---------- */
function siswa(v) {
  v.innerHTML = head('Data Siswa & Alergi', 'Data siswa penerima program, riwayat alergi makanan, dan catatan konsumsi harian.') +
    panel('Data Alergi Siswa', 'Tambah, ubah, atau hapus catatan alergi makanan siswa.', 'alg', `<div class="toolbar" style="margin:0"><button class="btn sm" id="ag-add">${ic('plus')}Tambah Data Alergi</button><button class="btn sec sm" id="ag-reset">${ic('refresh')}Pulihkan Data Awal</button></div>`) +
    panel('Daftar Siswa', '', 'sw', `<div class="toolbar" style="margin:0"><label for="sf">Sekolah</label><select id="sf"><option value="">Semua sekolah</option>${T.sekolah.map(s => `<option value="${s.id_sekolah}">${esc(s.nama_sekolah)}</option>`).join('')}</select></div>`) +
    panel('Konsumsi Siswa', 'Status paket makan yang diterima siswa pada jadwal terpilih.', 'ksw', '<div class="toolbar" style="margin:0"><label for="kj">Jadwal</label><select id="kj"></select></div>');
  const f = () => {
    const cur = $('#sf').value;
    grid($('#sw'), [{ h: 'NISN', v: r => r.nisn }, { h: 'Nama Siswa', v: r => r.nama_siswa }, { h: 'Sekolah', v: r => SEK[r.id_sekolah].nama_sekolah }, { h: 'Kelas', v: r => r.kelas },
      { h: 'Alergi', v: r => alergiOf(r.nisn).map(a => BHN[a.id_bahan].nama_bahan).join(', '), f: r => alergiOf(r.nisn).map(a => `<span class="st ${cls[a.tingkat_alergi]}" title="${esc(a.catatan_alergi)}">${esc(BHN[a.id_bahan].nama_bahan)}</span>`).join(' ') || '<span style="color:#8a94a3">-</span>' }],
      T.siswa.filter(s => !cur || s.id_sekolah == cur), { size: 10, search: 'Cari nama atau NISN...' });
  };
  $('#sf').onchange = f; f();
  /* --- CRUD alergi --- */
  const drawAlg = () => grid($('#alg'), [{ h: 'ID', v: r => r.id_riwayat_alergi }, { h: 'Siswa', v: r => SIS[r.nisn].nama_siswa + ' ' + r.nisn, f: r => `${esc(SIS[r.nisn].nama_siswa)}<br><small class="mut">${r.nisn}</small>` },
    { h: 'Sekolah', v: r => SEK[SIS[r.nisn].id_sekolah].nama_sekolah }, { h: 'Bahan', v: r => BHN[r.id_bahan].nama_bahan }, { h: 'Tingkat', v: r => r.tingkat_alergi, f: r => badge(r.tingkat_alergi) },
    { h: 'Catatan', v: r => r.catatan_alergi || '' },
    { h: 'Aksi', v: r => '', f: r => `<div class="acts"><button class="btn sec sm" data-act="edit" data-id="${r.id_riwayat_alergi}" aria-label="Ubah">${ic('edit')}Ubah</button><button class="btn sec sm del" data-act="del" data-id="${r.id_riwayat_alergi}" aria-label="Hapus">${ic('trash')}Hapus</button></div>` }],
    [...T.alergi].sort((a, b) => a.id_riwayat_alergi > b.id_riwayat_alergi ? 1 : -1), { size: 8, search: 'Cari siswa, NISN, atau bahan...' });
  const refresh = () => { drawAlg(); f(); };
  const nextId = () => 'ALG-' + String(Math.max(0, ...T.alergi.map(a => parseInt(a.id_riwayat_alergi.slice(4)) || 0)) + 1).padStart(3, '0');
  const opt = (arr, val, txt, sel) => arr.map(x => `<option value="${esc(val(x))}" ${val(x) == sel ? 'selected' : ''}>${esc(txt(x))}</option>`).join('');
  function form(rec) {
    const edit = !!rec, s = edit ? SIS[rec.nisn] : null;
    const m = modal(edit ? 'Ubah Data Alergi' : 'Tambah Data Alergi', `<form id="fa" novalidate>
      <div class="field"><label for="fs">Sekolah</label><select id="fs" ${edit ? 'disabled' : ''}><option value="">Pilih sekolah</option>${opt(T.sekolah, x => x.id_sekolah, x => x.nama_sekolah, s && s.id_sekolah)}</select></div>
      <div class="field"><label for="fn">Siswa</label><select id="fn" ${edit ? 'disabled' : ''}><option value="">Pilih siswa</option>${edit ? opt([s], x => x.nisn, x => `${x.nama_siswa} (${x.nisn})`, s.nisn) : ''}</select></div>
      <div class="field"><label for="fb">Bahan penyebab alergi</label><select id="fb"><option value="">Pilih bahan</option>${opt(T.bahan, x => x.id_bahan, x => x.nama_bahan, rec && rec.id_bahan)}</select></div>
      <div class="field"><label for="ft">Tingkat alergi</label><select id="ft"><option value="">Pilih tingkat</option>${opt(['Ringan', 'Sedang', 'Berat'], x => x, x => x, rec && rec.tingkat_alergi)}</select></div>
      <div class="field"><label for="fc">Catatan</label><textarea id="fc" rows="3" maxlength="200" placeholder="Contoh: muncul ruam kulit, hindari sepenuhnya">${rec ? esc(rec.catatan_alergi || '') : ''}</textarea></div>
      <p class="err" id="fe" role="alert"></p></form>`,
      `<button type="button" class="btn sec" data-close>Batal</button><button type="button" class="btn" id="fsv">${ic('check')}Simpan</button>`);
    const el = m.el, $$ = q => el.querySelector(q);
    if (!edit) $$('#fs').onchange = () => { $$('#fn').innerHTML = '<option value="">Pilih siswa</option>' + opt(T.siswa.filter(x => x.id_sekolah == $$('#fs').value), x => x.nisn, x => `${x.nama_siswa} (${x.nisn})`); };
    const err = t => { $$('#fe').textContent = t; };
    const save = () => {
      const nisn = edit ? rec.nisn : $$('#fn').value, bahan = $$('#fb').value, tk = $$('#ft').value, cat = $$('#fc').value.trim();
      if (!nisn) return err('Pilih sekolah dan siswa terlebih dahulu.');
      if (!bahan) return err('Pilih bahan penyebab alergi.');
      if (!tk) return err('Pilih tingkat alergi.');
      if (T.alergi.some(a => a.nisn === nisn && a.id_bahan === bahan && a !== rec)) return err(`${SIS[nisn].nama_siswa} sudah memiliki catatan alergi untuk ${BHN[bahan].nama_bahan}. Ubah data yang sudah ada.`);
      if (edit) Object.assign(rec, { id_bahan: bahan, tingkat_alergi: tk, catatan_alergi: cat });
      else T.alergi.push({ id_riwayat_alergi: nextId(), nisn, id_bahan: bahan, tingkat_alergi: tk, catatan_alergi: cat });
      saveAlg(); m.close(); toast(edit ? 'Data alergi berhasil diperbarui.' : 'Data alergi berhasil ditambahkan.'); refresh();
    };
    $$('#fsv').onclick = save; $$('#fa').onsubmit = e => { e.preventDefault(); save(); };
  }
  $('#ag-add').onclick = () => form();
  $('#ag-reset').onclick = () => ask('Pulihkan Data Awal', 'Semua perubahan pada data alergi akan dibatalkan dan dikembalikan ke data awal. Lanjutkan?', 'Pulihkan', () => { T.alergi = JSON.parse(ALG_AWAL); saveAlg(); toast('Data alergi dipulihkan ke data awal.'); refresh(); });
  $('#alg').onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const r = T.alergi.find(x => x.id_riwayat_alergi === b.dataset.id); if (!r) return;
    if (b.dataset.act === 'edit') return form(r);
    ask('Hapus Data Alergi', `Hapus catatan alergi <b>${esc(BHN[r.id_bahan].nama_bahan)}</b> milik <b>${esc(SIS[r.nisn].nama_siswa)}</b>? Tindakan ini tidak dapat dibatalkan.`, `${ic('trash')}Hapus`, () => { T.alergi.splice(T.alergi.indexOf(r), 1); saveAlg(); toast('Data alergi telah dihapus.'); refresh(); }, true);
  };
  drawAlg();

  const js = [...new Set(T.konsumsi.map(x => x.id_jadwal))].sort();
  $('#kj').innerHTML = js.map(j => `<option value="${j}">${fd(JDW[j].tanggal_menu)} &ndash; ${esc(DPR[JDW[j].id_sppg].nama_dapur)}</option>`).join('');
  if (js.includes('JDW-009')) $('#kj').value = 'JDW-009';
  const g = () => grid($('#ksw'), [{ h: 'NISN', v: r => r.nisn }, { h: 'Nama Siswa', v: r => SIS[r.nisn].nama_siswa }, { h: 'Sekolah', v: r => SEK[SIS[r.nisn].id_sekolah].nama_sekolah }, { h: 'Status', v: r => r.status_paket, f: r => badge(r.status_paket) }],
    T.konsumsi.filter(x => x.id_jadwal == $('#kj').value), { size: 10, search: 'Cari nama atau NISN...' });
  $('#kj').onchange = g; g();
}

/* ---------- Laporan ---------- */
function laporan(v) {
  v.innerHTML = head('Laporan', 'Rekapitulasi kebutuhan bahan baku dan pemantauan sekolah yang belum menerima distribusi.') +
    panel('Rekapitulasi Kebutuhan Bahan Baku', 'Dihitung dari jumlah porsi terkirim dikalikan kebutuhan bahan per porsi.', 'q1',
      `<div class="toolbar" style="margin:0"><label for="a">Periode</label><input type="date" id="a" value="2026-11-30"><label for="b">s.d.</label><input type="date" id="b" value="2026-12-06"><button class="btn sm" id="r1">${ic('filter')}Tampilkan</button><button class="btn sec sm" id="x1">${ic('download')}Unduh CSV</button></div>`) +
    panel('Sekolah yang Belum Menerima Distribusi', 'Sekolah yang tidak memiliki catatan pengiriman pada tanggal yang dipilih.', 'q2',
      `<div class="toolbar" style="margin:0"><label for="c">Tanggal</label><input type="date" id="c" value="2026-12-10"><button class="btn sm" id="r2">${ic('filter')}Tampilkan</button><button class="btn sec sm" id="x2">${ic('download')}Unduh CSV</button></div>`);
  let d1 = [], d2 = [];
  const r1 = () => {
    const a = $('#a').value, b = $('#b').value, tot = {};
    T.jadwal.filter(j => j.tanggal_menu >= a && j.tanggal_menu <= b).forEach(j => T.kirim.filter(x => x.id_jadwal == j.id_jadwal).forEach(x => T.detail.filter(d => d.id_paket_menu == j.id_paket_menu).forEach(d => tot[d.id_bahan] = (tot[d.id_bahan] || 0) + d.jumlah_kebutuhan * x.porsi_terkirim)));
    d1 = Object.entries(tot).sort().map(([id, n]) => ({ id, n, b: BHN[id] }));
    $('#q1').innerHTML = `<p class="note" style="margin:0 0 .6rem">Periode <b>${fd(a)}</b> sampai <b>${fd(b)}</b></p><div id="t1"></div>`;
    grid($('#t1'), [{ h: 'Kode', v: r => r.id }, { h: 'Bahan', v: r => r.b.nama_bahan }, { h: 'Satuan', v: r => r.b.satuan }, { h: 'Total Kebutuhan', n: 1, v: r => r.n, f: r => fmt2(r.n) },
      { h: 'Stok Gudang', n: 1, v: r => r.b.stok, f: r => fmt(r.b.stok) }, { h: 'Keterangan', v: r => r.n <= r.b.stok, f: r => r.n <= r.b.stok ? '<span class="st g">Mencukupi</span>' : '<span class="st r">Perlu tambahan</span>' }], d1, { size: 20 });
  };
  const r2 = () => {
    const d = $('#c').value, got = new Set(T.kirim.filter(x => x.tanggal_kirim == d).map(x => x.id_sekolah));
    d2 = T.sekolah.filter(s => !got.has(s.id_sekolah));
    $('#q2').innerHTML = `<p class="note" style="margin:0 0 .6rem"><b>${d2.length}</b> dari ${T.sekolah.length} sekolah belum menerima distribusi pada <b>${fd(d)}</b>.</p><div id="t2"></div>`;
    grid($('#t2'), [{ h: 'Kode', v: r => r.id_sekolah }, { h: 'Nama Sekolah', v: r => r.nama_sekolah }, { h: 'Alamat', v: r => r.alamat_sekolah }], d2, { size: 10 });
  };
  $('#r1').onclick = r1; $('#r2').onclick = r2;
  $('#x1').onclick = () => { if (!d1.length) return toast('Tidak ada data untuk diunduh.'); downloadCSV(`kebutuhan-bahan-${$('#a').value}_${$('#b').value}.csv`, ['Kode', 'Bahan', 'Satuan', 'Total Kebutuhan', 'Stok Gudang'], d1.map(r => [r.id, r.b.nama_bahan, r.b.satuan, r.n.toFixed(2), r.b.stok])) };
  $('#x2').onclick = () => { if (!d2.length) return toast('Tidak ada data untuk diunduh.'); downloadCSV(`sekolah-belum-menerima-${$('#c').value}.csv`, ['Kode', 'Nama Sekolah', 'Alamat'], d2.map(s => [s.id_sekolah, s.nama_sekolah, s.alamat_sekolah])) };
  r1(); r2();
}

/* ---------- Navigasi (berbasis alamat #) ---------- */
const PAGES = [['beranda', 'Beranda', dash, 'Program Makan Bergizi Gratis', 'home'], ['jadwal', 'Dapur & Jadwal', jadwal, 'Dapur & Jadwal Menu', 'kitchen'], ['menu', 'Menu & Bahan', menu, 'Menu & Bahan Baku', 'menu'],
  ['pengiriman', 'Pengiriman', kirim, 'Pengiriman Harian', 'truck'], ['siswa', 'Siswa & Alergi', siswa, 'Data Siswa & Alergi', 'users'], ['laporan', 'Laporan', laporan, 'Laporan', 'report']];
$('#tabs').innerHTML = PAGES.map(([id, l, , , i]) => `<li><a href="#${id}" data-p="${id}">${ic(i)}<span>${l}</span></a></li>`).join('');
$('#today').textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function route() {
  const id = (location.hash || '#beranda').slice(1), pg = PAGES.find(p => p[0] == id) || PAGES[0];
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.p == pg[0]));
  $('#crumbs').innerHTML = pg[0] == 'beranda' ? 'Beranda' : `<a href="#beranda">${ic('home')}Beranda</a>${ic('chevron', 'sep')}${pg[1]}`;
  document.title = pg[0] == 'beranda' ? 'Sistem Informasi Program Makan Bergizi Gratis' : `${pg[3]} - Sistem Informasi Program Makan Bergizi Gratis`;
  pg[2]($('#view')); window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
route();
