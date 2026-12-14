/* Penyempurnaan tampilan: banner, hitung naik, grafik donat, progres dapur, animasi muncul. */
(function () {
  const countUp = el => {
    const raw = el.textContent, m = raw.match(/[\d.,]+/); if (!m) return;
    const num = parseFloat(m[0].replace(/\./g, '').replace(',', '.')), dec = m[0].includes(',') ? m[0].split(',')[1].length : 0;
    const pre = raw.slice(0, m.index), suf = raw.slice(m.index + m[0].length), t0 = performance.now();
    (function f(t) { const k = Math.min(1, (t - t0) / 1000), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + (num * e).toLocaleString('id-ID', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf; if (k < 1) requestAnimationFrame(f); })(t0);
  };
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .08 }) : null;
  function beranda(v) {
    if (v.querySelector('.hero2')) return;
    const h = new Date().getHours(), sapa = h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam';
    v.querySelector('.stats').insertAdjacentHTML('beforebegin', `<section class="hero2"><div><span class="eyebrow">Selamat ${sapa} &middot; Badan Gizi Nasional</span>
      <h2>Pantau gizi anak bangsa, setiap hari.</h2><p>${T.dapur.length} dapur SPPG menyuplai ${T.sekolah.length} sekolah dan ${fmt(T.siswa.length)} siswa. Distribusi, menu, dan data alergi dalam satu tempat.</p>
      <div class="hero-a"><a class="btn" href="#pengiriman">${ic('truck')}Lihat pengiriman</a><a class="btn sec" href="#siswa">${ic('alert')}Data alergi</a><a class="btn sec" href="#laporan">${ic('report')}Laporan</a></div></div>
      <div class="hero-art"><span>${ic('menu')}</span><span>${ic('leaf')}</span><span>${ic('school')}</span></div></section>`);
    const st = [['Diterima Lengkap', '#3f9e45'], ['Diterima Sebagian', '#d9a441'], ['Dalam Pengiriman', '#1e4fa3']], n = T.kirim.length;
    const cnt = st.map(([s]) => T.kirim.filter(x => x.status_penerimaan === s).length); let cum = 0;
    const arcs = st.map(([, c], i) => { const p = cnt[i] / n * 100, a = `<circle cx="21" cy="21" r="15.9155" stroke="${c}" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${25 - cum + 25}"/>`; cum += p; return a; }).join('');
    const dk = T.dapur.map(d => { const r = T.kirim.filter(x => x.id_sppg === d.id_sppg), a = r.reduce((s, x) => s + x.porsi_terkirim, 0), b = r.reduce((s, x) => s + x.porsi_diterima, 0);
      return `<div class="dk"><div><span><b>${d.nama_dapur}</b></span><span>${fmt(b)} / ${fmt(a)} porsi</span></div><div class="t"><i data-w="${a ? b / a * 100 : 0}"></i></div></div>`; }).join('');
    v.querySelector('#chart').closest('.panel').insertAdjacentHTML('afterend', `<div class="cols2">
      <section class="panel"><div class="panel-h"><div><h2>${ic('check', 'hi')}Status Penerimaan</h2><p>Seluruh pengiriman yang tercatat.</p></div></div><div class="panel-b"><div class="donut">
        <svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.9155" stroke="#e6edf7"/>${arcs}<text class="c" x="21" y="22.5" transform="rotate(90 21 21)">${fmt(n)}</text></svg>
        <div class="lg">${st.map(([s, c], i) => `<div><i style="background:${c}"></i>${s}<b>${fmt(cnt[i])}</b></div>`).join('')}</div></div></div></section>
      <section class="panel"><div class="panel-h"><div><h2>${ic('kitchen', 'hi')}Kinerja Dapur</h2><p>Porsi diterima dibanding porsi terkirim.</p></div></div><div class="panel-b">${dk}</div></section></div>`);
    setTimeout(() => v.querySelectorAll('.dk .t i').forEach(i => i.style.width = i.dataset.w + '%'), 150);
    v.querySelectorAll('.stat b').forEach(countUp);
  }
  const run = () => {
    const v = document.querySelector('#view'); if ((location.hash || '#beranda') === '#beranda') beranda(v);
    v.querySelectorAll('.panel,.stat,.hero2').forEach((e, i) => { if (!e.classList.contains('rv')) { e.classList.add('rv'); e.style.transitionDelay = Math.min(i, 6) * 60 + 'ms'; } io ? io.observe(e) : e.classList.add('in'); });
  };
  const up = document.createElement('button'); up.className = 'totop'; up.setAttribute('aria-label', 'Kembali ke atas'); up.innerHTML = ic('arrow'); up.firstChild.style.transform = 'rotate(-90deg)';
  up.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' }); document.body.appendChild(up);
  addEventListener('scroll', () => { up.classList.toggle('on', scrollY > 400); document.querySelector('.site-header').classList.toggle('sc', scrollY > 10); }, { passive: true });
  addEventListener('hashchange', run); run();
})();
