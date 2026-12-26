const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let token = sessionStorage.getItem('token');
let data = JSON.parse(sessionStorage.getItem('data') || 'null');

function pesan(t) { const p = $('#pesan'); p.textContent = t; p.hidden = false; clearTimeout(p.t); p.t = setTimeout(() => p.hidden = true, 6000); }

async function api(action, isi) {
  const res = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, token, data: isi }), signal: AbortSignal.timeout(45000) });
  const j = await res.json();
  if (j.code === 'SESI') keluar();
  if (!j.ok) throw new Error(j.message);
  return j;
}
function simpan(d) { data = d; sessionStorage.setItem('data', JSON.stringify(d)); }
function keluar() { sessionStorage.clear(); token = data = null; tampil(); }

const tabel = (judul, baris) => `<div class="scroll"><table><tr>${judul.map(j => `<th>${j}</th>`).join('')}</tr>${
  baris.map(b => `<tr>${b.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${judul.length}">Belum ada data.</td></tr>`}</table></div>`;

const formImpor = (jenis, kolom) => `<div class="card"><h2>Impor</h2><p>Salin dari Excel tanpa judul kolom. Urutan: ${kolom}</p>
  <textarea id="teks" rows="6" aria-label="Data impor"></textarea><p id="pratinjau"></p><button id="kirim" data-jenis="${jenis}" disabled>Simpan</button></div>`;
const baris = () => $('#teks').value.split('\n').filter(x => x.trim()).map(x => x.split(x.includes('\t') ? '\t' : ';'));

async function muatPolex() {
  try {
    const d = (await api('polex', {})).data, el = $('#polex');
    if (!el) return;
    el.innerHTML = `<p><span class="angka">${esc(d.ringkas.total)}</span>kunjungan tahun ini</p>`
      + tabel(['Bulan','Jumlah'], (d.perBulan || []).map(x => [x.nama, x.total]))
      + tabel(['Dokter','Jumlah'], (d.perDokter || []).map(x => [x.dokter, x.total]))
      + tabel(['Penjamin','Jumlah'], (d.perJenis || []).map(x => [x.jenis, x.total]));
  } catch (x) { if ($('#polex')) $('#polex').textContent = x.message; }
}

const halaman = {
  laporan() {
    const r = [...(data.bulanan || [])].sort((a, b) => a.bulan.localeCompare(b.bulan));
    return `<h1>Laporan Laporan</h1><div class="card"><h2>Kunjungan bulanan</h2>${tabel(['Bulan','Umum','BPJS','Lain','Total','Exclusive'],
      r.map(x => [x.bulan, x.umum, x.bpjs, x.lain, +x.umum + +x.bpjs + +x.lain, x.poli_exclusive]))}</div>
      <div class="card"><h2>Poli Exclusive (dari tautan laporan)</h2><div id="polex">Memuat…</div></div>
      ${formImpor('bulanan', 'bulan (2026-01), umum, BPJS, lain-lain, Poli Exclusive')}`;
  },
  dashboard() {
    const hari = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][new Date().getDay()];
    const tgl = new Date().toLocaleDateString('sv');
    const terbaru = {};
    data.jadwal.filter(j => j.hari === hari && j.berlaku_mulai <= tgl).forEach(j => {
      const k = j.nama_dokter + '|' + j.poli;
      if (!terbaru[k] || terbaru[k][0].berlaku_mulai < j.berlaku_mulai) terbaru[k] = [j];
      else if (terbaru[k][0].berlaku_mulai === j.berlaku_mulai) terbaru[k].push(j);
    });
    const sesi = Object.values(terbaru).flat().sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai));
    const batas = new Date(Date.now() + 90 * 864e5).toLocaleDateString('sv');
    const sip = data.petugas.filter(p => p.masa_berlaku_sip && p.masa_berlaku_sip <= batas);
    return `<h1>Dashboard</h1><div class="grid">
      <div class="card"><span class="angka">${data.petugas.length}</span>Petugas</div>
      <div class="card"><span class="angka">${sesi.length}</span>Sesi dokter ${hari}</div>
      <div class="card"><span class="angka">${sip.length}</span>SIP habis ≤ 90 hari</div></div>
      <div class="card"><h2>Jadwal dokter hari ini</h2>${tabel(['Jam','Dokter','Poli'], sesi.map(s => [s.jam_mulai, s.nama_dokter, s.poli]))}</div>
      ${sip.length ? `<div class="card"><h2>SIP perlu diperhatikan</h2>${tabel(['Nama','Berlaku sampai'], sip.map(p => [p.nama_lengkap, p.masa_berlaku_sip]))}</div>` : ''}`;
  },
  petugas: () => `<h1>Petugas</h1><div class="card">${tabel(['Nama','Panggilan','Jabatan','Poli'], data.petugas.map(p => [p.nama_lengkap, p.nama_panggilan, p.jabatan, p.poli_utama]))}</div>
    ${formImpor('petugas', 'nama lengkap, panggilan, jabatan, poli utama, SIP sampai (2027-01-31)')}`,
  jadwal: () => `<h1>Jam Dokter</h1><div class="card">${tabel(['Dokter','Poli','Hari','Mulai','Selesai','Berlaku'], data.jadwal.map(j => [j.nama_dokter, j.poli, j.hari, j.jam_mulai, j.jam_selesai, j.berlaku_mulai]))}</div>
    ${formImpor('jadwal', 'dokter, poli, hari, jam mulai, jam selesai (boleh kosong), berlaku mulai (boleh kosong)')}`
};

function tampil() {
  $('#login').hidden = !!token; $('#app').hidden = !token;
  if (!token || !data) return;
  const nama = halaman[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
  $('#isi').innerHTML = halaman[nama]();
  if (nama === 'laporan') muatPolex();
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('aktif', a.hash === '#' + nama));
}

$('#fLogin').onsubmit = async e => {
  e.preventDefault();
  const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Memeriksa…';
  try {
    const j = await api('login', Object.fromEntries(new FormData(e.target)));
    token = j.token; sessionStorage.setItem('token', token); simpan(j.data); e.target.reset(); tampil();
  } catch (x) { pesan(x.message); }
  b.disabled = false; b.textContent = 'Masuk';
};
$('#keluar').onclick = keluar;
addEventListener('hashchange', tampil);
$('#isi').addEventListener('input', () => {
  const r = baris();
  $('#pratinjau').textContent = r.length ? `${r.length} baris terbaca. Contoh: ${r[0].join(' | ')}` : '';
  $('#kirim').disabled = !r.length;
});
$('#isi').addEventListener('click', async e => {
  if (e.target.id !== 'kirim') return;
  const b = e.target; b.disabled = true;
  try { const j = await api('impor', { jenis: b.dataset.jenis, rows: baris() }); simpan(j.data); tampil(); pesan(j.message); }
  catch (x) { b.disabled = false; pesan(x.message); }
});

tampil();
if (token) api('boot').then(j => { simpan(j.data); if (!$('#teks')?.value) tampil(); }).catch(x => pesan(x.message));
