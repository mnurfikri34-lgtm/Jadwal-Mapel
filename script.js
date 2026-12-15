// URUTAN 24 KOLOM KELAS PERSIS SEPERTI DI SHEET "lamp 1"
const URUTAN_KELAS_LAMP1 = [
    "X TEI 1", "X TEI 2", "X TEI 3", "X DKV", "X KI", "X TKJ 1", "X TKJ 2", "X TKJ 3",
    "XI TEI 1", "XI TEI 2", "XI TEI 3", "XI DKV", "XI KI", "XI TKJ 1", "XI TKJ 2", "XI TKJ 3",
    "XII TEI 1", "XII TEI 2", "XII TEI 3", "XII DKV", "XII KI", "XII TKJ 1", "XII TKJ 2", "XII TKJ 3"
];

// URUTAN KOLOM TAMPILAN DI SHEET "JADWAL SEMESTER GANJIL 26/27"
const URUTAN_KELAS_JADWAL = [
    "X TKJ 1", "X TKJ 2", "X TKJ 3", "X TEI 1", "X TEI 2", "X TEI 3", "X DKV", "X KI",
    "XI TKJ 1", "XI TKJ 2", "XI TKJ 3", "XI TEI 1", "XI TEI 2", "XI TEI 3", "XI DKV", "XI KI",
    "XII TKJ 1", "XII TKJ 2", "XII TKJ 3", "XII TEI 1", "XII TEI 2", "XII TEI 3", "XII DKV", "XII KI"
];

const STRUKTUR_WAKTU = [
    { hari: "SENIN", jamList: ["07.15 - 07.55", "07.55 - 08.35", "08.35 - 09.15", "09.35 - 10.15", "10.15 - 10.55", "10.55 - 11.35", "12.15 - 12.55", "12.55 - 13.35", "13.35 - 14.15", "14.15 - 14.55"] },
    { hari: "SELASA", jamList: ["07.15 - 07.55", "07.55 - 08.35", "08.35 - 09.15", "09.35 - 10.15", "10.15 - 10.55", "10.55 - 11.35", "12.15 - 12.55", "12.55 - 13.35", "13.35 - 14.15", "14.15 - 14.55"] },
    { hari: "RABU", jamList: ["07.15 - 07.55", "07.55 - 08.35", "08.35 - 09.15", "09.35 - 10.15", "10.15 - 10.55", "10.55 - 11.35", "12.15 - 12.55", "12.55 - 13.35", "13.35 - 14.15", "14.15 - 14.55"] },
    { hari: "KAMIS", jamList: ["07.15 - 07.55", "07.55 - 08.35", "08.35 - 09.15", "09.35 - 10.15", "10.15 - 10.55", "10.55 - 11.35", "12.15 - 12.55", "12.55 - 13.35", "13.35 - 14.15", "14.15 - 14.55"] },
    { hari: "JUMAT", jamList: ["07.15 - 07.55", "07.55 - 08.35", "08.35 - 09.15", "09.35 - 10.15", "10.15 - 10.55", "10.55 - 11.35"] }
];

let dataBebanMengajar = [];
let jadwalMatriks = {};
let selTerpilih = null; // Menyimpan { hari, jamIdx, kelas } saat mode SWAP

// ==========================================
// 1. PARSER CSV STANDAR
// ==========================================
function parseCSVText(text) {
    const rows = [];
    let currentRow = [], currentCell = '', inQuotes = false;
    for (let i = 0; i < text.length; i++) {
        const char = text[i], nextChar = text[i + 1];
        if (char === '"') {
            if (inQuotes && nextChar === '"') { currentCell += '"'; i++; }
            else inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            currentRow.push(currentCell.trim()); currentCell = '';
        } else if ((char === '\n' || (char === '\r' && nextChar === '\n')) && !inQuotes) {
            if (char === '\r') i++;
            currentRow.push(currentCell.trim()); rows.push(currentRow);
            currentRow = []; currentCell = '';
        } else {
            currentCell += char;
        }
    }
    if (currentCell !== '' || currentRow.length > 0) {
        currentRow.push(currentCell.trim()); rows.push(currentRow);
    }
    return rows;
}

// ==========================================
// 2. OPSI A: BACA FILE CSV LAMP 1
// ==========================================
function prosesUploadCSV() {
    const fileInput = document.getElementById('csv-file');
    if (!fileInput.files || fileInput.files.length === 0) {
        tampilStatus('status-import', "Pilih file .csv dari sheet lamp 1 terlebih dahulu!", false);
        return;
    }
    const reader = new FileReader();
    reader.onload = function(e) {
        const semuaBaris = parseCSVText(e.target.result);
        ekstrakDataDariBaris(semuaBaris);
    };
    reader.readAsText(fileInput.files[0]);
}

function ekstrakDataDariBaris(semuaBaris) {
    dataBebanMengajar = [];
    let currentNama = "", currentKode = "";

    semuaBaris.forEach(cols => {
        if (cols.length < 10) return;
        const col0 = (cols[0] || "").trim();
        const col1 = (cols[1] || "").replace(/\s+/g, ' ').trim();
        const col2 = (cols[2] || "").trim();
        const col3 = (cols[3] || "").replace(/\s+/g, ' ').trim();

        const upperCol1 = col1.toUpperCase();
        if (col0.toUpperCase() === "NO" || upperCol1.includes("NAMA GURU") || upperCol1.startsWith("NIP") || upperCol1.includes("JUMLAH") || upperCol1.includes("TOTAL") || upperCol1.includes("KEPALA SMK")) {
            return;
        }

        if (col1 !== "" && col2 !== "") {
            currentNama = col1.split(/NIP/i)[0].trim();
            currentKode = col2.toUpperCase();
        }

        const mapel = col3;
        if (!currentKode || !mapel) return;

        for (let i = 0; i < URUTAN_KELAS_LAMP1.length; i++) {
            const jp = parseInt((cols[i + 4] || "").trim());
            if (!isNaN(jp) && jp > 0) {
                dataBebanMengajar.push({
                    kode: currentKode, nama: currentNama, mapel: mapel,
                    kelas: URUTAN_KELAS_LAMP1[i], jp: jp
                });
            }
        }
    });

    if (dataBebanMengajar.length === 0) {
        tampilStatus('status-import', "Tidak ditemukan data JP di file CSV ini.", false);
        return;
    }

    tampilStatus('status-import', `Berhasil membaca ${dataBebanMengajar.length} penugasan kelas dari lamp 1!`, true);
    renderRingkasan();
}

// ==========================================
// 3. OPSI B: MUAT JADWAL YANG SUDAH ADA (.CSV)
// ==========================================
function prosesUploadJadwalLama() {
    const fileInput = document.getElementById('csv-jadwal-lama');
    if (!fileInput.files || fileInput.files.length === 0) {
        tampilStatus('status-jadwal-lama', "Pilih file CSV jadwal yang sudah ada terlebih dahulu!", false);
        return;
    }
    const reader = new FileReader();
    reader.onload = function(e) {
        const barisList = parseCSVText(e.target.result);
        jadwalMatriks = buatMatriksKosong();
        let jumlahTerisi = 0;
        let daftarKodeUnik = new Set();

        barisList.forEach(cols => {
            if (cols.length < 5) return;
            const hari = (cols[0] || "").toUpperCase().trim();
            const jamKe = parseInt((cols[1] || "").trim());

            if (!jadwalMatriks[hari] || isNaN(jamKe)) return;
            const jIdx = jamKe - 1;
            if (!jadwalMatriks[hari][jIdx]) return;

            // Kolom index 3 s.d. 26 adalah 24 kelas sesuai URUTAN_KELAS_JADWAL
            for (let k = 0; k < URUTAN_KELAS_JADWAL.length; k++) {
                const kls = URUTAN_KELAS_JADWAL[k];
                const isiSel = (cols[k + 3] || "").trim().toUpperCase();

                if (isiSel === "UPACARA") {
                    jadwalMatriks[hari][jIdx][kls] = { kode: "UPACARA", nama: "Upacara Bendera", mapel: "UPACARA", locked: true };
                } else if (isiSel !== "" && isiSel !== "-") {
                    jadwalMatriks[hari][jIdx][kls] = {
                        kode: isiSel,
                        nama: `Guru (${isiSel})`,
                        mapel: "Mapel Terjadwal",
                        locked: false
                    };
                    daftarKodeUnik.add(isiSel);
                    jumlahTerisi++;
                } else {
                    jadwalMatriks[hari][jIdx][kls] = null;
                }
            }
        });

        if (jumlahTerisi === 0) {
            tampilStatus('status-jadwal-lama', "Format CSV jadwal tidak dikenali. Pastikan kolom A=HARI, B=JAM KE, C=WAKTU, D..AA=24 Kelas.", false);
            return;
        }

        // Bangun ulang dataBebanMengajar dari jadwal yang dimuat agar bisa di-re-generate jika perlu
        hitungUlangBebanDariMatriks();
        renderRingkasan();
        isiDropdownGuru();
        renderTabelMaster();
        document.getElementById('panel-hasil').style.display = 'block';

        const hasilAudit = auditTabrakanSeluruhJadwal();
        tampilStatus('status-jadwal-lama', `Jadwal lama berhasil dimuat (${jumlahTerisi} slot aktif).`, true);
        updateInfoAudit(hasilAudit);
    };
    reader.readAsText(fileInput.files[0]);
}

function hitungUlangBebanDariMatriks() {
    const rekap = {};
    STRUKTUR_WAKTU.forEach(hObj => {
        hObj.jamList.forEach((_, jIdx) => {
            URUTAN_KELAS_JADWAL.forEach(kls => {
                const slot = jadwalMatriks[hObj.hari][jIdx][kls];
                if (slot && slot.kode !== "UPACARA") {
                    const key = `${slot.kode}|${kls}|${slot.mapel}`;
                    if (!rekap[key]) {
                        rekap[key] = { kode: slot.kode, nama: slot.nama, mapel: slot.mapel, kelas: kls, jp: 0 };
                    }
                    rekap[key].jp++;
                }
            });
        });
    });
    dataBebanMengajar = Object.values(rekap);
}

// ==========================================
// 4. ALGORITMA GENERATOR (MENDUKUNG PARTIAL RE-GENERATE)
// ==========================================
function pecahJadiBlok(jp) {
    if (jp <= 3) return [jp];
    if (jp === 4) return [2, 2];
    if (jp === 5) return [3, 2];
    if (jp === 6) return [2, 2, 2];
    let blok = [], sisa = jp;
    while (sisa > 0) {
        if (sisa >= 2) { blok.push(2); sisa -= 2; }
        else { blok.push(1); sisa -= 1; }
    }
    return blok;
}

function generateJadwalSMK(pertahankanLocked) {
    if (dataBebanMengajar.length === 0) {
        alert("Belum ada data beban mengajar!");
        return;
    }

    // Jika mode pertahankanLocked = true, hitung dulu beban yang SUDAH terkunci agar tidak dobel
    let matriksDasar = buatMatriksKosong();
    let bebanTerkunci = {}; // key: "KODE|KELAS" -> jumlah JP terkunci

    if (pertahankanLocked && Object.keys(jadwalMatriks).length > 0) {
        STRUKTUR_WAKTU.forEach(hObj => {
            hObj.jamList.forEach((_, jIdx) => {
                URUTAN_KELAS_JADWAL.forEach(kls => {
                    const slot = jadwalMatriks[hObj.hari][jIdx][kls];
                    if (slot && slot.locked && slot.kode !== "UPACARA") {
                        matriksDasar[hObj.hari][jIdx][kls] = { ...slot };
                        const k = `${slot.kode}|${kls}`;
                        bebanTerkunci[k] = (bebanTerkunci[k] || 0) + 1;
                    }
                });
            });
        });
    }

    // Kurangi beban yang akan di-generate dengan slot yang sudah dikunci
    let bebanSisa = [];
    dataBebanMengajar.forEach(d => {
        const k = `${d.kode}|${d.kelas}`;
        const sudahAda = bebanTerkunci[k] || 0;
        const sisaJp = d.jp - sudahAda;
        if (sisaJp > 0) {
            bebanSisa.push({ ...d, jp: sisaJp });
        }
        // Kurangi counter agar tidak double-count jika mapel sama
        if (sudahAda > 0) bebanTerkunci[k] = Math.max(0, sudahAda - d.jp);
    });

    let bestMatriks = null, minSisaJP = Infinity, bestGagalList = [];
    const totalJpGuru = {}, totalJpKelas = {};
    bebanSisa.forEach(d => {
        totalJpGuru[d.kode] = (totalJpGuru[d.kode] || 0) + d.jp;
        totalJpKelas[d.kelas] = (totalJpKelas[d.kelas] || 0) + d.jp;
    });

    for (let attempt = 0; attempt < 60; attempt++) {
        // Kloning matriksDasar
        let matriks = JSON.parse(JSON.stringify(matriksDasar));
        let daftarBlok = [];

        bebanSisa.forEach(tugas => {
            pecahJadiBlok(tugas.jp).forEach(durasi => {
                daftarBlok.push({
                    kode: tugas.kode, nama: tugas.nama, mapel: tugas.mapel,
                    kelas: tugas.kelas, durasi: durasi,
                    skor: (durasi * 100) + (totalJpGuru[tugas.kode] * 2) + totalJpKelas[tugas.kelas]
                });
            });
        });

        daftarBlok.sort((a, b) => (b.skor - a.skor) + (Math.random() * 25 - 12.5));
        let antreanGagal = [];

        daftarBlok.forEach(blok => {
            if (!cobaTempatkanBlok(matriks, blok, true) && !cobaTempatkanBlok(matriks, blok, false)) {
                antreanGagal.push(blok);
            }
        });

        if (antreanGagal.length > 0) {
            let masihGagal = [];
            antreanGagal.forEach(blokMacet => {
                if (!cobaTukarPosisi(matriks, blokMacet)) {
                    for (let s = 0; s < blokMacet.durasi; s++) {
                        const blok1 = { ...blokMacet, durasi: 1 };
                        if (!cobaTempatkanBlok(matriks, blok1, false) && !cobaTukarPosisi(matriks, blok1)) {
                            masihGagal.push(blok1);
                        }
                    }
                }
            });
            antreanGagal = masihGagal;
        }

        const sisaJP = antreanGagal.reduce((acc, b) => acc + b.durasi, 0);
        if (sisaJP < minSisaJP) {
            minSisaJP = sisaJP;
            bestMatriks = matriks;
            bestGagalList = antreanGagal;
        }
        if (minSisaJP === 0) break;
    }

    jadwalMatriks = bestMatriks;
    selTerpilih = null;
    isiDropdownGuru();
    renderTabelMaster();
    document.getElementById('panel-hasil').style.display = 'block';

    const infoEl = document.getElementById('info-bentrok');
    if (minSisaJP === 0) {
        infoEl.style.color = "#166534";
        infoEl.innerText = pertahankanLocked
            ? "✅ SUKSES! Sel yang terkunci tetap aman dan seluruh sisa jam tersusun tanpa bentrok."
            : "✅ SUKSES 100%! Semua jam di 24 kelas tersusun tanpa tabrakan.";
    } else {
        infoEl.style.color = "#b91c1c";
        infoEl.innerText = `⚠️ Tersisa ${minSisaJP} JP belum terpasang karena slot penuh.`;
    }
}

function buatMatriksKosong() {
    let m = {};
    STRUKTUR_WAKTU.forEach(hObj => {
        m[hObj.hari] = {};
        hObj.jamList.forEach((_, jIdx) => {
            m[hObj.hari][jIdx] = {};
            URUTAN_KELAS_JADWAL.forEach(kls => {
                if (hObj.hari === "SENIN" && jIdx === 0) {
                    m[hObj.hari][jIdx][kls] = { kode: "UPACARA", nama: "Upacara Bendera", mapel: "UPACARA", locked: true };
                } else {
                    m[hObj.hari][jIdx][kls] = null;
                }
            });
        });
    });
    return m;
}

function cobaTempatkanBlok(matriks, blok, wajibBedaHari) {
    let kandidat = [];
    STRUKTUR_WAKTU.forEach(hObj => {
        for (let j = 0; j <= hObj.jamList.length - blok.durasi; j++) {
            kandidat.push({ hari: hObj.hari, jamMulai: j });
        }
    });
    kandidat.sort(() => Math.random() - 0.5);

    if (wajibBedaHari) {
        kandidat.sort((a, b) => {
            const adaA = cekMapelDiHari(matriks, a.hari, blok.kelas, blok.mapel) ? 1 : 0;
            const adaB = cekMapelDiHari(matriks, b.hari, blok.kelas, blok.mapel) ? 1 : 0;
            return adaA - adaB;
        });
    }

    for (let slot of kandidat) {
        if (isSlotAman(matriks, slot.hari, slot.jamMulai, blok.durasi, blok.kelas, blok.kode)) {
            for (let offset = 0; offset < blok.durasi; offset++) {
                matriks[slot.hari][slot.jamMulai + offset][blok.kelas] = {
                    kode: blok.kode, nama: blok.nama, mapel: blok.mapel, locked: false
                };
            }
            return true;
        }
    }
    return false;
}

function cobaTukarPosisi(matriks, blokMacet) {
    if (blokMacet.durasi > 1) return false;
    for (let hObj of STRUKTUR_WAKTU) {
        for (let j = 0; j < hObj.jamList.length; j++) {
            if (matriks[hObj.hari][j][blokMacet.kelas] === null) {
                for (let hObj2 of STRUKTUR_WAKTU) {
                    for (let j2 = 0; j2 < hObj2.jamList.length; j2++) {
                        const penghuni = matriks[hObj2.hari][j2][blokMacet.kelas];
                        if (penghuni && penghuni.kode !== "UPACARA" && !penghuni.locked) {
                            if (isGuruBebas(matriks, hObj2.hari, j2, blokMacet.kode) && isGuruBebas(matriks, hObj.hari, j, penghuni.kode)) {
                                matriks[hObj.hari][j][blokMacet.kelas] = penghuni;
                                matriks[hObj2.hari][j2][blokMacet.kelas] = {
                                    kode: blokMacet.kode, nama: blokMacet.nama, mapel: blokMacet.mapel, locked: false
                                };
                                return true;
                            }
                        }
                    }
                }
            }
        }
    }
    return false;
}

function cekMapelDiHari(matriks, hari, kelas, mapel) {
    for (let j in matriks[hari]) {
        if (matriks[hari][j][kelas] && matriks[hari][j][kelas].mapel === mapel) return true;
    }
    return false;
}

function isGuruBebas(matriks, hari, jamCek, kodeGuru) {
    for (let kls of URUTAN_KELAS_JADWAL) {
        const isi = matriks[hari][jamCek][kls];
        if (isi && isi.kode === kodeGuru) return false;
    }
    return true;
}

function isSlotAman(matriks, hari, jamMulai, durasi, kelasTarget, kodeGuru) {
    for (let offset = 0; offset < durasi; offset++) {
        const jamCek = jamMulai + offset;
        if (matriks[hari][jamCek][kelasTarget] !== null) return false;
        if (!isGuruBebas(matriks, hari, jamCek, kodeGuru)) return false;
    }
    return true;
}

// ==========================================
// 5. ALGORITMA MODIFIKASI MANUAL (SWAP, LOCK, AUDIT BENTROK)
// ==========================================
function klikSelJadwal(hari, jamIdx, kelas) {
    const slot = jadwalMatriks[hari][jamIdx][kelas];
    if (slot && slot.kode === "UPACARA") return; // Upacara tidak bisa diubah

    const mode = document.getElementById('mode-klik').value;

    // MODE 1: LOCK / UNLOCK SEL
    if (mode === "LOCK") {
        if (!slot) {
            setBanner("Tidak bisa mengunci sel yang kosong.", true);
            return;
        }
        slot.locked = !slot.locked;
        setBanner(slot.locked ? `🔒 Sel ${kelas} (${hari} Jam ${jamIdx + 1} - ${slot.kode}) dikunci.` : `🔓 Kunci sel ${kelas} (${hari} Jam ${jamIdx + 1}) dibuka.`, false);
        renderTabelMaster();
        return;
    }

    // MODE 2: KOSONGKAN SEL
    if (mode === "CLEAR") {
        if (!slot) return;
        if (slot.locked) {
            setBanner("Sel ini terkunci 🔒! Buka kuncinya dulu jika ingin menghapus.", true);
            return;
        }
        jadwalMatriks[hari][jamIdx][kelas] = null;
        setBanner(`🧹 Sel ${kelas} (${hari} Jam ${jamIdx + 1}) dikosongkan.`, false);
        updateInfoAudit(auditTabrakanSeluruhJadwal());
        renderTabelMaster();
        return;
    }

    // MODE 3: TUKAR POSISI (SWAP ANTI-TABRAKAN)
    if (!selTerpilih) {
        if (slot && slot.locked) {
            setBanner("Sel ini terkunci 🔒! Buka kuncinya dulu sebelum ditukar.", true);
            return;
        }
        selTerpilih = { hari, jamIdx, kelas };
        const labelIsi = slot ? `${slot.kode}` : "KOSONG";
        setBanner(`🟡 Sel dipilih: <b>${kelas} — ${hari} Jam ke-${jamIdx + 1} (${labelIsi})</b>. Sekarang klik sel tujuan di kelas <b>${kelas}</b> untuk menukar posisi!`, false);
        renderTabelMaster();
    } else {
        // Jika klik sel yang sama, batalkan pilihan
        if (selTerpilih.hari === hari && selTerpilih.jamIdx === jamIdx && selTerpilih.kelas === kelas) {
            selTerpilih = null;
            setBanner("Pilihan dibatalkan.", false);
            renderTabelMaster();
            return;
        }

        // Validasi: Pertukaran hanya boleh di kelas yang sama agar jumlah JP kelas tidak kacau
        if (selTerpilih.kelas !== kelas) {
            setBanner(`❌ Pertukaran ditolak! Kamu memilih sel di <b>${selTerpilih.kelas}</b>, tapi tujuanmu di <b>${kelas}</b>. Tukar hanya bisa dilakukan di dalam kelas yang sama.`, true);
            selTerpilih = null;
            renderTabelMaster();
            return;
        }

        if (slot && slot.locked) {
            setBanner("❌ Sel tujuan sedang dikunci 🔒! Tidak bisa ditukar.", true);
            selTerpilih = null;
            renderTabelMaster();
            return;
        }

        // Eksekusi validasi anti-tabrakan dua arah!
        const item1 = jadwalMatriks[selTerpilih.hari][selTerpilih.jamIdx][kelas];
        const item2 = jadwalMatriks[hari][jamIdx][kelas];

        // Cek apakah guru item1 bentrok di waktu tujuan (hari, jamIdx) pada kelas LAIN
        if (item1) {
            const bentrok1 = cariBentrokGuru(item1.kode, hari, jamIdx, kelas);
            if (bentrok1) {
                setBanner(`❌ TABRAKAN! Guru <b>${item1.kode}</b> sudah mengajar di kelas <b>${bentrok1}</b> pada hari ${hari} Jam ke-${jamIdx + 1}.`, true);
                selTerpilih = null;
                renderTabelMaster();
                return;
            }
        }

        // Cek apakah guru item2 bentrok di waktu asal (selTerpilih.hari, selTerpilih.jamIdx) pada kelas LAIN
        if (item2) {
            const bentrok2 = cariBentrokGuru(item2.kode, selTerpilih.hari, selTerpilih.jamIdx, kelas);
            if (bentrok2) {
                setBanner(`❌ TABRAKAN! Guru <b>${item2.kode}</b> sudah mengajar di kelas <b>${bentrok2}</b> pada hari ${selTerpilih.hari} Jam ke-${selTerpilih.jamIdx + 1}.`, true);
                selTerpilih = null;
                renderTabelMaster();
                return;
            }
        }

        // AMAN! Lakukan pertukaran
        jadwalMatriks[selTerpilih.hari][selTerpilih.jamIdx][kelas] = item2;
        jadwalMatriks[hari][jamIdx][kelas] = item1;

        setBanner(`✅ Berhasil menukar jadwal kelas <b>${kelas}</b> antara ${selTerpilih.hari} Jam ${selTerpilih.jamIdx + 1} ↔ ${hari} Jam ${jamIdx + 1} tanpa tabrakan!`, false, true);
        selTerpilih = null;
        updateInfoAudit(auditTabrakanSeluruhJadwal());
        renderTabelMaster();
    }
}

function cariBentrokGuru(kodeGuru, hari, jamIdx, kecualiKelas) {
    for (let kls of URUTAN_KELAS_JADWAL) {
        if (kls === kecualiKelas) continue;
        const isi = jadwalMatriks[hari][jamIdx][kls];
        if (isi && isi.kode === kodeGuru) {
            return kls; // Mengembalikan nama kelas tempat guru tersebut bentrok
        }
    }
    return null;
}

// Audit seluruh tabel (berguna saat import jadwal lama dari CSV)
function auditTabrakanSeluruhJadwal() {
    let daftarBentrok = [];
    STRUKTUR_WAKTU.forEach(hObj => {
        hObj.jamList.forEach((_, jIdx) => {
            const terpakai = {};
            URUTAN_KELAS_JADWAL.forEach(kls => {
                const slot = jadwalMatriks[hObj.hari][jIdx][kls];
                if (slot && slot.kode !== "UPACARA") {
                    if (terpakai[slot.kode]) {
                        daftarBentrok.push(`${slot.kode} (${hObj.hari} Jam ${jIdx + 1}: ${terpakai[slot.kode]} & ${kls})`);
                    } else {
                        terpakai[slot.kode] = kls;
                    }
                }
            });
        });
    });
    return daftarBentrok;
}

function updateInfoAudit(daftarBentrok) {
    const infoEl = document.getElementById('info-bentrok');
    if (daftarBentrok.length === 0) {
        infoEl.style.color = "#166534";
        infoEl.innerText = "✅ Status Jadwal: 0 Tabrakan Guru (Aman).";
    } else {
        infoEl.style.color = "#b91c1c";
        infoEl.innerText = `⚠️ Ditemukan ${daftarBentrok.length} Tabrakan: ${daftarBentrok.slice(0, 3).join("; ")}...`;
    }
}

function setBanner(htmlText, isError = false, isSuccess = false) {
    const b = document.getElementById('editor-banner');
    b.innerHTML = htmlText;
    b.className = "editor-banner" + (isError ? " error-alert" : (isSuccess ? " success-alert" : ""));
}

function ubahModeKlik() {
    selTerpilih = null;
    const mode = document.getElementById('mode-klik').value;
    if (mode === "SWAP") setBanner("🔄 <b>Mode Tukar Posisi:</b> Klik sel pertama, lalu klik sel kedua di kelas yang sama.");
    if (mode === "LOCK") setBanner("🔒 <b>Mode Kunci Sel:</b> Klik sel mana saja untuk mengunci/membuka kuncinya agar tidak tergeser saat acak ulang.");
    if (mode === "CLEAR") setBanner("🧹 <b>Mode Kosongkan Sel:</b> Klik sel yang tidak terkunci untuk mengosongkannya.");
    renderTabelMaster();
}

// ==========================================
// 6. RENDER RINGKASAN, TABEL MASTER, EXPORT & LOGO
// ==========================================
function tampilStatus(idBox, pesan, sukses) {
    const box = document.getElementById(idBox);
    box.innerText = pesan;
    box.className = "status-box " + (sukses ? "status-ok" : "status-err");
    box.style.display = "block";
}

function renderRingkasan() {
    document.getElementById('panel-ringkasan').style.display = 'block';
    const tbody = document.getElementById('tabel-beban');
    tbody.innerHTML = '';
    let totalJP = 0;
    const unikGuru = new Set();

    dataBebanMengajar.forEach(item => {
        totalJP += item.jp;
        unikGuru.add(item.kode);
        tbody.innerHTML += `
            <tr>
                <td><b>${item.kode}</b></td>
                <td style="text-align:left">${item.nama}</td>
                <td style="text-align:left">${item.mapel}</td>
                <td>${item.kelas}</td>
                <td><b>${item.jp}</b></td>
            </tr>
        `;
    });

    document.getElementById('stat-guru').innerText = unikGuru.size;
    document.getElementById('stat-tugas').innerText = dataBebanMengajar.length;
    document.getElementById('stat-jp').innerText = totalJP;
}

function isiDropdownGuru() {
    const select = document.getElementById('filter-guru');
    const mapGuru = new Map();
    dataBebanMengajar.forEach(d => mapGuru.set(d.kode, d.nama));

    select.innerHTML = '<option value="ALL">-- Sorot Semua Kode Guru --</option>';
    [...mapGuru.entries()].sort().forEach(([kode, nama]) => {
        select.innerHTML += `<option value="${kode}">${kode} - ${nama}</option>`;
    });
}

function renderTabelMaster() {
    const tabel = document.getElementById('tabel-master');
    const filterKode = document.getElementById('filter-guru').value;

    let html = `
        <thead>
            <tr>
                <th rowspan="2">HARI</th>
                <th rowspan="2">JAM KE</th>
                <th rowspan="2">WAKTU</th>
                <th colspan="8">KELAS X</th>
                <th colspan="8">KELAS XI</th>
                <th colspan="8">KELAS XII</th>
            </tr>
            <tr class="sub-header">
                ${URUTAN_KELAS_JADWAL.map(k => `<th>${k.replace(/^(X|XI|XII)\s/, '')}</th>`).join('')}
            </tr>
        </thead>
        <tbody>
    `;

    STRUKTUR_WAKTU.forEach(hObj => {
        hObj.jamList.forEach((waktu, jIdx) => {
            html += `<tr>`;
            if (jIdx === 0) html += `<td class="col-hari" rowspan="${hObj.jamList.length}">${hObj.hari}</td>`;
            html += `<td>${jIdx + 1}</td><td class="col-jam">${waktu}</td>`;

            URUTAN_KELAS_JADWAL.forEach(kls => {
                const slot = jadwalMatriks[hObj.hari][jIdx][kls];
                if (slot && slot.kode === "UPACARA") {
                    html += `<td class="slot-upacara">UPACARA</td>`;
                } else {
                    let classes = ["cell-editable"];
                    if (slot) {
                        classes.push("slot-kode");
                        if (slot.locked) classes.push("slot-locked");
                        if (filterKode !== "ALL") {
                            classes.push(slot.kode === filterKode ? "slot-highlight" : "slot-dim");
                        }
                    }
                    if (selTerpilih && selTerpilih.hari === hObj.hari && selTerpilih.jamIdx === jIdx && selTerpilih.kelas === kls) {
                        classes.push("slot-selected");
                    }
                    const teks = slot ? slot.kode : "-";
                    const tooltip = slot ? `${slot.nama} - ${slot.mapel} (Klik untuk edit)` : "Slot Kosong (Klik untuk tukar ke sini)";
                    html += `<td class="${classes.join(' ')}" title="${tooltip}" onclick="klikSelJadwal('${hObj.hari}', ${jIdx}, '${kls}')">${teks}</td>`;
                }
            });
            html += `</tr>`;
        });
    });

    html += `</tbody>`;
    tabel.innerHTML = html;
}

function exportKeCSV() {
    let csv = [["HARI", "JAM KE", "WAKTU", ...URUTAN_KELAS_JADWAL].join(",")];
    STRUKTUR_WAKTU.forEach(hObj => {
        hObj.jamList.forEach((waktu, jIdx) => {
            let row = [hObj.hari, jIdx + 1, `"${waktu}"`];
            URUTAN_KELAS_JADWAL.forEach(kls => {
                const slot = jadwalMatriks[hObj.hari][jIdx][kls];
                row.push(slot ? `"${slot.kode}"` : "");
            });
            csv.push(row.join(","));
        });
    });
    const blob = new Blob([csv.join("\n")], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Jadwal_SMKN1_Muntok_Revisi.csv";
    link.click();
}

function resetSemua() {
    if (!confirm("Yakin ingin mereset semua data dan tampilan jadwal?")) return;
    document.getElementById('csv-file').value = '';
    document.getElementById('csv-jadwal-lama').value = '';
    document.getElementById('status-import').style.display = 'none';
    document.getElementById('status-jadwal-lama').style.display = 'none';
    document.getElementById('panel-ringkasan').style.display = 'none';
    document.getElementById('panel-hasil').style.display = 'none';
    dataBebanMengajar = [];
    jadwalMatriks = {};
    selTerpilih = null;
}

window.addEventListener('DOMContentLoaded', () => {
    const savedLogo = localStorage.getItem('logoSekolahCustom');
    if (savedLogo) document.getElementById('logo-sekolah').src = savedLogo;
});

function gantiLogo(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        document.getElementById('logo-sekolah').src = e.target.result;
        localStorage.setItem('logoSekolahCustom', e.target.result);
    };
    reader.readAsDataURL(file);
}