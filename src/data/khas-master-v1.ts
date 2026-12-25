import type { DimensionDef, IndicatorDef } from '@/lib/khas-scoring';

export const KHAS_DIMENSIONS_V1: DimensionDef[] = [
  {
    "code": "A",
    "name": "Sarana dan sanitasi lingkungan",
    "indicatorCount": 12,
    "totalWeight": 24
  },
  {
    "code": "B",
    "name": "Higiene dan kesehatan penjamah",
    "indicatorCount": 8,
    "totalWeight": 19
  },
  {
    "code": "C",
    "name": "Bahan dan Pemasok",
    "indicatorCount": 2,
    "totalWeight": 6
  },
  {
    "code": "D",
    "name": "Penyimpanan dan Pengelolaan",
    "indicatorCount": 7,
    "totalWeight": 19
  },
  {
    "code": "E",
    "name": "Penyajian",
    "indicatorCount": 4,
    "totalWeight": 11
  },
  {
    "code": "F",
    "name": "Pencucian, pembersihan, limbah",
    "indicatorCount": 2,
    "totalWeight": 3
  },
  {
    "code": "G",
    "name": "Menu sehat dan halal",
    "indicatorCount": 3,
    "totalWeight": 5
  },
  {
    "code": "H",
    "name": "Pengelolaan",
    "indicatorCount": 6,
    "totalWeight": 7
  }
];

export const KHAS_INDICATORS_V1: IndicatorDef[] = [
  {
    "code": "A01",
    "dimensionCode": "A",
    "question": "Apakah letak bangunan kantin terletak jauh dari sumber pencemaran?",
    "fulfillmentCriteria": "kantin jauh dari TPS, TPA, IPAL, peternakan, area rawan banjir, dan area rawan hama.",
    "fixedWeight": 2,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Amankan pangan dan lakukan pengendalian hama serta pembersihan"
  },
  {
    "code": "A02",
    "dimensionCode": "A",
    "question": "Apakah area kantin bebas dari tanda infestasi hama?",
    "fulfillmentCriteria": "Tidak ada kotoran/sarang/aktivitas hama; ada pengendaliannya",
    "fixedWeight": 3,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Singkirkan sumber makanan/sarang hama, tutup akses masuk, lakukan pengendalian dan catat hasil pemeriksaan ulang."
  },
  {
    "code": "A03",
    "dimensionCode": "A",
    "question": "Apakah lantai, dinding, dan area dapur terawat dan mudah dibersihkan?",
    "fulfillmentCriteria": "Lantai dan dinding area kerja tampak bersih dan tidak lembab (tidak ada kerusakan, permukaan lantai rata dan tidak licin, dinding tidak mengelupas dan tidak retak)",
    "fixedWeight": 2,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Bersihkan dan perbaiki bagian dapur yang rusak"
  },
  {
    "code": "A04",
    "dimensionCode": "A",
    "question": "Apakah ventilasi di area kerja memadai?",
    "fulfillmentCriteria": "Terdapat ventilasi udara alami/buatan dan berfungsi dengan baik (tidak ada penumpukan asap) dan terawat",
    "fixedWeight": 1,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Perbaiki ventilasi, dan pembuangan asap"
  },
  {
    "code": "A05",
    "dimensionCode": "A",
    "question": "Apakah pencahayaan di area kerja memadai?",
    "fulfillmentCriteria": "Pencahayaan cukup memadai untuk bekerja (memungkinkan bahan, alat, permukaan kerja terlihat jelas) dan ada pelindungnya supaya tetap aman jika pecah/jatuh.",
    "fixedWeight": 1,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Perbaiki atau tambah pencahayaan; lindungi lampu di area pengolahan dan pastikan aman dari pecahan."
  },
  {
    "code": "A06",
    "dimensionCode": "A",
    "question": "Apakah tersedia fasilitas toilet yang memenuhi persyaratan?",
    "fulfillmentCriteria": "Toilet tersedia, mudah diakses, berfungsi, dan bersih",
    "fixedWeight": 2,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Bersihkan dan perbaiki toilet; pastikan air, sarana pembersih, dan akses berfungsi."
  },
  {
    "code": "A07",
    "dimensionCode": "A",
    "question": "Apakah tersedia fasilitas cuci tangan yang berfungsi dan sesuai standar?",
    "fulfillmentCriteria": "Terdapat fasilitas cuci tangan dengan Air mengalir, sabun cuci tangan, sarana pengeringan tangan",
    "fixedWeight": 3,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Sediakan air mengalir, sabun, dan pengeringan higienis"
  },
  {
    "code": "A08",
    "dimensionCode": "A",
    "question": "Apakah pencucian bahan pangan dan peralatan dilakukan dengan cara yang aman untuk mencegah kontaminasi silang?",
    "fulfillmentCriteria": "Fasilitas/urutan pencucian tidak mencemari bahan siap santap (air mengalir, air tidak bersumber dari kamar mandi, sungai, dll)",
    "fixedWeight": 3,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Pisahkan area/urutan pencucian dan sanitasi peralatan"
  },
  {
    "code": "A09",
    "dimensionCode": "A",
    "question": "Apakah air yang digunakan untuk pengolahan pangan berasal dari sumber yang aman/memenuhi persyaratan?",
    "fulfillmentCriteria": "Air bersih tersedia, cukup, dan memenuhi kualitas air (uji air)",
    "fixedWeight": 3,
    "verificationMethod": "Observasi; dokumen uji air",
    "defaultCorrectiveAction": "Pastikan pasokan air aman; minta pemeriksaan mutu bila bukti belum ada"
  },
  {
    "code": "A10",
    "dimensionCode": "A",
    "question": "Apakah terdapat tempat sampah yang dikelola secara higienis?",
    "fulfillmentCriteria": "Tempat sampah tertutup, mudah dibersihkan, dilapisi dengan plastik, dan terpilah  (sampah organik dan anorganik), dan dibuang secara teratur",
    "fixedWeight": 2,
    "verificationMethod": "Observasi dan wawancara",
    "defaultCorrectiveAction": "Sediakan wadah sampah sesuai dan jauhkan dari pangan"
  },
  {
    "code": "A11",
    "dimensionCode": "A",
    "question": "Apakah tersedia APAR yang memenuhi persyaratan?",
    "fulfillmentCriteria": "APAR tersedia, tidak kadaluarsa, mudah dijangkau disertai dengan petunjuk penggunaan yang jelas",
    "fixedWeight": 1,
    "verificationMethod": "Observasi / wawancara dan bukti sesuai kondisi",
    "defaultCorrectiveAction": "Sediakan/perbaiki APAR sesuai potensi bahaya, pastikan akses dan masa pemeriksaan; koordinasikan dengan unit K3."
  },
  {
    "code": "A12",
    "dimensionCode": "A",
    "question": "Apakah tersedia perlengkapan P3K dan Obat-Obatan yang tidak kadaluarsa?",
    "fulfillmentCriteria": "Kotak P3K tersedia, lengkap isi, dan tidak kadaluarsa",
    "fixedWeight": 1,
    "verificationMethod": "Observasi / wawancara dan bukti sesuai kondisi",
    "defaultCorrectiveAction": "Lengkapi kotak P3K, periksa masa berlaku isi, tetapkan penanggung jawab pemeriksaan."
  },
  {
    "code": "B01",
    "dimensionCode": "B",
    "question": "Apakah penjamah makanan dalam kondisi sehat?",
    "fulfillmentCriteria": "Personil dalam keadaan sehat dan tidak memiliki gejala penyakit berisiko dan berpotensi menularkan penyakit, serta telah melakukan pemeriksaan kesehatan minimal 1x dalam setahun",
    "fixedWeight": 3,
    "verificationMethod": "Wawancara",
    "defaultCorrectiveAction": "Hentikan sementara penanganan pangan oleh pekerja bergejala; arahkan pemeriksaan dan pengaturan tugas sesuai kondisi."
  },
  {
    "code": "B02",
    "dimensionCode": "B",
    "question": "Apakah pakaian kerja dan celemek bersih dan sesuai dengan pekerjaan?",
    "fulfillmentCriteria": "Pakaian/celemek bersih dan dipakai di area kerja",
    "fixedWeight": 2,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Ganti/cuci pakaian kerja atau celemek sebelum menangani pangan"
  },
  {
    "code": "B03",
    "dimensionCode": "B",
    "question": "Apakah penjamah makanan menggunakan masker selama mengolah pangan?",
    "fulfillmentCriteria": "tersedia masker dan dipakai saat bekerja",
    "fixedWeight": 2,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Sediakan masker sesuai tugas dan pastikan penggunaan yang benar saat diperlukan; lakukan pembinaan."
  },
  {
    "code": "B04",
    "dimensionCode": "B",
    "question": "Apakah rambut penjamah terlindungi selama mengolah pangan?",
    "fulfillmentCriteria": "Penutup kepala digunakan dengan benar",
    "fixedWeight": 2,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Sediakan dan gunakan penutup rambut secara benar"
  },
  {
    "code": "B05",
    "dimensionCode": "B",
    "question": "Apakah tersedia sarana penyimpanan dan pemeliharaan APD bagi penjamah makanan?",
    "fulfillmentCriteria": "Tersedia tempat penyimpanan APD yang bersih dan kering",
    "fixedWeight": 1,
    "verificationMethod": "Observasi Portable APD Station",
    "defaultCorrectiveAction": "Lengkapi, tata, dan bersihkan Portable APD Station"
  },
  {
    "code": "B06",
    "dimensionCode": "B",
    "question": "Apakah kuku dan tangan penjamah terjaga kebersihannya?",
    "fulfillmentCriteria": "Kuku pendek/bersih, tidak memakai pewarna kuku, dan tanpa aksesori berisiko kontaminasi",
    "fixedWeight": 3,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Pembinaan higiene personal"
  },
  {
    "code": "B07",
    "dimensionCode": "B",
    "question": "Apakah penjamah mencuci tangan sebelum dan secara berkala saat mengolah pangan?",
    "fulfillmentCriteria": "Penjamah mencuci tangan dengan sabun dan air mengalir sebelum menangani pangan siap santap, setelah dari toilet, dan setelah aktivitas yang berpotensi mencemari tangan",
    "fixedWeight": 3,
    "verificationMethod": "observasi, wawancara",
    "defaultCorrectiveAction": "Sediakan sabun/air, peragakan ulang cuci tangan dan cek praktik"
  },
  {
    "code": "B08",
    "dimensionCode": "B",
    "question": "Apakah penjamah menghindari perilaku tidak higienis selama bekerja?",
    "fulfillmentCriteria": "Pekerja Tidak merokok, tidak batuk/bersin di atas makanan, tidak meludah di sembarang tempat, tidak mengunyah makanan",
    "fixedWeight": 3,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Edukasi dan pengawasan"
  },
  {
    "code": "C01",
    "dimensionCode": "C",
    "question": "Apakah bahan mentah diperiksa sebelum diterima?",
    "fulfillmentCriteria": "Kondisi baik, utuh dan tidak tampak rusak, tidak busuk, atau kedaluwarsa",
    "fixedWeight": 3,
    "verificationMethod": "Observasi penerimaan dan catatan",
    "defaultCorrectiveAction": "Tolak atau pisahkan bahan yang tidak layak dan catat pemasok"
  },
  {
    "code": "C02",
    "dimensionCode": "C",
    "question": "Apakah makanan siap saji dari pemasok luar diperiksa saat diterima?",
    "fulfillmentCriteria": "Kondisi kemasan/wadah tidak rusak, bersih, serta informasi asal pemasok jelas, dan tidak kadaluarsa",
    "fixedWeight": 3,
    "verificationMethod": "Observasi dan log pemasok",
    "defaultCorrectiveAction": "Tolak/karantina makanan tidak layak; informasikan pemasok dan catat"
  },
  {
    "code": "D01",
    "dimensionCode": "D",
    "question": "Apakah bahan mentah disimpan terpisah dari pangan siap santap?",
    "fulfillmentCriteria": "Pangan terpisah, tersusun rapi, dan tidak terlalu padat",
    "fixedWeight": 3,
    "verificationMethod": "Observasi alur dan penyimpanan",
    "defaultCorrectiveAction": "Pisahkan bahan mentah dan pangan siap santap serta sanitasi area kontak"
  },
  {
    "code": "D02",
    "dimensionCode": "D",
    "question": "Apakah bahan yang memerlukan pendinginan disimpan pada suhu yang sesuai?",
    "fulfillmentCriteria": "Bahan yang memerlukan kendali suhu ditempatkan pada fasilitas pendingin berfungsi; suhu diperiksa dan dicatat bila tersedia alat ukur.",
    "fixedWeight": 3,
    "verificationMethod": "Observasi dan pengukuran suhu",
    "defaultCorrectiveAction": "Pindahkan bahan ke penyimpanan sesuai kebutuhan; ukur dan catat suhu"
  },
  {
    "code": "D03",
    "dimensionCode": "D",
    "question": "Apakah sistem First in First Out (FIFO) atau First Expired First Out (FEFO) diterapkan?",
    "fulfillmentCriteria": "Bahan digunakan berdasarkan urutan penerimaan atau kedaluwarsa sesuai karakteristiknya",
    "fixedWeight": 1,
    "verificationMethod": "Label; stok",
    "defaultCorrectiveAction": "Berikan label tanggal dan susun ulang stok"
  },
  {
    "code": "D04",
    "dimensionCode": "D",
    "question": "Apakah bahan pangan terlindungi dari hama, debu, dan bahan kimia?",
    "fulfillmentCriteria": "Wadah bersih tertutup; bahan kimia disimpan terpisah",
    "fixedWeight": 3,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Tutup bahan dan pisahkan bahan kimia; tangani sumber cemaran"
  },
  {
    "code": "D05",
    "dimensionCode": "D",
    "question": "Apakah peralatan untuk bahan mentah dan matang dipisahkan?",
    "fulfillmentCriteria": "Alat untuk pangan mentah dan pangan matang/siap santap dibedakan atau dibersihkan dan disanitasi secara efektif sebelum berganti penggunaan.",
    "fixedWeight": 3,
    "verificationMethod": "Observasi proses",
    "defaultCorrectiveAction": "Pisahkan alat mentah-matang atau lakukan pencucian/sanitasi antarproses"
  },
  {
    "code": "D06",
    "dimensionCode": "D",
    "question": "Apakah pangan dimasak dan ditangani dengan aman untuk mencegah bahaya mikrobiologis (prosedur, kematangan, suhu yang sesuai)?",
    "fulfillmentCriteria": "Pangan dimasak hingga matang sempurna sesuai jenisnya",
    "fixedWeight": 3,
    "verificationMethod": "Observasi dan catatan proses",
    "defaultCorrectiveAction": "Perbaiki proses memasak; periksa kematangan/suhu sesuai jenis pangan"
  },
  {
    "code": "D07",
    "dimensionCode": "D",
    "question": "Apakah makanan matang disimpan dengan aman sebelum disajikan?",
    "fulfillmentCriteria": "Pangan matang disimpan dalam wadah bersih dan terlindungi dari kontaminasi (bahan kimia/vektor kontaminan)",
    "fixedWeight": 3,
    "verificationMethod": "Observasi / wawancara dan bukti sesuai kondisi",
    "defaultCorrectiveAction": "Pindahkan pangan matang ke wadah bersih tertutup dan kendalikan suhu/waktu simpan sesuai jenis pangan."
  },
  {
    "code": "E01",
    "dimensionCode": "E",
    "question": "Apakah makanan matang terlindungi dari kontaminasi ulang?",
    "fulfillmentCriteria": "Penutup/pelindung tersedia; tidak terbuka terhadap cemaran",
    "fixedWeight": 3,
    "verificationMethod": "Observasi area saji",
    "defaultCorrectiveAction": "Tutup/lindungi makanan matang dan hilangkan sumber cemaran"
  },
  {
    "code": "E02",
    "dimensionCode": "E",
    "question": "Apakah peralatan penyajian bersih, tidak menimbulkan kontaminasi, dan layak?",
    "fulfillmentCriteria": "Sendok, penjepit, dan wadah bersih, utuh, serta sesuai untuk pangan (cara pengambilan menghindari kontak tangan langsung)",
    "fixedWeight": 2,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Bersihkan/ganti alat saji; gunakan penjepit atau sendok bersih"
  },
  {
    "code": "E03",
    "dimensionCode": "E",
    "question": "Apakah waktu dan suhu makanan selama penyajian dikendalikan?",
    "fulfillmentCriteria": "Waktu dan suhu pangan siap santap dikendalikan sesuai jenis pangan; tersedia praktik pencatatan atau pengawasan; (makanan yg mudah rusak harus dikonsumsi 4 jam setelah matang, matang panas >60C, matang dingin <5C, segar <5C/coollbox)",
    "fixedWeight": 3,
    "verificationMethod": "Observasi dan wawancara",
    "defaultCorrectiveAction": "Perbaiki pengendalian waktu/suhu dan evaluasi kelayakan makanan"
  },
  {
    "code": "E04",
    "dimensionCode": "E",
    "question": "Apakah penanganan uang dan makanan dilakukan dengan cara yang aman untuk mencegah kontaminasi?",
    "fulfillmentCriteria": "Penjamah tidak menyentuh langsung pangan siap santap setelah menangani uang tanpa cuci tangan terlebih dahulu",
    "fixedWeight": 3,
    "verificationMethod": "Observasi dan wawancara",
    "defaultCorrectiveAction": "Pisahkan petugas transaksi dan penyajian atau wajibkan cuci tangan sebelum kembali menangani pangan."
  },
  {
    "code": "F01",
    "dimensionCode": "F",
    "question": "Apakah peralatan untuk pengolahan makanan bersih, dikeringkan, dan disimpan secara higienis?",
    "fulfillmentCriteria": "Peralatan dibersihkan dan dikeringkan sebelum/setelah dipakai. Serta memastikan pengering bersih dan selalu diganti",
    "fixedWeight": 2,
    "verificationMethod": "Observasi",
    "defaultCorrectiveAction": "Bersihkan dan sanitasi alat/permukaan sebelum digunakan"
  },
  {
    "code": "F04",
    "dimensionCode": "F",
    "question": "Apakah peralatan pembersih digunakan serta disimpan dengan aman?",
    "fulfillmentCriteria": "Peralatan digunakan dengan aman, tidak menyebabkan kontaminasi silang (tidak pakai kemoceng)",
    "fixedWeight": 1,
    "verificationMethod": "Observasi; wawancara",
    "defaultCorrectiveAction": "Perbaiki penggunaan/penyimpanan"
  },
  {
    "code": "G01",
    "dimensionCode": "G",
    "question": "Apakah tersedia pilihan makanan yang mendukung gizi seimbang?",
    "fulfillmentCriteria": "Ada pilihan menu yang mendukung keberagaman kelompok pangan (misalnya lauk, sayur/buah sesuai menu yang tersedia); nilai berdasarkan menu aktual pada saat observasi",
    "fixedWeight": 1,
    "verificationMethod": "Observasi menu",
    "defaultCorrectiveAction": "Tambahkan alternatif menu seimbang yang terjangkau"
  },
  {
    "code": "G02",
    "dimensionCode": "G",
    "question": "Apakah ada upaya mengurangi pilihan pangan tinggi gula, garam, dan lemak?",
    "fulfillmentCriteria": "Terdapat upaya nyata menyediakan pilihan lebih rendah gula/garam/lemak atau informasi/pengaturan penyajian berupa menu, resep, atau informasi terkait pemilihan makanan sehat melalui label/poster/dst)",
    "fixedWeight": 1,
    "verificationMethod": "Observasi menu dan wawancara",
    "defaultCorrectiveAction": "Sediakan pilihan lebih rendah gula, garam, atau lemak"
  },
  {
    "code": "G03",
    "dimensionCode": "G",
    "question": "Apakah makanan dan minuman yang dijual terjamin kehalalannya?",
    "fulfillmentCriteria": "Bahan pangan berasal dari sumber yang jelas dan terjamin kehalalannya, serta produk memiliki bukti halal sesuai ketentuan yang berlaku",
    "fixedWeight": 3,
    "verificationMethod": "Wawancara",
    "defaultCorrectiveAction": "Telusuri asal bahan dan dokumen halal yang relevan"
  },
  {
    "code": "H01",
    "dimensionCode": "H",
    "question": "Apakah terdapat penanggung jawab higiene dan sanitasi kantin (kebersihan dan keamanan)?",
    "fulfillmentCriteria": "Ada PIC yang diketahui petugas",
    "fixedWeight": 1,
    "verificationMethod": "Wawancara dan dokumen",
    "defaultCorrectiveAction": "Tetapkan PIC higiene sanitasi secara tertulis"
  },
  {
    "code": "H02",
    "dimensionCode": "H",
    "question": "Apakah pengelola dan penjamah makanan mendapat pembekalan atau penyuluhan keamanan pangan?",
    "fulfillmentCriteria": "Terdapat bukti pelatihan atau penyuluhan higiene sanitasi makanan",
    "fixedWeight": 1,
    "verificationMethod": "Wawancara dan catatan",
    "defaultCorrectiveAction": "Lakukan orientasi/pelatihan dan catat keikutsertaan"
  },
  {
    "code": "H03",
    "dimensionCode": "H",
    "question": "Apakah self-assessment dilaksanakan sesuai jadwal?",
    "fulfillmentCriteria": "Ada jadwal self-assessment dan bukti pelaksanaan sesuai periode yang telah berjalan; pada baseline tanpa jadwal sebelumnya, catat sebagai belum diperiksa dengan alasan.",
    "fixedWeight": 1,
    "verificationMethod": "Dokumen",
    "defaultCorrectiveAction": "Atur jadwal dan pengingat"
  },
  {
    "code": "H04",
    "dimensionCode": "H",
    "question": "Apakah hasil pemeriksaan didokumentasikan secara lengkap?",
    "fulfillmentCriteria": "Form hasil pemeriksaan memuat tanggal, hasil tiap indikator, bukti/temuan, serta identitas pemeriksa; kelengkapan diperiksa dari dokumen yang tersedia.",
    "fixedWeight": 1,
    "verificationMethod": "Dokumen",
    "defaultCorrectiveAction": "Lengkapi pencatatan"
  },
  {
    "code": "H05",
    "dimensionCode": "H",
    "question": "Apakah ketidaksesuaian ditindaklanjuti dan diverifikasi?",
    "fulfillmentCriteria": "Temuan tidak sesuai memiliki tindakan, PIC, tenggat, dan catatan verifikasi penyelesaian; bila belum pernah ada temuan, periksa mekanisme tindak lanjut dan beri catatan.",
    "fixedWeight": 2,
    "verificationMethod": "Dokumen dan Observasi",
    "defaultCorrectiveAction": "Buat rencana dan verifikasi"
  },
  {
    "code": "H06",
    "dimensionCode": "H",
    "question": "Apakah hasil monitoring ditinjau untuk perbaikan berkelanjutan?",
    "fulfillmentCriteria": "Hasil monitoring dibahas/ditinjau dan terdapat keputusan perbaikan terdokumentasi; pada siklus awal tanpa riwayat monitoring, gunakan belum diperiksa.",
    "fixedWeight": 1,
    "verificationMethod": "Notulen, dashboard, wawancara",
    "defaultCorrectiveAction": "Jadwalkan evaluasi"
  }
];
