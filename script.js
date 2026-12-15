// VARIABEL DINAMIS UNTUK DAFTAR KELAS (OTOMATIS TERISI DARI CSV)
let daftarKelasCSV = [];       // Urutan kelas sesuai kolom di file lamp 1
let urutanKelasTampil = [];    // Urutan kolom kelas yang ditampilkan di tabel jadwal (bisa diatur user)

const STRUKTUR_WAKTU = [
    { hari: "SENIN", jamList: ["07.15 - 07.55", "07.55 - 08.35", "08.35 - 09.15", "09.35 - 10.15", "10.15 - 10.55", "10.55 - 11.35", "12.15 - 12.55", "12.55 - 13.35", "13.35 - 14.15", "14.15 - 14.55"] },
    { hari: "SELASA", jamList: ["07.15 - 07.55", "07.55 - 08.35", "08.35 - 09.15", "09.35 - 10.15", "10.15 - 10.55", "10.55 - 11.35", "12.15 - 12.55", "12.55 - 13.35", "13.35 - 14.15", "14.15 - 14.55"] },
    { hari: "RABU", jamList: ["07.15 - 07.55", "07.55 - 08.35", "08.35 - 09.15", "09.35 - 10.15", "10.15 - 10.55", "10.55 - 11.35", "12.15 - 12.55", "12.55 - 13.35", "13.35 - 14.15", "14.15 - 14.55"] },
    { hari: "KAMIS", jamList: ["07.15 - 07.55", "07.55 - 08.35", "08.35 - 09.15", "09.35 - 10.15", "10.15 - 10.55", "10.55 - 11.35", "12.15 - 12.55", "12.55 - 13.35", "13.35 - 14.15", "14.15 - 14.55"] },
    { hari: "JUMAT", jamList: ["07.15 - 07.55", "07.55 - 08.35", "08.35 - 09.15", "09.35 - 10.15", "10.15 - 10.55", "10.55 - 11.35"] }
];

let dataBebanMengajar = [];
let jadwalMatriks = {};
let selTerpilih = null;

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
// 2. AUTO-DETECT HEADER KELAS & BACA CSV LAMP 1
// ==========================================
function prosesUploadCSV() {
    const fileInput = document.getElementById('csv-file');
    if (!fileInput.files || fileInput.files.length === 0) {
        tampilStatus('status-import', "Pilih file .csv pembagian jam terlebih dahulu!", false);
        return;
    }
    const reader = new FileReader();
    reader.onload = function(e) {
        const semuaBaris = parseCSVText(e.target.result);
        ekstrakDataUniversal(semuaBaris);
    };
    reader.readAsText(fileInput.files[0]);
}

function ekstrakDataUniversal(semuaBaris) {
    // Cari baris header utama yang memuat "NAMA GURU" dan "MATA PELAJARAN"
    let headerRowIdx = -1;
    for (let r = 0; r < semuaBaris.length; r++) {
        const rowStr = semuaBaris[r].join("|").toUpperCase();
        if (rowStr.includes("NAMA GURU") && (rowStr.includes("MATA PELAJARAN") || rowStr.includes("MAPEL"))) {
            headerRowIdx = r;
            break;
        }
    }

    if (headerRowIdx === -1) {
        tampilStatus('status-import', "Header tabel (kolom NAMA GURU & MATA PELAJARAN) tidak ditemukan dalam file CSV.", false);
        return;
    }

    const headerRow1 = semuaBaris[headerRowIdx];
    const headerRow2 = semuaBaris[headerRowIdx + 1] || [];

    // Deteksi kolom kelas mulai dari index 4 (setelah NO, NAMA, KODE, MAPEL)
    // Berhenti sebelum kolom JAM / JUMLAH / TOTAL / TUGAS TAMBAHAN
    daftarKelasCSV = [];
    let currentTingkat = "";
    let dataStartRow = headerRowIdx + 1;

    // Cek apakah baris di bawah headerRow1 adalah sub-header nama kelas (seperti TEI1, TEI2, atau 7A, 7B)
    const cekSubHeader = (headerRow2[1] || "").trim() === "" && (headerRow2[3] || "").trim() === "";
    if (cekSubHeader) {
        dataStartRow = headerRowIdx + 2;
    }

    for (let c = 4; c < headerRow1.length; c++) {
        const h1 = (headerRow1[c] || "").replace(/\s+/g, ' ').trim();
        const h2 = cekSubHeader ? (headerRow2[c] || "").replace(/\s+/g, ' ').trim() : "";

        const upperH1 = h1.toUpperCase();
        // Berhenti jika sudah menyentuh kolom rekapitulasi di sebelah kanan
        if (upperH1.includes("JAM") || upperH1.includes("JUMLAH") || upperH1.includes("TOTAL") || upperH1.includes("TUGAS") || upperH1.includes("BEBAN")) {
            break;
        }

        if (cekSubHeader) {
            // Format 2 baris header (misal: h1 = "KELAS X", h2 = "TEI1")
            if (h1 !== "") {
                // Bersihkan kata "KELAS " agar lebih ringkas (misal "KELAS X" -> "X")
                currentTingkat = h1.replace(/^KELAS\s+/i, '').trim();
            }
            if (h2 !== "") {
                const namaKelas = currentTingkat ? `${currentTingkat} ${h2}` : h2;
                daftarKelasCSV.push({ colIndex: c, nama: namaKelas });
            }
        } else {
            // Format 1 baris header langsung (misal: h1 = "X IPA 1" atau "7A")
            if (h1 !== "") {
                daftarKelasCSV.push({ colIndex: c, nama: h1 });
            }
        }
    }

    if (daftarKelasCSV.length === 0) {
        tampilStatus('status-import', "Tidak ditemukan kolom kelas di sebelah kanan kolom Mata Pelajaran.", false);
        return;
    }

    // Ekstrak data beban mengajar guru mulai dari baris dataStartRow
    dataBebanMengajar = [];
    let currentNama = "", currentKode = "";

    for (let r = dataStartRow; r < semuaBaris.length; r++) {
        const cols = semuaBaris[r];
        if (cols.length < 5) continue;

        const col0 = (cols[0] || "").trim();
        const col1 = (cols[1] || "").replace(/\s+/g, ' ').trim();
        const col2 = (cols[2] || "").trim();
        const col3 = (cols[3] || "").replace(/\s+/g, ' ').trim();

        const upperCol1 = col1.toUpperCase();
        if (col0.toUpperCase() === "NO" || upperCol1.startsWith("NIP") || upperCol1.includes("JUMLAH") || upperCol1.includes("TOTAL") || upperCol1.includes("KEPALA")) {
            continue;
        }

        if (col1 !== "" && col2 !== "") {
            currentNama = col1.split(/NIP/i)[0].trim();
            currentKode = col2.toUpperCase();
        }

        const mapel = col3;
        if (!currentKode || !mapel) continue;

        daftarKelasCSV.forEach(klsObj => {
            const jp = parseInt((cols[klsObj.colIndex] || "").trim());
            if (!isNaN(jp) && jp > 0) {
                dataBebanMengajar.push({
                    kode: currentKode,
                    nama: currentNama,
                    mapel: mapel,
                    kelas: klsObj.nama,
                    jp: jp
                });
            }
        });
    }

    if (dataBebanMengajar.length === 0) {
        tampilStatus('status-import', "Kolom kelas terdeteksi, tetapi tidak ditemukan angka JP pada baris guru.", false);
        return;
    }

    // Set urutan kelas default sesuai CSV, lalu tampilkan panel pengatur urutan
    urutanKelasTampil = daftarKelasCSV.map(k => k.nama);
    tampilkanPanelUrutanKelas();

    const bebanPerKelas = {};
    dataBebanMengajar.forEach(d => {
        bebanPerKelas[d.kelas] = (bebanPerKelas[d.kelas] || 0) + d.jp;
    });
    const maxBebanKelas = Math.max(...Object.values(bebanPerKelas));
    const totalSlotTersedia = STRUKTUR_WAKTU.reduce((sum, h) => sum + h.jamList.length, 0) - 1;

    tampilStatus(
        'status-import',
        `Berhasil mendeteksi ${urutanKelasTampil.length} kelas & ${dataBebanMengajar.length} penugasan! Maksimal beban kelas: ${maxBebanKelas} JP dari ${totalSlotTersedia} slot tersedia.`,
        maxBebanKelas <= totalSlotTersedia
    );
    renderRingkasan();
}

// ==========================================
// 3. PENGATURAN URUTAN KOLOM KELAS (CUSTOM)
// ==========================================
function tampilkanPanelUrutanKelas() {
    document.getElementById('panel-urutan-kelas').style.display = 'block';
    document.getElementById('jumlah-kelas-terdeteksi').innerText = urutanKelasTampil.length;
    document.getElementById('input-urutan-kelas').value = urutanKelasTampil.join(", ");
}

function terapkanUrutanKelas() {
    const raw = document.getElementById('input-urutan-kelas').value;
    const listBaru = raw.split(",").map(s => s.trim()).filter(s => s !== "");

    if (listBaru.length === 0) {
        alert("Daftar urutan kelas tidak boleh kosong!");
        return;
    }

    // Pastikan setiap kelas baru yang diketik user juga punya slot di jadwalMatriks jika tabel sudah terbentuk
    if (Object.keys(jadwalMatriks).length > 0) {
        STRUKTUR_WAKTU.forEach(hObj => {
            hObj.jamList.forEach((_, jIdx) => {
                listBaru.forEach(kls => {
                    if (jadwalMatriks[hObj.hari][jIdx][kls] === undefined) {
                        jadwalMatriks[hObj.hari][jIdx][kls] = (hObj.hari === "SENIN" && jIdx === 0)
                            ? { kode: "UPACARA", nama: "Upacara Bendera", mapel: "UPACARA", locked: true }
                            : null;
                    }
                });
            });
        });
    }

    urutanKelasTampil = listBaru;
    document.getElementById('jumlah-kelas-terdeteksi').innerText = urutanKelasTampil.length;
    isiDropdownGuru();

    if (document.getElementById('panel-hasil').style.display !== 'none') {
        renderTabelMaster();
        setBanner("✅ Urutan kolom kelas berhasil diperbarui!", false, true);
    } else {
        alert(`Urutan ${urutanKelasTampil.length} kelas berhasil disimpan! Sekarang klik tombol 'Susun Ulang Semua'.`);
    }
}

// ==========================================
// 4. OPSI B: MUAT JADWAL YANG SUDAH ADA (.CSV)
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
        if (barisList.length < 2) {
            tampilStatus('status-jadwal-lama', "File CSV kosong atau tidak valid.", false);
            return;
        }

        // Ambil daftar kelas secara dinamis dari baris header pertama (kolom index 3 ke kanan)
        const headerCols = barisList[0];
        urutanKelasTampil = [];
        for (let c = 3; c < headerCols.length; c++) {
            const namaKls = (headerCols[c] || "").trim();
            if (namaKls !== "") urutanKelasTampil.push(namaKls);
        }

        if (urutanKelasTampil.length === 0) {
            tampilStatus('status-jadwal-lama', "Header kelas tidak ditemukan. Pastikan kolom A=HARI, B=JAM KE, C=WAKTU, D..dst=Nama Kelas.", false);
            return;
        }

        tampilkanPanelUrutanKelas();
        jadwalMatriks = buatMatriksKosong();
        let jumlahTerisi = 0;

        barisList.forEach((cols, rIdx) => {
            if (rIdx === 0 || cols.length < 4) return;
            const hari = (cols[0] || "").toUpperCase().trim();
            const jamKe = parseInt((cols[1] || "").trim());

            if (!jadwalMatriks[hari] || isNaN(jamKe)) return;
            const jIdx = jamKe - 1;
            if (!jadwalMatriks[hari][jIdx]) return;

            for (let k = 0; k < urutanKelasTampil.length; k++) {
                const kls = urutanKelasTampil[k];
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
                    jumlahTerisi++;
                } else {
                    jadwalMatriks[hari][jIdx][kls] = null;
                }
            }
        });

        hitungUlangBebanDariMatriks();
        renderRingkasan();
        isiDropdownGuru();
        renderTabelMaster();
        document.getElementById('panel-hasil').style.display = 'block';

        const hasilAudit = auditTabrakanSeluruhJadwal();
        tampilStatus('status-jadwal-lama', `Jadwal dimuat (${urutanKelasTampil.length} kelas, ${jumlahTerisi} slot aktif).`, true);
        updateInfoAudit(hasilAudit);
    };
    reader.readAsText(fileInput.files[0]);
}

function hitungUlangBebanDariMatriks() {
    const rekap = {};
    STRUKTUR_WAKTU.forEach(hObj => {
        hObj.jamList.forEach((_, jIdx) => {
            urutanKelasTampil.forEach(kls => {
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
// 5. ALGORITMA GENERATOR (MULTI-ATTEMPT + SMART SWAP)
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

    let matriksDasar = buatMatriksKosong();
    let bebanTerkunci = {};

    if (pertahankanLocked && Object.keys(jadwalMatriks).length > 0) {
        STRUKTUR_WAKTU.forEach(hObj => {
            hObj.jamList.forEach((_, jIdx) => {
                urutanKelasTampil.forEach(kls => {
                    const slot = jadwalMatriks[hObj.hari]?.[jIdx]?.[kls];
                    if (slot && slot.locked && slot.kode !== "UPACARA") {
                        matriksDasar[hObj.hari][jIdx][kls] = { ...slot };
                        const k = `${slot.kode}|${kls}`;
                        bebanTerkunci[k] = (bebanTerkunci[k] || 0) + 1;
                    }
                });
            });
        });
    }

    let bebanSisa = [];
    dataBebanMengajar.forEach(d => {
        const k = `${d.kode}|${d.kelas}`;
        const sudahAda = bebanTerkunci[k] || 0;
        const sisaJp = d.jp - sudahAda;
        if (sisaJp > 0) {
            bebanSisa.push({ ...d, jp: sisaJp });
        }
        if (sudahAda > 0) bebanTerkunci[k] = Math.max(0, sudahAda - d.jp);
    });

    let bestMatriks = null, minSisaJP = Infinity, bestGagalList = [];
    const totalJpGuru = {}, totalJpKelas = {};
    bebanSisa.forEach(d => {
        totalJpGuru[d.kode] = (totalJpGuru[d.kode] || 0) + d.jp;
        totalJpKelas[d.kelas] = (totalJpKelas[d.kelas] || 0) + d.jp;
    });

    for (let attempt = 0; attempt < 60; attempt++) {
        let matriks = JSON.parse(JSON.stringify(matriksDasar));
        let daftarBlok = [];

        bebanSisa.forEach(tugas => {
            pecahJadiBlok(tugas.jp).forEach(durasi => {
                daftarBlok.push({
                    kode: tugas.kode, nama: tugas.nama, mapel: tugas.mapel,
                    kelas: tugas.kelas, durasi: durasi,
                    skor: (durasi * 100) + (totalJpGuru[tugas.kode] * 2) + (totalJpKelas[tugas.kelas] || 0)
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
            ? `✅ SUKSES! Sel terkunci aman & seluruh sisa jam di ${urutanKelasTampil.length} kelas tersusun tanpa bentrok.`
            : `✅ SUKSES 100%! Semua jam di ${urutanKelasTampil.length} kelas tersusun tanpa tabrakan.`;
    } else {
        infoEl.style.color = "#b91c1c";
        const detailGagal = bestGagalList.map(b => `${b.kode} (${b.kelas})`).join(", ");
        infoEl.innerText = `⚠️ Tersisa ${minSisaJP} JP (${detailGagal}) belum terpasang karena slot penuh.`;
    }
}

function buatMatriksKosong() {
    let m = {};
    STRUKTUR_WAKTU.forEach(hObj => {
        m[hObj.hari] = {};
        hObj.jamList.forEach((_, jIdx) => {
            m[hObj.hari][jIdx] = {};
            urutanKelasTampil.forEach(kls => {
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
    for (let kls of urutanKelasTampil) {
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
// 6. MODIFIKASI MANUAL (SWAP, LOCK, PERGANTIAN GURU)
// ==========================================
function klikSelJadwal(hari, jamIdx, kelas) {
    const slot = jadwalMatriks[hari][jamIdx][kelas];
    if (slot && slot.kode === "UPACARA") return;

    const mode = document.getElementById('mode-klik').value;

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
        if (selTerpilih.hari === hari && selTerpilih.jamIdx === jamIdx && selTerpilih.kelas === kelas) {
            selTerpilih = null;
            setBanner("Pilihan dibatalkan.", false);
            renderTabelMaster();
            return;
        }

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

        const item1 = jadwalMatriks[selTerpilih.hari][selTerpilih.jamIdx][kelas];
        const item2 = jadwalMatriks[hari][jamIdx][kelas];

        if (item1) {
            const bentrok1 = cariBentrokGuru(item1.kode, hari, jamIdx, kelas);
            if (bentrok1) {
                setBanner(`❌ TABRAKAN! Guru <b>${item1.kode}</b> sudah mengajar di kelas <b>${bentrok1}</b> pada hari ${hari} Jam ke-${jamIdx + 1}.`, true);
                selTerpilih = null;
                renderTabelMaster();
                return;
            }
        }

        if (item2) {
            const bentrok2 = cariBentrokGuru(item2.kode, selTerpilih.hari, selTerpilih.jamIdx, kelas);
            if (bentrok2) {
                setBanner(`❌ TABRAKAN! Guru <b>${item2.kode}</b> sudah mengajar di kelas <b>${bentrok2}</b> pada hari ${selTerpilih.hari} Jam ke-${selTerpilih.jamIdx + 1}.`, true);
                selTerpilih = null;
                renderTabelMaster();
                return;
            }
        }

        jadwalMatriks[selTerpilih.hari][selTerpilih.jamIdx][kelas] = item2;
        jadwalMatriks[hari][jamIdx][kelas] = item1;

        setBanner(`✅ Berhasil menukar jadwal kelas <b>${kelas}</b> antara ${selTerpilih.hari} Jam ${selTerpilih.jamIdx + 1} ↔ ${hari} Jam ${jamIdx + 1} tanpa tabrakan!`, false, true);
        selTerpilih = null;
        updateInfoAudit(auditTabrakanSeluruhJadwal());
        renderTabelMaster();
    }
}

function cariBentrokGuru(kodeGuru, hari, jamIdx, kecualiKelas) {
    for (let kls of urutanKelasTampil) {
        if (kls === kecualiKelas) continue;
        const isi = jadwalMatriks[hari][jamIdx][kls];
        if (isi && isi.kode === kodeGuru) return kls;
    }
    return null;
}

function auditTabrakanSeluruhJadwal() {
    let daftarBentrok = [];
    STRUKTUR_WAKTU.forEach(hObj => {
        hObj.jamList.forEach((_, jIdx) => {
            const terpakai = {};
            urutanKelasTampil.forEach(kls => {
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

function prosesPergantianGuru() {
    const kodeLama = document.getElementById('guru-lama-select').value;
    const targetKelas = document.getElementById('kelas-ganti-select').value;
    const kodeBaru = document.getElementById('kode-pengganti-input').value.trim().toUpperCase();

    if (!kodeLama) {
        setBanner("❌ Pilih dulu guru lama yang pensiun/pindah pada dropdown!", true);
        return;
    }
    if (!kodeBaru || kodeBaru === "UPACARA") {
        setBanner("❌ Masukkan kode guru pengganti yang valid!", true);
        return;
    }
    if (kodeLama === kodeBaru) {
        setBanner("❌ Kode guru pengganti tidak boleh sama dengan guru lama.", true);
        return;
    }

    let jumlahLangsungAman = 0;
    let antreanBentrok = [];

    STRUKTUR_WAKTU.forEach(hObj => {
        hObj.jamList.forEach((_, jIdx) => {
            urutanKelasTampil.forEach(kls => {
                if (targetKelas !== "ALL" && kls !== targetKelas) return;

                const slot = jadwalMatriks[hObj.hari][jIdx][kls];
                if (slot && slot.kode === kodeLama) {
                    const bentrokDiKelas = cariBentrokGuru(kodeBaru, hObj.hari, jIdx, kls);

                    if (!bentrokDiKelas) {
                        slot.kode = kodeBaru;
                        slot.nama = `Guru (${kodeBaru})`;
                        jumlahLangsungAman++;
                    } else {
                        antreanBentrok.push({
                            hariAsal: hObj.hari,
                            jamAsal: jIdx,
                            kelas: kls,
                            mapel: slot.mapel
                        });
                        jadwalMatriks[hObj.hari][jIdx][kls] = null;
                    }
                }
            });
        });
    });

    if (jumlahLangsungAman === 0 && antreanBentrok.length === 0) {
        setBanner(`⚠️ Guru <b>${kodeLama}</b> tidak ditemukan mengajar pada filter kelas yang dipilih.`, true);
        return;
    }

    let berhasilDirelokasi = 0;
    let gagalDirelokasi = [];

    antreanBentrok.forEach(item => {
        const blokPengganti = {
            kode: kodeBaru,
            nama: `Guru (${kodeBaru})`,
            mapel: item.mapel,
            kelas: item.kelas,
            durasi: 1
        };

        if (cobaTempatkanBlok(jadwalMatriks, blokPengganti, false) || cobaTukarPosisi(jadwalMatriks, blokPengganti)) {
            berhasilDirelokasi++;
        } else {
            gagalDirelokasi.push(`${item.kelas} (${item.hari} Jam ${item.jamAsal + 1})`);
        }
    });

    hitungUlangBebanDariMatriks();
    renderRingkasan();
    isiDropdownGuru();
    renderTabelMaster();
    updateInfoAudit(auditTabrakanSeluruhJadwal());

    document.getElementById('kode-pengganti-input').value = '';

    if (gagalDirelokasi.length === 0) {
        setBanner(
            `✅ Pergantian <b>${kodeLama} → ${kodeBaru}</b> sukses 100%! (${jumlahLangsungAman} jam langsung cocok, ${berhasilDirelokasi} jam bentrok berhasil digeser otomatis tanpa tabrakan).`,
            false,
            true
        );
    } else {
        setBanner(
            `⚠️ ${jumlahLangsungAman + berhasilDirelokasi} jam terpasang, namun ada ${gagalDirelokasi.length} jam yang mentok di: ${gagalDirelokasi.join(", ")}.`,
            true
        );
    }
}

// ==========================================
// 7. RENDER TABEL DINAMIS, TEMPLATE CSV, EXPORT & LOGO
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
    const selectLama = document.getElementById('guru-lama-select');
    const selectKelas = document.getElementById('kelas-ganti-select');

    const mapGuru = new Map();
    dataBebanMengajar.forEach(d => mapGuru.set(d.kode, d.nama));

    select.innerHTML = '<option value="ALL">-- Sorot Semua Kode Guru --</option>';
    if (selectLama) selectLama.innerHTML = '<option value="">-- Guru Lama (Pensiun/Pindah) --</option>';

    [...mapGuru.entries()].sort().forEach(([kode, nama]) => {
        select.innerHTML += `<option value="${kode}">${kode} - ${nama}</option>`;
        if (selectLama) selectLama.innerHTML += `<option value="${kode}">${kode} - ${nama}</option>`;
    });

    if (selectKelas) {
        selectKelas.innerHTML = '<option value="ALL">Semua Kelas yang Diajar</option>';
        urutanKelasTampil.forEach(kls => {
            selectKelas.innerHTML += `<option value="${kls}">Hanya Kelas ${kls}</option>`;
        });
    }
}

function renderTabelMaster() {
    const tabel = document.getElementById('tabel-master');
    const filterKode = document.getElementById('filter-guru').value;

    let html = `
        <thead>
            <tr>
                <th>HARI</th>
                <th>JAM KE</th>
                <th>WAKTU</th>
                ${urutanKelasTampil.map(k => `<th>${k}</th>`).join('')}
            </tr>
        </thead>
        <tbody>
    `;

    STRUKTUR_WAKTU.forEach(hObj => {
        hObj.jamList.forEach((waktu, jIdx) => {
            html += `<tr>`;
            if (jIdx === 0) html += `<td class="col-hari" rowspan="${hObj.jamList.length}">${hObj.hari}</td>`;
            html += `<td>${jIdx + 1}</td><td class="col-jam">${waktu}</td>`;

            urutanKelasTampil.forEach(kls => {
                const slot = jadwalMatriks[hObj.hari]?.[jIdx]?.[kls];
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

function downloadTemplateLamp1() {
    const contohCSV = [
        "NO,NAMA GURU,KODE GURU,MATA PELAJARAN,X IPA 1,X IPA 2,XI IPA 1,XI IPA 2,XII IPA 1,XII IPA 2,JUMLAH",
        "1,\"Budi Santoso, S.Pd\",BD,Matematika,4,4,4,,,,12",
        "2,\"Siti Aminah, M.Pd\",ST,Bahasa Indonesia,,,4,4,4,4,16",
        "3,\"Andi Wijaya, S.Kom\",AW,Informatika,2,2,2,2,,,8"
    ].join("\n");

    const blob = new Blob([contohCSV], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Template_Pembagian_Jam_Universal.csv";
    link.click();
}

function exportKeCSV() {
    let csv = [["HARI", "JAM KE", "WAKTU", ...urutanKelasTampil].join(",")];
    STRUKTUR_WAKTU.forEach(hObj => {
        hObj.jamList.forEach((waktu, jIdx) => {
            let row = [hObj.hari, jIdx + 1, `"${waktu}"`];
            urutanKelasTampil.forEach(kls => {
                const slot = jadwalMatriks[hObj.hari]?.[jIdx]?.[kls];
                row.push(slot ? `"${slot.kode}"` : "");
            });
            csv.push(row.join(","));
        });
    });
    const blob = new Blob([csv.join("\n")], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Jadwal_Pelajaran_AntiTabrakan.csv";
    link.click();
}

function resetSemua() {
    if (!confirm("Yakin ingin mereset semua data dan tampilan jadwal?")) return;
    document.getElementById('csv-file').value = '';
    document.getElementById('csv-jadwal-lama').value = '';
    document.getElementById('status-import').style.display = 'none';
    document.getElementById('status-jadwal-lama').style.display = 'none';
    document.getElementById('panel-urutan-kelas').style.display = 'none';
    document.getElementById('panel-ringkasan').style.display = 'none';
    document.getElementById('panel-hasil').style.display = 'none';
    dataBebanMengajar = [];
    jadwalMatriks = {};
    daftarKelasCSV = [];
    urutanKelasTampil = [];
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
