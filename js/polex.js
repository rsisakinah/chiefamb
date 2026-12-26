// Laporan Poli Exclusive. Data pasien hanya di memori, tidak disimpan di perangkat.
let PX = [], SUMBER = 'polex';
const lbl = (a, b) => SUMBER === 'vaksin' ? b : a;
const WARNA = ['#14C8B4', '#F5B84B', '#7FA8FF', '#F0647A', '#B48CF2', '#8A9BA0'];
const hitung = (rows, k) => Object.entries(rows.reduce((o, r) => { const n = k(r) || 'Belum diisi'; o[n] = (o[n] || 0) + 1; return o; }, {}));
const banyak = e => e.sort((a, b) => b[1] - a[1]);

function lingkaran(judul, e) {
  e = banyak(e);
  if (e.length > 5) e = [...e.slice(0, 5), ['Lainnya', e.slice(5).reduce((t, x) => t + x[1], 0)]];
  const total = e.reduce((t, x) => t + x[1], 0);
  let p = 0;
  const g = e.map(([, n], i) => `${WARNA[i]} ${p}% ${p += n / total * 100}%`).join();
  return `<div class="card"><h2>${judul}</h2><div class="pie-wrap"><div class="pie" style="background:conic-gradient(${g})"></div><div>${
    e.map(([k, n], i) => `<div><i style="background:${WARNA[i]}"></i>${esc(k)}: ${n} (${Math.round(n / total * 100)}%)</div>`).join('')}</div></div></div>`;
}
function batang(judul, e) {
  const max = Math.max(1, ...e.map(x => x[1]));
  return `<div class="card"><h2>${judul}</h2>${e.map(([k, n]) => `<div>${esc(k)}: <b>${n}</b><div class="bar" style="width:${n / max * 100}%"></div></div>`).join('')}</div>`;
}

function polexAwal() {
  const hari = new Date().toLocaleDateString('sv');
  $('#polex').innerHTML = `<div class="privat"><button data-s="polex">Poli Exclusive</button> <button data-s="vaksin">Vaksin</button></div>
    <h2>${lbl('Poli Exclusive', 'Vaksin Internasional')}</h2><div class="card filter">
    <label>Dari<input type="date" id="pDari" value="${hari.slice(0, 8)}01"></label>
    <label>Sampai<input type="date" id="pSampai" value="${hari}"></label>
    ${[['dokter', lbl('Dokter', 'Vaksin')], ['jenis', lbl('Penjamin', 'Paket')], ['sasa', lbl('Baru/Lama', 'Pernah vaksin')], ...lbl([['status', 'Status']], [])].map(([k, l]) => `<label>${l}<select data-f="${k}"><option value="">Semua</option></select></label>`).join('')}
    <label>Cari nama / ${lbl('No RM', 'nomor')}<input id="pCari" type="search"></label></div><div id="pHasil">Memuat…</div>`;
  $('#polex').onchange = e => /^p(Dari|Sampai)$/.test(e.target.id) ? polexMuat() : polexGambar();
  document.querySelectorAll('[data-s]').forEach(b => { b.disabled = b.dataset.s === SUMBER; b.onclick = () => { SUMBER = b.dataset.s; PX = []; polexAwal(); }; });
  polexMuat();
}
async function polexMuat() {
  const el = $('#pHasil'), minta = polexMuat.no = (polexMuat.no || 0) + 1;
  el.textContent = 'Memuat…';
  try {
    const rows = (await api('polex', { sumber: SUMBER, dari: $('#pDari').value, sampai: $('#pSampai').value })).data;
    if (minta !== polexMuat.no || !el.isConnected) return;
    PX = rows;
    document.querySelectorAll('[data-f]').forEach(s => {
      const lama = s.value;
      s.innerHTML = '<option value="">Semua</option>' + [...new Set(PX.map(r => r[s.dataset.f]).filter(Boolean))].sort().map(v => `<option>${esc(v)}</option>`).join('');
      s.value = lama;
    });
    polexGambar();
  } catch (x) { el.textContent = x.message; }
}
function saring() {
  const q = $('#pCari').value.trim().toLowerCase(), f = [...document.querySelectorAll('[data-f]')].filter(s => s.value);
  return PX.filter(r => f.every(s => r[s.dataset.f] === s.value) && (!q || `${r.nama} ${r.rm}`.toLowerCase().includes(q)));
}
function polexGambar() {
  const rows = saring(), aktif = rows.filter(r => r.status !== 'Batal');
  const bulan = hitung(aktif, r => String(r.tgl).slice(0, 7)).sort((a, b) => a[0].localeCompare(b[0]));
  $('#pHasil').innerHTML = `<p><span class="angka">${aktif.length}</span>kunjungan (tanpa yang batal)</p>`
    + (aktif.length ? lingkaran(lbl('Penjamin', 'Paket'), hitung(aktif, r => r.jenis)) + (aktif.some(r => r.sasa) ? lingkaran(lbl('Pasien baru dan lama', 'Pernah vaksin'), hitung(aktif, r => r.sasa)) : '')
      + batang('Per bulan', bulan) + batang(lbl('Per dokter', 'Per jenis vaksin'), banyak(hitung(SUMBER === 'vaksin' ? aktif.flatMap(r => r.dokter.split(' + ').map(d => ({ d }))) : aktif.map(r => ({ d: r.dokter })), r => r.d))) : '')
    + `<div class="card privat"><h2>Data pendaftaran (${rows.length})</h2><p>Ketuk baris untuk membuka nama.</p>${rows.slice(0, 100).map(r =>
      `<button class="baris" data-i="${PX.indexOf(r)}">${esc(r.tgl)} · ••••• · ${esc(r.dokter)} · ${esc(r.jenis)} · ${esc(r.status)}</button>`).join('')}
      ${rows.length > 100 ? '<p>Menampilkan 100 teratas. Persempit filter atau unduh lampiran.</p>' : ''}</div>
    <div class="privat"><button id="pRekap">Cetak / PDF rekap (tanpa nama)</button> <button id="pLampiran">Lampiran daftar pasien (CSV)</button></div>`;
  document.querySelectorAll('.baris').forEach(b => b.onclick = () => {
    const r = PX[b.dataset.i];
    b.textContent = `${r.tgl} ${r.jam || ''} · ${r.nama} · ${lbl('RM', 'No.')} ${r.rm || '-'} · ${r.dokter} · ${r.jenis} · ${r.status}`;
  });
  $('#pRekap').onclick = () => print();
  $('#pLampiran').onclick = () => {
    if (!confirm('Berkas berisi nama pasien dan No RM. Unduh?')) return;
    const sel = v => `"${String(v ?? '').replace(/^[=+@-]/, "'$&").replace(/"/g, '""')}"`;
    const isi = [['Tanggal', 'Jam', 'Nama', lbl('No RM', 'Nomor'), lbl('Baru/Lama', 'Pernah vaksin'), lbl('Penjamin', 'Paket'), lbl('Dokter', 'Vaksin'), 'Status'], ...saring().map(r => [r.tgl, r.jam, r.nama, r.rm, r.sasa, r.jenis, r.dokter, r.status])]
      .map(b => b.map(sel).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + isi], { type: 'text/csv' }));
    a.download = `pasien_${SUMBER}_${$('#pDari').value}_${$('#pSampai').value}.csv`;
    a.click();
  };
}
