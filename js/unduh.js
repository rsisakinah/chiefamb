// Format unduhan mengikuti tautan laporan Poli Exclusive (pdf.js dan xlsx.js disalin dari sana).
let INST = {};
const BLN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const tglIndo = (s, pendek) => { const p = String(s || '').split('-').map(Number); return p[0] ? `${p[2]} ${pendek ? BLN[p[1] - 1].slice(0, 3) : BLN[p[1] - 1]} ${p[0]}` : '-'; };
const fmtTgl = s => String(s || '').split('-').reverse().join('/');

function unduhData(tipe) {
  const rows = saring().sort((a, b) => `${a.tgl}${a.jam}`.localeCompare(`${b.tgl}${b.jam}`));
  if (!rows.length) return pesan('Tidak ada data untuk diunduh.');
  if (!confirm('Berkas berisi nama pasien. Unduh?')) return;
  const dari = $('#pDari').value, sampai = $('#pSampai').value, vx = SUMBER === 'vaksin';
  const rentang = dari && dari === sampai ? tglIndo(dari) : (dari || sampai) ? `${dari ? tglIndo(dari) : '…'} s.d. ${sampai ? tglIndo(sampai) : '…'}` : 'Semua periode';
  const nama = (vx ? 'Data_Vaksin_' : 'Pendaftaran_') + (dari || 'awal') + (sampai && sampai !== dari ? '_sd_' + sampai : '');
  const hariIni = tglIndo(new Date().toLocaleDateString('sv'));
  const judul = vx ? 'Data Pendaftaran Vaksin Internasional' : 'Data Pendaftaran — ' + rentang;
  const simpan = blob => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama + '.' + tipe; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  const jam = r => r.jam || (vx ? '' : r.sesi || '—');

  if (tipe === 'xlsx') {
    const kolom = vx
      ? [['No', 6, 'num'], ['Tanggal', 13], ['Jam', 8], ['Nama', 28], ['Nomor', 16], ['Paket', 30], ['Vaksin 1', 16], ['Batch 1', 14], ['Vaksin 2', 16], ['Batch 2', 14], ['Vaksin 3', 16], ['Batch 3', 14]]
      : [['No', 6, 'num'], ['Tanggal', 13], ['Jam', 8], ['Nama Pasien', 28], ['No RM', 16], ['Sasa/Lama', 11], ['Jenis Pasien', 20], ['Nama Dokter', 28], ['Status', 14]];
    return simpan(Xlsx.build([{ name: vx ? 'Data Vaksin' : 'Pendaftaran',
      title: vx ? `${judul} — ${rentang}` : judul,
      subtitle: vx ? `${rows.length} pasien · diunduh ${hariIni}` : `${INST.nama || ''} · diunduh ${hariIni} · ${rows.length} data`,
      cols: kolom.map(k => ({ h: k[0], w: k[1], type: k[2] })),
      rows: rows.map((r, i) => vx
        ? [i + 1, fmtTgl(r.tgl), r.jam || '', r.nama, r.rm, r.jenis || '', r.v1 || '', r.b1 || '', r.v2 || '', r.b2 || '', r.v3 || '', r.b3 || '']
        : [i + 1, r.tgl, r.jam || '', r.nama, r.rm || '', r.sasa, r.jenis, r.dokter, r.status]) }]));
  }
  const doc = new Pdf.Doc({ orientation: 'l', margin: 34 });
  const dokter = document.querySelector('[data-f=dokter]').value;
  doc.kop(INST.nama || '', (INST.alamat || '') + (INST.telp ? ' · ' + INST.telp : ''), judul,
    vx ? `${rentang} · ${rows.length} pasien` : (dokter ? `Dokter: ${dokter} · ` : '') + rows.length + ' data');
  doc.footer = `${INST.nama || ''} · dicetak ${hariIni} oleh Kepala Poli`;
  if (vx) {
    doc.table([{ h: 'No', w: 1 }, { h: 'Tanggal', w: 2 }, { h: 'Jam', w: 1.2 }, { h: 'Nama', w: 4 }, { h: 'Paket', w: 4 }, { h: 'Vaksin (batch)', w: 5 }],
      rows.map((r, i) => [i + 1, fmtTgl(r.tgl), r.jam || '', r.nama, r.jenis || '',
        [[r.v1, r.b1], [r.v2, r.b2], [r.v3, r.b3]].filter(x => x[0]).map(x => x[0] + (x[1] ? ` (${x[1]})` : ' (batch kosong)')).join(', ')]), { size: 8 });
  } else {
    doc.kpis([{ l: 'Total', v: rows.length }, { l: 'Pasien baru (Sasa)', v: rows.filter(r => r.sasa === 'Sasa').length },
      { l: 'Pasien lama', v: rows.filter(r => r.sasa !== 'Sasa').length }, { l: 'Dibatalkan', v: rows.filter(r => r.status === 'Batal').length }]);
    doc.table([{ h: 'No', w: .5 }, { h: 'Tanggal', w: 1.2 }, { h: 'Jam', w: .7 }, { h: 'Nama Pasien', w: 2.3 }, { h: 'No RM', w: 1.3 }, { h: 'Sasa/Lama', w: .9 }, { h: 'Jenis Pasien', w: 1.4 }, { h: 'Dokter', w: 2.2 }, { h: 'Status', w: 1.1 }],
      rows.map((r, i) => [i + 1, tglIndo(r.tgl, true), jam(r), r.nama, r.rm || '-', r.sasa, r.jenis, r.dokter, r.status]), { size: 8 });
  }
  simpan(doc.blob());
}
