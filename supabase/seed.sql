-- ============================================================================
-- SEED DATA: STANDAR KHAS v1.0 (EXACT MATCH FROM UPLOADED EXCEL FORM)
-- 8 DIMENSI SETARA, 44 INDIKATOR, TOTAL BOBOT 94
-- ============================================================================

with ver as (
  insert into public.standard_versions (version_code, title, description, effective_date, status, total_dimensions, total_indicators, total_fixed_weight, published_at)
  values (
    'KHAS-v1.0',
    'Instrumen Self-Assessment Otomatis - Kantin Sehat, Aman, dan Halal (KHAS) v1.0',
    'Instrumen baku sesuai file Excel resmi: 8 dimensi setara, 44 indikator, total bobot tetap 94.',
    '2026-01-01',
    'active',
    8, 44, 94,
    now()
  )
  on conflict (version_code) do update set title = excluded.title
  returning id
)
insert into public.master_dimensions (standard_version_id, code, name, indicator_count, total_weight, sort_order)
select ver.id, d.code, d.name, d.indicator_count, d.total_weight, d.sort_order
from ver cross join (values
  ('A', 'Sarana dan sanitasi lingkungan', 12, 24, 1),
  ('B', 'Higiene dan kesehatan penjamah', 8, 19, 2),
  ('C', 'Bahan dan Pemasok', 2, 6, 3),
  ('D', 'Penyimpanan dan Pengelolaan', 7, 19, 4),
  ('E', 'Penyajian', 4, 11, 5),
  ('F', 'Pencucian, pembersihan, limbah', 2, 3, 6),
  ('G', 'Menu sehat dan halal', 3, 5, 7),
  ('H', 'Pengelolaan', 6, 7, 8)
) as d(code, name, indicator_count, total_weight, sort_order)
on conflict (standard_version_id, code) do nothing;

-- Insert 44 Indikator PATEN (Verbatim dari Form Assessment.xlsx)
with ver as (select id from public.standard_versions where version_code = 'KHAS-v1.0'),
dims as (select id, code from public.master_dimensions where standard_version_id = (select id from ver))
insert into public.master_indicators (
  standard_version_id, dimension_id, code, question, fulfillment_criteria,
  fixed_weight, verification_method, default_corrective_action, sort_order
)
select ver.id, dims.id, ind.code, ind.question, ind.fulfillment_criteria,
       ind.fixed_weight, ind.verification_method, ind.default_corrective_action, ind.sort_order
from ver
join (values
  ('A', 'A01', 'Apakah letak bangunan kantin terletak jauh dari sumber pencemaran?', 'kantin jauh dari TPS, TPA, IPAL, peternakan, area rawan banjir, dan area rawan hama.', 2, 'Observasi', 'Amankan pangan dan lakukan pengendalian hama serta pembersihan', 1),
  ('A', 'A02', 'Apakah area kantin bebas dari tanda infestasi hama?', 'Tidak ada kotoran/sarang/aktivitas hama; ada pengendaliannya', 3, 'Observasi', 'Singkirkan sumber makanan/sarang hama, tutup akses masuk, lakukan pengendalian dan catat hasil pemeriksaan ulang.', 2),
  ('A', 'A03', 'Apakah lantai, dinding, dan area dapur terawat dan mudah dibersihkan?', 'Lantai dan dinding area kerja tampak bersih dan tidak lembab (tidak ada kerusakan, permukaan lantai rata dan tidak licin, dinding tidak mengelupas dan tidak retak)', 2, 'Observasi', 'Bersihkan dan perbaiki bagian dapur yang rusak', 3),
  ('A', 'A04', 'Apakah ventilasi di area kerja memadai?', 'Terdapat ventilasi udara alami/buatan dan berfungsi dengan baik (tidak ada penumpukan asap) dan terawat', 1, 'Observasi', 'Perbaiki ventilasi, dan pembuangan asap', 4),
  ('A', 'A05', 'Apakah pencahayaan di area kerja memadai?', 'Pencahayaan cukup memadai untuk bekerja (memungkinkan bahan, alat, permukaan kerja terlihat jelas) dan ada pelindungnya supaya tetap aman jika pecah/jatuh.', 1, 'Observasi', 'Perbaiki atau tambah pencahayaan; lindungi lampu di area pengolahan dan pastikan aman dari pecahan.', 5),
  ('A', 'A06', 'Apakah tersedia fasilitas toilet yang memenuhi persyaratan?', 'Toilet tersedia, mudah diakses, berfungsi, dan bersih', 2, 'Observasi', 'Bersihkan dan perbaiki toilet; pastikan air, sarana pembersih, dan akses berfungsi.', 6),
  ('A', 'A07', 'Apakah tersedia fasilitas cuci tangan yang berfungsi dan sesuai standar?', 'Terdapat fasilitas cuci tangan dengan Air mengalir, sabun cuci tangan, sarana pengeringan tangan', 3, 'Observasi', 'Sediakan air mengalir, sabun, dan pengeringan higienis', 7),
  ('A', 'A08', 'Apakah pencucian bahan pangan dan peralatan dilakukan dengan cara yang aman untuk mencegah kontaminasi silang?', 'Fasilitas/urutan pencucian tidak mencemari bahan siap santap (air mengalir, air tidak bersumber dari kamar mandi, sungai, dll)', 3, 'Observasi', 'Pisahkan area/urutan pencucian dan sanitasi peralatan', 8),
  ('A', 'A09', 'Apakah air yang digunakan untuk pengolahan pangan berasal dari sumber yang aman/memenuhi persyaratan?', 'Air bersih tersedia, cukup, dan memenuhi kualitas air (uji air)', 3, 'Observasi; dokumen uji air', 'Pastikan pasokan air aman; minta pemeriksaan mutu bila bukti belum ada', 9),
  ('A', 'A10', 'Apakah terdapat tempat sampah yang dikelola secara higienis?', 'Tempat sampah tertutup, mudah dibersihkan, dilapisi dengan plastik, dan terpilah  (sampah organik dan anorganik), dan dibuang secara teratur', 2, 'Observasi dan wawancara', 'Sediakan wadah sampah sesuai dan jauhkan dari pangan', 10),
  ('A', 'A11', 'Apakah tersedia APAR yang memenuhi persyaratan?', 'APAR tersedia, tidak kadaluarsa, mudah dijangkau disertai dengan petunjuk penggunaan yang jelas', 1, 'Observasi / wawancara dan bukti sesuai kondisi', 'Sediakan/perbaiki APAR sesuai potensi bahaya, pastikan akses dan masa pemeriksaan; koordinasikan dengan unit K3.', 11),
  ('A', 'A12', 'Apakah tersedia perlengkapan P3K dan Obat-Obatan yang tidak kadaluarsa?', 'Kotak P3K tersedia, lengkap isi, dan tidak kadaluarsa', 1, 'Observasi / wawancara dan bukti sesuai kondisi', 'Lengkapi kotak P3K, periksa masa berlaku isi, tetapkan penanggung jawab pemeriksaan.', 12),
  ('B', 'B01', 'Apakah penjamah makanan dalam kondisi sehat?', 'Personil dalam keadaan sehat dan tidak memiliki gejala penyakit berisiko dan berpotensi menularkan penyakit, serta telah melakukan pemeriksaan kesehatan minimal 1x dalam setahun', 3, 'Wawancara', 'Hentikan sementara penanganan pangan oleh pekerja bergejala; arahkan pemeriksaan dan pengaturan tugas sesuai kondisi.', 13),
  ('B', 'B02', 'Apakah pakaian kerja dan celemek bersih dan sesuai dengan pekerjaan?', 'Pakaian/celemek bersih dan dipakai di area kerja', 2, 'Observasi', 'Ganti/cuci pakaian kerja atau celemek sebelum menangani pangan', 14),
  ('B', 'B03', 'Apakah penjamah makanan menggunakan masker selama mengolah pangan?', 'tersedia masker dan dipakai saat bekerja', 2, 'Observasi', 'Sediakan masker sesuai tugas dan pastikan penggunaan yang benar saat diperlukan; lakukan pembinaan.', 15),
  ('B', 'B04', 'Apakah rambut penjamah terlindungi selama mengolah pangan?', 'Penutup kepala digunakan dengan benar', 2, 'Observasi', 'Sediakan dan gunakan penutup rambut secara benar', 16),
  ('B', 'B05', 'Apakah tersedia sarana penyimpanan dan pemeliharaan APD bagi penjamah makanan?', 'Tersedia tempat penyimpanan APD yang bersih dan kering', 1, 'Observasi Portable APD Station', 'Lengkapi, tata, dan bersihkan Portable APD Station', 17),
  ('B', 'B06', 'Apakah kuku dan tangan penjamah terjaga kebersihannya?', 'Kuku pendek/bersih, tidak memakai pewarna kuku, dan tanpa aksesori berisiko kontaminasi', 3, 'Observasi', 'Pembinaan higiene personal', 18),
  ('B', 'B07', 'Apakah penjamah mencuci tangan sebelum dan secara berkala saat mengolah pangan?', 'Penjamah mencuci tangan dengan sabun dan air mengalir sebelum menangani pangan siap santap, setelah dari toilet, dan setelah aktivitas yang berpotensi mencemari tangan', 3, 'observasi, wawancara', 'Sediakan sabun/air, peragakan ulang cuci tangan dan cek praktik', 19),
  ('B', 'B08', 'Apakah penjamah menghindari perilaku tidak higienis selama bekerja?', 'Pekerja Tidak merokok, tidak batuk/bersin di atas makanan, tidak meludah di sembarang tempat, tidak mengunyah makanan', 3, 'Observasi', 'Edukasi dan pengawasan', 20),
  ('C', 'C01', 'Apakah bahan mentah diperiksa sebelum diterima?', 'Kondisi baik, utuh dan tidak tampak rusak, tidak busuk, atau kedaluwarsa', 3, 'Observasi penerimaan dan catatan', 'Tolak atau pisahkan bahan yang tidak layak dan catat pemasok', 21),
  ('C', 'C02', 'Apakah makanan siap saji dari pemasok luar diperiksa saat diterima?', 'Kondisi kemasan/wadah tidak rusak, bersih, serta informasi asal pemasok jelas, dan tidak kadaluarsa', 3, 'Observasi dan log pemasok', 'Tolak/karantina makanan tidak layak; informasikan pemasok dan catat', 22),
  ('D', 'D01', 'Apakah bahan mentah disimpan terpisah dari pangan siap santap?', 'Pangan terpisah, tersusun rapi, dan tidak terlalu padat', 3, 'Observasi alur dan penyimpanan', 'Pisahkan bahan mentah dan pangan siap santap serta sanitasi area kontak', 23),
  ('D', 'D02', 'Apakah bahan yang memerlukan pendinginan disimpan pada suhu yang sesuai?', 'Bahan yang memerlukan kendali suhu ditempatkan pada fasilitas pendingin berfungsi; suhu diperiksa dan dicatat bila tersedia alat ukur.', 3, 'Observasi dan pengukuran suhu', 'Pindahkan bahan ke penyimpanan sesuai kebutuhan; ukur dan catat suhu', 24),
  ('D', 'D03', 'Apakah sistem First in First Out (FIFO) atau First Expired First Out (FEFO) diterapkan?', 'Bahan digunakan berdasarkan urutan penerimaan atau kedaluwarsa sesuai karakteristiknya', 1, 'Label; stok', 'Berikan label tanggal dan susun ulang stok', 25),
  ('D', 'D04', 'Apakah bahan pangan terlindungi dari hama, debu, dan bahan kimia?', 'Wadah bersih tertutup; bahan kimia disimpan terpisah', 3, 'Observasi', 'Tutup bahan dan pisahkan bahan kimia; tangani sumber cemaran', 26),
  ('D', 'D05', 'Apakah peralatan untuk bahan mentah dan matang dipisahkan?', 'Alat untuk pangan mentah dan pangan matang/siap santap dibedakan atau dibersihkan dan disanitasi secara efektif sebelum berganti penggunaan.', 3, 'Observasi proses', 'Pisahkan alat mentah-matang atau lakukan pencucian/sanitasi antarproses', 27),
  ('D', 'D06', 'Apakah pangan dimasak dan ditangani dengan aman untuk mencegah bahaya mikrobiologis (prosedur, kematangan, suhu yang sesuai)?', 'Pangan dimasak hingga matang sempurna sesuai jenisnya', 3, 'Observasi dan catatan proses', 'Perbaiki proses memasak; periksa kematangan/suhu sesuai jenis pangan', 28),
  ('D', 'D07', 'Apakah makanan matang disimpan dengan aman sebelum disajikan?', 'Pangan matang disimpan dalam wadah bersih dan terlindungi dari kontaminasi (bahan kimia/vektor kontaminan)', 3, 'Observasi / wawancara dan bukti sesuai kondisi', 'Pindahkan pangan matang ke wadah bersih tertutup dan kendalikan suhu/waktu simpan sesuai jenis pangan.', 29),
  ('E', 'E01', 'Apakah makanan matang terlindungi dari kontaminasi ulang?', 'Penutup/pelindung tersedia; tidak terbuka terhadap cemaran', 3, 'Observasi area saji', 'Tutup/lindungi makanan matang dan hilangkan sumber cemaran', 30),
  ('E', 'E02', 'Apakah peralatan penyajian bersih, tidak menimbulkan kontaminasi, dan layak?', 'Sendok, penjepit, dan wadah bersih, utuh, serta sesuai untuk pangan (cara pengambilan menghindari kontak tangan langsung)', 2, 'Observasi', 'Bersihkan/ganti alat saji; gunakan penjepit atau sendok bersih', 31),
  ('E', 'E03', 'Apakah waktu dan suhu makanan selama penyajian dikendalikan?', 'Waktu dan suhu pangan siap santap dikendalikan sesuai jenis pangan; tersedia praktik pencatatan atau pengawasan; (makanan yg mudah rusak harus dikonsumsi 4 jam setelah matang, matang panas >60C, matang dingin <5C, segar <5C/coollbox)', 3, 'Observasi dan wawancara', 'Perbaiki pengendalian waktu/suhu dan evaluasi kelayakan makanan', 32),
  ('E', 'E04', 'Apakah penanganan uang dan makanan dilakukan dengan cara yang aman untuk mencegah kontaminasi?', 'Penjamah tidak menyentuh langsung pangan siap santap setelah menangani uang tanpa cuci tangan terlebih dahulu', 3, 'Observasi dan wawancara', 'Pisahkan petugas transaksi dan penyajian atau wajibkan cuci tangan sebelum kembali menangani pangan.', 33),
  ('F', 'F01', 'Apakah peralatan untuk pengolahan makanan bersih, dikeringkan, dan disimpan secara higienis?', 'Peralatan dibersihkan dan dikeringkan sebelum/setelah dipakai. Serta memastikan pengering bersih dan selalu diganti', 2, 'Observasi', 'Bersihkan dan sanitasi alat/permukaan sebelum digunakan', 34),
  ('F', 'F04', 'Apakah peralatan pembersih digunakan serta disimpan dengan aman?', 'Peralatan digunakan dengan aman, tidak menyebabkan kontaminasi silang (tidak pakai kemoceng)', 1, 'Observasi; wawancara', 'Perbaiki penggunaan/penyimpanan', 35),
  ('G', 'G01', 'Apakah tersedia pilihan makanan yang mendukung gizi seimbang?', 'Ada pilihan menu yang mendukung keberagaman kelompok pangan (misalnya lauk, sayur/buah sesuai menu yang tersedia); nilai berdasarkan menu aktual pada saat observasi', 1, 'Observasi menu', 'Tambahkan alternatif menu seimbang yang terjangkau', 36),
  ('G', 'G02', 'Apakah ada upaya mengurangi pilihan pangan tinggi gula, garam, dan lemak?', 'Terdapat upaya nyata menyediakan pilihan lebih rendah gula/garam/lemak atau informasi/pengaturan penyajian berupa menu, resep, atau informasi terkait pemilihan makanan sehat melalui label/poster/dst)', 1, 'Observasi menu dan wawancara', 'Sediakan pilihan lebih rendah gula, garam, atau lemak', 37),
  ('G', 'G03', 'Apakah makanan dan minuman yang dijual terjamin kehalalannya?', 'Bahan pangan berasal dari sumber yang jelas dan terjamin kehalalannya, serta produk memiliki bukti halal sesuai ketentuan yang berlaku', 3, 'Wawancara', 'Telusuri asal bahan dan dokumen halal yang relevan', 38),
  ('H', 'H01', 'Apakah terdapat penanggung jawab higiene dan sanitasi kantin (kebersihan dan keamanan)?', 'Ada PIC yang diketahui petugas', 1, 'Wawancara dan dokumen', 'Tetapkan PIC higiene sanitasi secara tertulis', 39),
  ('H', 'H02', 'Apakah pengelola dan penjamah makanan mendapat pembekalan atau penyuluhan keamanan pangan?', 'Terdapat bukti pelatihan atau penyuluhan higiene sanitasi makanan', 1, 'Wawancara dan catatan', 'Lakukan orientasi/pelatihan dan catat keikutsertaan', 40),
  ('H', 'H03', 'Apakah self-assessment dilaksanakan sesuai jadwal?', 'Ada jadwal self-assessment dan bukti pelaksanaan sesuai periode yang telah berjalan; pada baseline tanpa jadwal sebelumnya, catat sebagai belum diperiksa dengan alasan.', 1, 'Dokumen', 'Atur jadwal dan pengingat', 41),
  ('H', 'H04', 'Apakah hasil pemeriksaan didokumentasikan secara lengkap?', 'Form hasil pemeriksaan memuat tanggal, hasil tiap indikator, bukti/temuan, serta identitas pemeriksa; kelengkapan diperiksa dari dokumen yang tersedia.', 1, 'Dokumen', 'Lengkapi pencatatan', 42),
  ('H', 'H05', 'Apakah ketidaksesuaian ditindaklanjuti dan diverifikasi?', 'Temuan tidak sesuai memiliki tindakan, PIC, tenggat, dan catatan verifikasi penyelesaian; bila belum pernah ada temuan, periksa mekanisme tindak lanjut dan beri catatan.', 2, 'Dokumen dan Observasi', 'Buat rencana dan verifikasi', 43),
  ('H', 'H06', 'Apakah hasil monitoring ditinjau untuk perbaikan berkelanjutan?', 'Hasil monitoring dibahas/ditinjau dan terdapat keputusan perbaikan terdokumentasi; pada siklus awal tanpa riwayat monitoring, gunakan belum diperiksa.', 1, 'Notulen, dashboard, wawancara', 'Jadwalkan evaluasi', 44)
) as ind(dim_code, code, question, fulfillment_criteria, fixed_weight, verification_method, default_corrective_action, sort_order) on true
join dims on dims.code = ind.dim_code
on conflict (standard_version_id, code) do nothing;

-- Contoh Lokasi Kantin
insert into public.locations (code, name, address, city, manager_name)
values
  ('KNT-01', 'Kantin Sehat Utama Gedung A', 'Area Kantin Gedung A', 'Ponorogo', 'Siti Aminah'),
  ('KNT-02', 'Kantin Barokah Fakultas/Unit B', 'Area Kantin Unit B', 'Ponorogo', 'Budi Santoso'),
  ('KNT-03', 'Pujasera Halal Asrama', 'Area Asrama', 'Ponorogo', 'Rahmawati')
on conflict (code) do nothing;
