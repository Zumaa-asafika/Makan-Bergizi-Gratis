/* Form tambah / ubah / hapus Pengiriman dan Jadwal Menu.
   Validasi meniru aturan di db_mbg_final.sql (CHECK, UNIQUE, FK, kapasitas dapur). */
const KJ = (() => {
  const opt = (a, val, txt, sel) => a.map(x => `<option value="${esc(val(x))}" ${val(x) == sel ? 'selected' : ''}>${esc(txt(x))}</option>`).join('');
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const senin = iso => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
  const nextNo = (a, k, pre) => pre + String(Math.max(0, ...a.map(x => parseInt(x[k].slice(4)) || 0)) + 1).padStart(3, '0');
  const ST = ['Dalam Pengiriman', 'Diterima Lengkap', 'Diterima Sebagian'];
  function shell(title, body, onSave) {
    const m = modal(title, `<form novalidate>${body}<p class="err" role="alert"></p></form>`, `<button type="button" class="btn sec" data-close>Batal</button><button type="button" class="btn" id="sv">${ic('check')}Simpan</button>`);
    const q = s => m.el.querySelector(s), err = t => { q('.err').textContent = t; }, go = () => onSave(q, err, m);
    q('#sv').onclick = go; q('form').onsubmit = e => { e.preventDefault(); go(); };
    return q;
  }
  const fld = (id, label, html) => `<div class="field"><label for="${id}">${label}</label>${html}</div>`;
  const jl = j => `${fd(j.tanggal_menu)} - ${DPR[j.id_sppg].nama_dapur} - ${PKT[j.id_paket_menu].nama_menu}`;

  function kirim(rec, done) {
    const edit = !!rec;
    const q = shell(edit ? 'Ubah Pengiriman' : 'Tambah Pengiriman',
      fld('pj', 'Jadwal menu (dapur & tanggal)', `<select id="pj" ${edit ? 'disabled' : ''}><option value="">Pilih jadwal</option>${opt([...T.jadwal].sort((a, b) => a.tanggal_menu < b.tanggal_menu ? 1 : -1), j => j.id_jadwal, jl, rec && rec.id_jadwal)}</select>`) +
      fld('ps', 'Sekolah penerima', `<select id="ps" ${edit ? 'disabled' : ''}><option value="">Pilih sekolah</option>${opt(T.sekolah, s => s.id_sekolah, s => s.nama_sekolah, rec && rec.id_sekolah)}</select>`) +
      fld('pk', 'Porsi terkirim', `<input type="number" id="pk" min="1" step="1" value="${rec ? rec.porsi_terkirim : ''}">`) +
      fld('pd', 'Porsi diterima', `<input type="number" id="pd" min="0" step="1" value="${rec ? rec.porsi_diterima : 0}">`) +
      fld('pt', 'Status penerimaan', `<select id="pt">${opt(ST, x => x, x => x, rec ? rec.status_penerimaan : 'Dalam Pengiriman')}</select>`),
      (q, err, m) => {
        const jid = q('#pj').value, sid = q('#ps').value, k = +q('#pk').value, d = +q('#pd').value, st = q('#pt').value;
        if (!jid || !sid) return err('Pilih jadwal menu dan sekolah penerima.');
        if (!Number.isInteger(k) || k <= 0) return err('Porsi terkirim harus berupa bilangan bulat lebih dari 0.');
        if (!Number.isInteger(d) || d < 0 || d > k) return err('Porsi diterima harus antara 0 dan jumlah porsi terkirim.');
        if (T.kirim.some(x => x.id_jadwal == jid && x.id_sekolah == sid && x !== rec)) return err('Sekolah ini sudah memiliki pengiriman pada jadwal tersebut. Ubah data yang sudah ada.');
        const j = JDW[jid], cap = DPR[j.id_sppg].kapasitas_porsi, lain = T.kirim.filter(x => x.id_jadwal == jid && x !== rec).reduce((a, x) => a + x.porsi_terkirim, 0);
        if (lain + k > cap) return err(`Total porsi ${DPR[j.id_sppg].nama_dapur} pada ${fd(j.tanggal_menu)} menjadi ${fmt(lain + k)}, melebihi kapasitas ${fmt(cap)} porsi/hari.`);
        if (st == 'Diterima Lengkap' && d != k) return err('Status "Diterima Lengkap" mengharuskan porsi diterima sama dengan porsi terkirim.');
        if (st == 'Diterima Sebagian' && !(d > 0 && d < k)) return err('Status "Diterima Sebagian" mengharuskan porsi diterima lebih dari 0 dan kurang dari porsi terkirim.');
        if (st == 'Dalam Pengiriman' && d != 0) return err('Status "Dalam Pengiriman" mengharuskan porsi diterima 0.');
        if (edit) Object.assign(rec, { porsi_terkirim: k, porsi_diterima: d, status_penerimaan: st });
        else T.kirim.push({ id_pengiriman: `KRM-${jid.slice(4)}-${sid.slice(4)}`, id_sppg: j.id_sppg, id_sekolah: sid, id_jadwal: jid, tanggal_kirim: j.tanggal_menu, porsi_terkirim: k, porsi_diterima: d, status_penerimaan: st });
        saveKJ(); m.close(); toast(edit ? 'Data pengiriman diperbarui.' : 'Pengiriman berhasil ditambahkan.'); done();
      });
    q('#pt').onchange = () => { const s = q('#pt').value; if (s == 'Diterima Lengkap') q('#pd').value = q('#pk').value; if (s == 'Dalam Pengiriman') q('#pd').value = 0; };
  }
  const delKirim = (r, done) => ask('Hapus Pengiriman', `Hapus pengiriman <b>${esc(r.id_pengiriman)}</b> untuk <b>${esc(SEK[r.id_sekolah].nama_sekolah)}</b> (${fd(r.tanggal_kirim)})?`, `${ic('trash')}Hapus`,
    () => { T.kirim.splice(T.kirim.indexOf(r), 1); saveKJ(); toast('Data pengiriman dihapus.'); done(); }, true);

  function jadwal(rec, done) {
    const edit = !!rec, lock = edit && T.kirim.some(x => x.id_jadwal == rec.id_jadwal);
    const q = shell(edit ? 'Ubah Jadwal Menu' : 'Tambah Jadwal Menu',
      fld('jd', 'Dapur SPPG', `<select id="jd" ${lock ? 'disabled' : ''}><option value="">Pilih dapur</option>${opt(T.dapur, d => d.id_sppg, d => d.nama_dapur, rec && rec.id_sppg)}</select>`) +
      fld('jt', 'Tanggal menu', `<input type="date" id="jt" value="${rec ? rec.tanggal_menu : ''}" ${lock ? 'disabled' : ''}>`) +
      fld('jm', 'Paket menu', `<select id="jm"><option value="">Pilih menu</option>${opt(T.paket, p => p.id_paket_menu, p => p.nama_menu, rec && rec.id_paket_menu)}</select>`) +
      fld('jh', 'Hari', `<input id="jh" readonly value="${rec ? esc(rec.keterangan_harian) : ''}">`) + (lock ? '<p class="note">Dapur dan tanggal tidak dapat diubah karena jadwal ini sudah memiliki pengiriman.</p>' : ''),
      (q, err, m) => {
        const sid = rec && lock ? rec.id_sppg : q('#jd').value, tgl = rec && lock ? rec.tanggal_menu : q('#jt').value, pm = q('#jm').value;
        if (!sid || !tgl || !pm) return err('Lengkapi dapur, tanggal, dan paket menu.');
        if (T.jadwal.some(x => x.id_sppg == sid && x.tanggal_menu == tgl && x !== rec)) return err('Dapur ini sudah memiliki menu pada tanggal tersebut (satu menu per dapur per hari).');
        const dup = T.jadwal.find(x => x.id_sppg == sid && x.id_paket_menu == pm && senin(x.tanggal_menu) == senin(tgl) && x !== rec);
        if (dup) return err(`Menu ini sudah dipakai dapur yang sama pada ${fd(dup.tanggal_menu)}. Menu harus berbeda tiap hari dalam satu minggu.`);
        const hari = HARI[new Date(tgl + 'T00:00:00Z').getUTCDay()];
        if (edit) Object.assign(rec, { id_sppg: sid, tanggal_menu: tgl, id_paket_menu: pm, keterangan_harian: hari });
        else { const n = { id_jadwal: nextNo(T.jadwal, 'id_jadwal', 'JDW-'), id_sppg: sid, id_paket_menu: pm, tanggal_menu: tgl, keterangan_harian: hari }; T.jadwal.push(n); JDW[n.id_jadwal] = n; }
        saveKJ(); m.close(); toast(edit ? 'Jadwal menu diperbarui.' : 'Jadwal menu berhasil ditambahkan.'); done();
      });
    q('#jt').onchange = () => { q('#jh').value = q('#jt').value ? HARI[new Date(q('#jt').value + 'T00:00:00Z').getUTCDay()] : ''; };
  }
  const delJadwal = (r, done) => {
    if (T.kirim.some(x => x.id_jadwal == r.id_jadwal) || T.konsumsi.some(x => x.id_jadwal == r.id_jadwal))
      return modal('Tidak Dapat Dihapus', `<p>Jadwal <b>${esc(jl(r))}</b> masih memiliki data pengiriman atau konsumsi siswa, sehingga tidak dapat dihapus (relasi foreign key). Hapus data pengirimannya terlebih dahulu.</p>`, '<button type="button" class="btn" data-close>Mengerti</button>');
    ask('Hapus Jadwal Menu', `Hapus jadwal <b>${esc(jl(r))}</b>?`, `${ic('trash')}Hapus`, () => { T.jadwal.splice(T.jadwal.indexOf(r), 1); delete JDW[r.id_jadwal]; saveKJ(); toast('Jadwal menu dihapus.'); done(); }, true);
  };
  const reset = done => ask('Pulihkan Data Awal', 'Semua perubahan pada data pengiriman dan jadwal menu akan dibatalkan. Lanjutkan?', 'Pulihkan', () => {
    const o = JSON.parse(KJ_AWAL); T.kirim = o.kirim; T.jadwal = o.jadwal; Object.keys(JDW).forEach(k => delete JDW[k]); T.jadwal.forEach(j => JDW[j.id_jadwal] = j);
    saveKJ(); toast('Data pengiriman dan jadwal dipulihkan.'); done();
  });
  return { kirim, jadwal, delKirim, delJadwal, reset };
})();
