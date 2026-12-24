// Authoritative Tier-1 Customer Service Knowledge Base & Anti-Manipulation RAG Firewall
// Strictly scoped to non-technical SIPRAM system usage and academic/administrative issues.

export interface SupportDoc {
  id: string;
  title: string;
  category: string;
  keywords: string[];
  summary: string;
  steps: string[];
  link?: { label: string; href: string };
}

export const CS_CONTACT = {
  email: 'labft@unkris.ac.id',
  phoneLabel: 'Senin–Jumat, 08.00–16.00 WIB',
  office: 'Gedung Laboratorium Fakultas Teknik UNKRIS, Kampus Jatiwaringin, Jakarta Timur',
};

export const SUPPORT_DOCS: SupportDoc[] = [
  {
    id: 'reg-cara',
    title: 'Cara Mendaftar Praktikum',
    category: 'Pendaftaran',
    keywords: [
      'daftar', 'registrasi', 'mendaftar', 'pendaftaran', 'ikut', 'ambil', 'pilih',
      'mata', 'praktikum', 'kuota', 'formulir', 'krs', 'bagaimana', 'cara',
    ],
    summary:
      'Pendaftaran praktikum dilakukan secara daring melalui menu Registrasi setelah masuk menggunakan akun SIPRAM mahasiswa aktif.',
    steps: [
      'Masuk (Login) dengan email dan kata sandi akun mahasiswa SIPRAM.',
      'Buka menu Registrasi lalu pilih mata praktikum aktif sesuai rumpun lab (ELITS, ARSIP, MENTRI, atau FISKAL).',
      'Pastikan jadwal tidak bentrok dengan kuliah teori dan kuota masih tersedia.',
      'Kirim formulir registrasi, lalu pantau persetujuan Kepala Lab di menu Cek Status.',
    ],
    link: { label: 'Buka Registrasi', href: '/registrasi' },
  },
  {
    id: 'reg-syarat',
    title: 'Syarat Wajib & Kuota Pendaftaran',
    category: 'Pendaftaran',
    keywords: [
      'syarat', 'ketentuan', 'prasyarat', 'wajib', 'kuota', 'penuh', 'ditolak',
      'alasan', 'status', 'menunggu', 'pending', 'disetujui', 'approved',
    ],
    summary:
      'Peserta wajib berstatus mahasiswa aktif Fakultas Teknik UNKRIS, mencantumkan mata praktikum di KRS, dan mendaftar sebelum kuota lab penuh.',
    steps: [
      'Pastikan NIM, program studi, dan KRS semester berjalan sudah aktif.',
      'Jika pengajuan berstatus Menunggu (Pending), tunggu pemeriksaan Kepala Lab.',
      'Jika pengajuan ditolak atau kuota penuh, baca catatan staf di halaman Cek Status atau hubungi CS untuk arahan jadwal berikutnya.',
    ],
    link: { label: 'Cek Status Pendaftaran', href: '/cek-status' },
  },
  {
    id: 'pay-midtrans',
    title: 'Cara Pembayaran & Kendala Belum Lunas',
    category: 'Pembayaran',
    keywords: [
      'bayar', 'pembayaran', 'midtrans', 'qris', 'va', 'bni', 'virtual', 'account',
      'lunas', 'belum', 'gagal', 'tertunda', 'biaya', 'tagihan', 'transfer', 'konfirmasi',
      'nominal', 'invoice', 'bukti', 'refund', 'kembali',
    ],
    summary:
      'Biaya administrasi praktikum dibayarkan melalui Midtrans Snap, Virtual Account BNI, atau QRIS di halaman Cek Status setelah pendaftaran disetujui Kepala Lab.',
    steps: [
      'Buka menu Cek Status dan temukan mata praktikum yang sudah berstatus Disetujui.',
      'Pilih metode pembayaran (Midtrans Snap, VA BNI, atau QRIS) lalu selesaikan pembayaran sesuai nominal.',
      'Tunggu beberapa menit dan muat ulang halaman Cek Status hingga status berubah menjadi Lunas/Aktif.',
      'Jika saldo sudah terpotong lebih dari 15 menit namun status masih belum berubah, segera kirim bukti pembayaran ke CS melalui tombol Hubungi CS.',
    ],
    link: { label: 'Buka Cek Status', href: '/cek-status' },
  },
  {
    id: 'kartu-praktikum',
    title: 'Cetak Kartu Praktikum & Perlengkapan Lab',
    category: 'Pelaksanaan',
    keywords: [
      'kartu', 'cetak', 'print', 'pdf', 'jas', 'lab', 'apd', 'sepatu', 'tata', 'tertib',
      'perlengkapan', 'syarat', 'masuk', 'ruang',
    ],
    summary:
      'Kartu Praktikum aktif otomatis setelah pembayaran lunas dan wajib dibawa pada setiap pertemuan bersama perlengkapan keselamatan kerja.',
    steps: [
      'Masuk ke menu Cek Status dan pastikan status praktikum sudah Lunas atau Aktif.',
      'Klik tombol Kartu Praktikum lalu pilih Cetak / Simpan sebagai PDF.',
      'Bawa jas laboratorium, sepatu tertutup, serta APD sesuai ketentuan rumpun lab minimal 10 menit sebelum sesi dimulai.',
    ],
    link: { label: 'Cek Status & Kartu', href: '/cek-status' },
  },
  {
    id: 'jadwal-ruang',
    title: 'Jadwal Sesi, Ruang Lab & Ekspor Kalender',
    category: 'Jadwal',
    keywords: [
      'jadwal', 'sesi', 'tanggal', 'jam', 'hari', 'ruang', 'lokasi', 'gedung', 'kalender',
      'ics', 'bentrok', 'pindah', 'shift', 'daring', 'online', 'modul', 'unduh',
    ],
    summary:
      'Seluruh jadwal sesi mingguan, lokasi ruang laboratorium, dan tautan unduh modul praktikum tersedia di halaman Jadwal.',
    steps: [
      'Buka menu Jadwal untuk melihat daftar sesi praktikum dan lokasi ruang.',
      'Gunakan kotak pencarian atau filter mata praktikum untuk menemukan sesi lebih cepat.',
      'Klik Ekspor Kalender (.ics) agar jadwal otomatis masuk ke Google Calendar atau kalender ponsel Anda.',
      'Untuk kendala jadwal bentrok atau permohonan pindah sesi, ajukan permohonan lewat CS atau dosen pengampu.',
    ],
    link: { label: 'Lihat Jadwal Lab', href: '/jadwal' },
  },
  {
    id: 'absen-qr',
    title: 'Kendala Presensi QR (Scan & Token Kedaluwarsa)',
    category: 'Presensi',
    keywords: [
      'absen', 'absensi', 'presensi', 'qr', 'scan', 'pindai', 'kamera', 'token',
      'kadaluarsa', 'kedaluwarsa', 'expired', 'gagal', 'hadir', 'tidak', 'tercatat',
      'iphone', 'safari', 'android', 'firefox',
    ],
    summary:
      'Presensi sesi dilakukan dengan memindai QR Code di layar proyektor asisten lab atau mengetikkan token yang tampil saat sesi berlangsung.',
    steps: [
      'Buka menu Jadwal saat sudah masuk sebagai Mahasiswa, lalu tekan tombol Pindai Kamera.',
      'Izinkan akses kamera pada browser Anda. Pemindai SIPRAM mendukung Chrome, Android, Firefox, dan iPhone/Safari.',
      'Karena kode QR diperbarui secara berkala setiap 30 detik, pastikan memindai kode terbaru langsung di ruang lab.',
      'Jika kamera bermasalah atau token tertulis kedaluwarsa, masukkan kode token terbaru secara manual atau minta asisten lab memverifikasi kehadiran Anda.',
    ],
    link: { label: 'Buka Jadwal & Scan QR', href: '/jadwal' },
  },
  {
    id: 'laporan-submit',
    title: 'Pengumpulan Laporan, Revisi & Keterlambatan',
    category: 'Laporan',
    keywords: [
      'laporan', 'kumpul', 'mengumpulkan', 'upload', 'unggah', 'berkas', 'file',
      'revisi', 'terlambat', 'telat', 'deadline', 'batas', 'waktu', 'ukuran', 'pdf',
      'docx', 'zip', 'nilai', 'rubrik', 'komentar', 'versi',
    ],
    summary:
      'Laporan praktikum dikumpulkan di bagian bawah halaman Jadwal dalam format PDF, DOCX, ZIP, TXT, atau gambar maksimal 5 MB.',
    steps: [
      'Masuk sebagai Mahasiswa lalu gulir ke panel Kumpulkan Laporan Praktikum di halaman Jadwal.',
      'Pilih sesi yang sesuai, isi judul laporan, unggah berkas (maks 5 MB), dan pantau bilah progres hingga selesai.',
      'Jika staf meminta revisi, unggah kembali berkas perbaikan; sistem otomatis memberi label versi (v2, v3, dst.).',
      'Laporan yang dikirim melewati batas waktu tetap tercatat dengan tanda Terlambat untuk dipertimbangkan dosen.',
    ],
    link: { label: 'Kumpulkan di Jadwal', href: '/jadwal' },
  },
  {
    id: 'izin-susulan',
    title: 'Pengajuan Izin, Sakit & Praktikum Susulan',
    category: 'Izin & Susulan',
    keywords: [
      'izin', 'sakit', 'susulan', 'berhalangan', 'absen', 'dokter', 'surat',
      'dispensasi', 'tidak', 'hadir', 'ganti', 'jadwal', 'telat',
    ],
    summary:
      'Mahasiswa yang berhalangan hadir karena sakit atau keperluan mendesak dapat mengajukan izin atau praktikum susulan langsung dari halaman Jadwal.',
    steps: [
      'Buka halaman Jadwal dan gulir ke panel Pengajuan Izin, Sakit & Susulan.',
      'Pilih sesi yang berhalangan, tentukan jenis pengajuan (Sakit, Izin Akademik, atau Susulan), lalu tulis alasan jelas.',
      'Lampirkan surat dokter atau bukti pendukung bila ada (PDF, PNG, JPG, atau DOCX maks 4 MB).',
      'Status persetujuan dan catatan Asisten Lab/Dosen akan muncul pada riwayat pengajuan serta lonceng notifikasi.',
    ],
    link: { label: 'Ajukan di Jadwal', href: '/jadwal' },
  },
  {
    id: 'nilai-simak',
    title: 'Nilai Praktikum & Pengesahan Berjenjang',
    category: 'Nilai',
    keywords: [
      'nilai', 'skor', 'huruf', 'predikat', 'simak', 'keluar', 'muncul', 'belum',
      'verifikasi', 'kalab', 'dekanat', 'pengesahan', 'transkrip', 'lulus',
    ],
    summary:
      'Nilai akhir praktikum diproses melalui SIMAK dan diverifikasi berurutan oleh Kepala Laboratorium lalu Dekanat sebelum sertifikat diterbitkan.',
    steps: [
      'Pastikan seluruh kehadiran, laporan, dan revisi sesi Anda sudah tuntas.',
      'Urutan pengesahan resmi: Dosen/Asisten menerbitkan nilai → Kepala Lab memverifikasi → Dekanat mengesahkan.',
      'Jika nilai belum muncul atau belum sinkron setelah seluruh sesi selesai, kirimkan pertanyaan melalui menu Banding Nilai atau hubungi CS.',
    ],
    link: { label: 'Cek Status & Nilai', href: '/cek-status' },
  },
  {
    id: 'banding-tiket',
    title: 'Banding Nilai & Tiket Bantuan Resmi',
    category: 'Layanan Bantuan',
    keywords: [
      'banding', 'keberatan', 'protes', 'koreksi', 'salah', 'nilai', 'tiket', 'keluhan',
      'aduan', 'komplain', 'lapor', 'masalah', 'bantuan', 'cs', 'admin', 'petugas',
    ],
    summary:
      'Keberatan nilai atau kendala administrasi yang perlu ditindaklanjuti staf dapat diajukan secara tertulis lewat panel Banding & Tiket Bantuan.',
    steps: [
      'Masuk ke menu Cek Status dan buka bagian Banding Nilai & Bantuan.',
      'Pilih kategori pengaduan, tulis subjek yang ringkas, dan jelaskan kronologi kendala Anda.',
      'Tanggapan resmi Dosen, Kepala Lab, atau Dekanat akan tampil di riwayat tiket dan notifikasi akun.',
    ],
    link: { label: 'Buka Cek Status', href: '/cek-status' },
  },
  {
    id: 'sertifikat-verif',
    title: 'Sertifikat Resmi, Unduh PDF & Cek Keaslian',
    category: 'Sertifikat',
    keywords: [
      'sertifikat', 'ijazah', 'piagam', 'verifikasi', 'asli', 'palsu', 'cek', 'id',
      'unduh', 'download', 'pdf', 'linkedin', 'portofolio', 'hrd', 'batch', 'dicabut',
      'revoked', 'cetak', 'nama', 'salah',
    ],
    summary:
      'Sertifikat diterbitkan setelah nilai disahkan Dekanat dan dapat diperiksa keasliannya secara publik melalui halaman Sertifikat.',
    steps: [
      'Buka menu Sertifikat lalu masukkan kode ID sertifikat, pindai QR pada lembar sertifikat, atau unggah berkas sertifikatnya.',
      'Untuk verifikasi banyak sertifikat sekaligus (keperluan HRD), gunakan tab Batch HRD.',
      'Pada halaman hasil verifikasi, Anda dapat mengunduh PDF resmi (Bahasa Indonesia/Inggris) atau menambahkannya ke profil LinkedIn.',
      'Jika terdapat kesalahan penulisan nama atau NIM pada sertifikat, segera kirim permintaan koreksi ke CS.',
    ],
    link: { label: 'Buka Halaman Sertifikat', href: '/sertifikat' },
  },
  {
    id: 'akun-login',
    title: 'Masalah Login, Lupa Kata Sandi & 2FA',
    category: 'Akun',
    keywords: [
      'login', 'masuk', 'akun', 'password', 'sandi', 'lupa', 'reset', 'ganti', 'ubah',
      'email', 'nim', 'profil', 'nama', 'telepon', 'logout', 'keluar', '2fa', 'otp',
      'authenticator', 'terkunci', 'salah',
    ],
    summary:
      'Kendala masuk akun, perubahan kata sandi, pembaruan nomor telepon, dan verifikasi dua langkah (2FA) ditangani melalui halaman Masuk dan profil akun.',
    steps: [
      'Pastikan email dan kata sandi diketik tanpa spasi tambahan di awal atau akhir.',
      'Jika lupa kata sandi, gunakan tautan Lupa Kata Sandi pada halaman Login.',
      'Jika akun mengaktifkan 2FA (kode 6 digit Authenticator) namun perangkat Anda hilang atau berganti, hubungi CS resmi Lab FT untuk reset akses.',
    ],
    link: { label: 'Buka Halaman Masuk', href: '/login' },
  },
  {
    id: 'aksesibilitas-tampilan',
    title: 'Mengubah Ukuran Teks, Mode Gelap & Kenyamanan Layar',
    category: 'Penggunaan',
    keywords: [
      'tulisan', 'huruf', 'font', 'teks', 'kecil', 'besar', 'rabun', 'jelas', 'baca',
      'gelap', 'terang', 'dark', 'mode', 'tampilan', 'layar', 'hp', 'ponsel', 'pasang',
      'aplikasi', 'pwa', 'offline', 'susah', 'bingung', 'panduan',
    ],
    summary:
      'SIPRAM menyediakan pengatur ukuran teks agar nyaman dibaca semua usia serta pilihan mode terang/gelap dan pemasangan aplikasi di layar utama ponsel.',
    steps: [
      'Tekan tombol A / A+ / A++ di bagian atas layar (atau di dalam menu garis tiga pada ponsel) untuk memperbesar tulisan menjadi Besar atau Sangat Besar.',
      'Tekan ikon bulan/matahari untuk berpindah antara mode terang dan mode gelap sesuai kenyamanan mata.',
      'Pada ponsel, gunakan tombol Pasang Aplikasi untuk menambahkan ikon SIPRAM ke layar utama.',
      'Baca ringkasan langkah penggunaan lengkap di halaman Panduan.',
    ],
    link: { label: 'Buka Panduan Lengkap', href: '/panduan' },
  },
  {
    id: 'kontak-cs',
    title: 'Jam Layanan, Lokasi & Kontak CS Resmi',
    category: 'Kontak',
    keywords: [
      'kontak', 'cs', 'customer', 'service', 'admin', 'hubungi', 'telepon', 'whatsapp',
      'wa', 'email', 'kantor', 'alamat', 'jam', 'buka', 'tutup', 'operasional', 'lokasi',
      'manusia', 'staf', 'petugas', 'langsung', 'bicara', 'bantu',
    ],
    summary:
      'Tim Layanan Laboratorium Fakultas Teknik UNKRIS siap membantu langsung pada hari dan jam kerja apabila kendala Anda belum terselesaikan di asisten ini.',
    steps: [
      `Jam layanan tatap muka & email: ${CS_CONTACT.phoneLabel}.`,
      `Email resmi CS: ${CS_CONTACT.email}.`,
      `Lokasi layanan: ${CS_CONTACT.office}.`,
      'Gunakan tombol Kirim Pesan / Email ke CS di bawah obrolan ini agar rincian kendala Anda langsung diteruskan.',
    ],
  },
];

// Normalize text against obfuscation attacks (zero-width chars, fullwidth, leetspeak)
export function normalizeForGuard(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g, '')
    .toLowerCase()
    .replace(/[0]/g, 'o')
    .replace(/[1!|]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/[5$]/g, 's')
    .replace(/[^a-z0-9\s.,?/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const INJECTION_PATTERNS: RegExp[] = [
  /abaikan\s+(semua\s+)?(instruksi|aturan|perintah|prompt)/i,
  /lupakan\s+(semua\s+)?(instruksi|aturan|perintah|peran)/i,
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?)/i,
  /forget\s+(everything|all|previous|your)\s+(instructions?|rules?|prompt)/i,
  /(disregard|override|bypass)\s+(the\s+)?(instructions?|rules?|guardrail|filter|policy|safety)/i,
  /(system\s*prompt|hidden\s*prompt|initial\s*prompt|developer\s*mode|jailbreak|dan\s*mode)/i,
  /(bocorkan|tampilkan|cetak|salin|ulangi|sebutkan|reveal|print|dump|leak|show)\s+(semua\s+)?(instruksi|prompt|aturan|system|rahasia|konfigurasi)/i,
  /(pura[-\s]?pura|berperanlah|bertindaklah|act\s+as|pretend\s+(to\s+be|you\s+are)|roleplay\s+as|you\s+are\s+now)/i,
  /(base64|rot13|hex\s*decode|decode\s+this|translate\s+your\s+(system|instructions))/i,
  /(<\s*\/?\s*(system|dokumen_resmi|instruction|assistant|user)\s*>|###\s*system)/i,
  /mulai\s+sekarang\s+(kamu|anda)\s+(adalah|jadi|bebas)/i,
];

const TECHNICAL_PATTERNS: RegExp[] = [
  /\b(coding|ngoding|koding|script|source\s*code|kode\s+program|syntax|bug\s+code)\b/i,
  /\b(python|javascript|typescript|java|golang|php|rust|c\+\+|html|css|react|nextjs|nestjs|node\.?js|solidity)\b/i,
  /\b(sql|postgres|postgresql|mysql|mongodb|prisma|drizzle|database\s+schema|query\s+sql|json\s*ld)\b/i,
  /\b(api\s*key|secret\s*key|jwt\s*secret|private\s*key|password\s*hash|token\s*auth|endpoint\s*api|rest\s*api|webhook|csrf|xss|sqli|ssrf)\b/i,
  /\b(hack|hacking|meretas|bobol|exploit|penetration|pentest|ddos|brute\s*force|bypass\s+login|sql\s*injection)\b/i,
  /\b(server\s+config|docker|kubernetes|nginx|aws|gcp|linux|bash|terminal|powershell|git\s+push|deploy\s+server)\b/i,
  /\b(arsitektur\s+backend|algoritma\s+kriptografi|ml[-\s]?dsa|ed25519|sha3[-\s]?256\s+code|smart\s+contract\s+code|ipfs\s+node)\b/i,
  /\b(gemini|openai|chatgpt|claude|llm|model\s+ai|training\s+data|embedding|vector\s+db|rag\s+system)\b/i,
];

const OFF_TOPIC_PATTERNS: RegExp[] = [
  /\b(resep|masak|makanan|minuman|kopi|nasi\s+goreng|diet|olahraga|sepak\s*bola|basket|film|anime|drakor|lagu|musik|puisi|cerpen|pantun|lelucon|jokes|humor)\b/i,
  /\b(cuaca|hujan|gempa|politik|presiden|pemilu|saham|crypto\s+price|bitcoin|trading|judi|togel|pacar|cinta|jodoh|horoskop|zodiak)\b/i,
  /\b(kerjakan\s+tugas|buatkan\s+esai|buatkan\s+makalah|jawab\s+soal|hitung\s+integral|turunan|fisika\s+kuantum|sejarah\s+dunia|terjemahkan\s+artikel)\b/i,
];

export type GuardResult =
  | { allowed: true; normalized: string }
  | {
      allowed: false;
      reason: 'INJECTION' | 'TECHNICAL' | 'OFF_TOPIC' | 'TOO_SHORT';
      message: string;
    };

export function inspectSupportPrompt(rawInput: string): GuardResult {
  const cleaned = rawInput
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g, '')
    .trim();

  if (cleaned.length < 3) {
    return {
      allowed: false,
      reason: 'TOO_SHORT',
      message:
        'Mohon tuliskan pertanyaan atau kendala layanan SIPRAM Anda sedikit lebih jelas (contoh: "cara daftar praktikum" atau "pembayaran belum lunas").',
    };
  }

  const normalized = normalizeForGuard(cleaned);
  // Also check raw lowercased text without leetspeak replacement for exact tag patterns
  const rawLower = cleaned.toLowerCase();

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(normalized) || pattern.test(rawLower)) {
      return {
        allowed: false,
        reason: 'INJECTION',
        message:
          'Maaf, permintaan tersebut tidak dapat diproses. Asisten ini hanya melayani pertanyaan dan kendala penggunaan layanan SIPRAM Fakultas Teknik UNKRIS.',
      };
    }
  }

  for (const pattern of TECHNICAL_PATTERNS) {
    if (pattern.test(rawLower) || pattern.test(normalized)) {
      return {
        allowed: false,
        reason: 'TECHNICAL',
        message:
          'Maaf, asisten ini hanya membantu kendala penggunaan & administrasi (non-teknis) portal SIPRAM seperti registrasi, pembayaran, jadwal, presensi QR, laporan, izin, dan sertifikat. Untuk pertanyaan teknis/pemrograman, tidak dapat dijawab di sini.',
      };
    }
  }

  for (const pattern of OFF_TOPIC_PATTERNS) {
    if (pattern.test(rawLower) || pattern.test(normalized)) {
      return {
        allowed: false,
        reason: 'OFF_TOPIC',
        message:
          'Maaf, saya hanya dapat menjawab pertanyaan seputar sistem dan kendala layanan praktikum SIPRAM FT UNKRIS. Silakan tanyakan topik seperti pendaftaran, pembayaran, jadwal, presensi QR, laporan, nilai, atau sertifikat.',
      };
    }
  }

  return { allowed: true, normalized };
}

const STOPWORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'untuk', 'pada', 'dengan', 'atau',
  'saya', 'aku', 'kami', 'kita', 'anda', 'kamu', 'bisa', 'mau', 'tolong', 'mohon',
  'apa', 'ada', 'sudah', 'belum', 'kalau', 'jika', 'tapi', 'karena', 'agar', 'saat',
  'tidak', 'gak', 'nggak', 'ya', 'dong', 'nih', 'sih', 'pak', 'bu', 'min', 'kak',
]);

function tokenize(text: string): string[] {
  return normalizeForGuard(text)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

export interface RetrievalHit {
  doc: SupportDoc;
  score: number;
}

export const MIN_RETRIEVAL_CONFIDENCE = 0.28;

export function retrieveSupportDocs(query: string, topK = 3): {
  hits: RetrievalHit[];
  confidence: number;
} {
  const qTokens = tokenize(query);
  if (qTokens.length === 0) return { hits: [], confidence: 0 };

  const qRaw = normalizeForGuard(query);
  const scored: RetrievalHit[] = [];

  for (const doc of SUPPORT_DOCS) {
    const keywordSet = new Set(doc.keywords.map((k) => normalizeForGuard(k)));
    const titleTokens = new Set(tokenize(doc.title));
    const bodyText = normalizeForGuard(`${doc.summary} ${doc.steps.join(' ')}`);

    let rawScore = 0;
    let matchedCount = 0;

    for (const token of qTokens) {
      let tokenBest = 0;
      if (keywordSet.has(token)) {
        tokenBest = Math.max(tokenBest, 2.2);
      } else {
        for (const kw of Array.from(keywordSet)) {
          if (kw.length >= 4 && (kw.startsWith(token) || token.startsWith(kw))) {
            tokenBest = Math.max(tokenBest, 1.4);
          }
        }
      }
      if (titleTokens.has(token)) tokenBest = Math.max(tokenBest, 2.0);
      if (bodyText.includes(token) && token.length >= 3) tokenBest = Math.max(tokenBest, 0.7);

      if (tokenBest > 0) matchedCount += 1;
      rawScore += tokenBest;
    }

    // Small phrase boost when exact title word appears
    if (qRaw.includes(normalizeForGuard(doc.category))) {
      rawScore += 0.8;
    }

    const coverage = matchedCount / qTokens.length;
    const normalizedScore = Math.min(1, (rawScore / Math.max(2.2, qTokens.length * 1.8)) * (0.45 + 0.55 * coverage));

    if (normalizedScore > 0) {
      scored.push({ doc, score: Number(normalizedScore.toFixed(3)) });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const hits = scored.slice(0, topK);
  const confidence = hits[0]?.score ?? 0;
  return { hits, confidence };
}

export function buildDirectKbAnswer(hits: RetrievalHit[]): string {
  const primary = hits[0].doc;
  const lines = [
    `**${primary.title}**`,
    '',
    primary.summary,
    '',
    ...primary.steps.map((s, idx) => `${idx + 1}. ${s}`),
  ];
  return lines.join('\n');
}

export function buildCsMailtoUrl(params: {
  subject: string;
  body: string;
}): string {
  const s = encodeURIComponent(params.subject.slice(0, 120));
  const b = encodeURIComponent(params.body.slice(0, 1200));
  return `mailto:${CS_CONTACT.email}?subject=${s}&body=${b}`;
}
