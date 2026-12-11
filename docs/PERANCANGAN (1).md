# PERANCANGAN RUANGUTBK

Dokumen ini merangkum rancangan navigasi dan model data konseptual
**RuangUTBK**, yaitu platform pembelajaran dan persiapan UTBK-SNBT.

> **Catatan status rancangan:** Daftar menu Admin dan navbar publik
> mengikuti halaman yang telah dibuat. Navigasi Siswa dirangkum dari
> fitur yang telah dirancang. ERD di bawah merupakan ERD
> konseptual/logis untuk menggambarkan hubungan antarmodul. Nama tabel
> atau kolom yang belum dipastikan melalui skema Supabase ditandai
> sebagai rancangan dan perlu dicocokkan kembali dengan database aktual
> sebelum migrasi atau implementasi relasi.

------------------------------------------------------------------------

## 1. Aktor Sistem

  -----------------------------------------------------------------------
  Aktor                               Hak akses dan aktivitas utama
  ----------------------------------- -----------------------------------
  Pengunjung                          Melihat halaman publik RuangUTBK,
                                      profil pengajar, informasi fitur,
                                      serta melakukan pendaftaran atau
                                      login.

  Siswa                               Mengakses dashboard siswa, materi
                                      pembelajaran, submateri, latihan
                                      soal, paket tryout, dan
                                      perkembangan belajar.

  Admin                               Mengelola data pengajar, siswa,
                                      materi, bank soal, paket tryout,
                                      serta melihat laporan platform.
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 2. Hirarki Menu / Navigasi

### 2.1 Navbar Publik --- `index.html`

``` mermaid
flowchart TD
    A["RuangUTBK - Halaman Utama"]
    A --> B["Beranda"]
    A --> C["Tentang"]
    A --> D["Fitur"]
    A --> E["Pengajar"]
    A --> F["Masuk"]
    A --> G["Daftar"]

    F --> H["Login Siswa"]
    G --> I["Registrasi Siswa"]
```

Keterangan: - **Beranda** mengarah ke bagian hero halaman utama. -
**Tentang** menjelaskan platform RuangUTBK. - **Fitur** menampilkan
fitur utama platform. - **Pengajar** menampilkan profil pengajar yang
diambil dari tabel `instructors`. - **Masuk** mengarah ke halaman login
siswa. - **Daftar** mengarah ke halaman registrasi siswa. - Akses Login
Admin tersedia pada bagian footer.

### 2.2 Navigasi Admin

Halaman admin menggunakan sidebar dengan menu utama berikut.

``` mermaid
flowchart TD
    A["Admin"]
    A --> B["Dashboard"]
    A --> C["Kelola Materi"]
    A --> D["Data Pengajar"]
    A --> E["Data Siswa"]
    A --> F["Bank Soal"]
    A --> G["Paket Tryout"]
    A --> H["Laporan"]
    A --> I["Kembali ke Website"]

    C --> C1["Daftar Materi"]
    C --> C2["Tambah Materi"]
    C --> C3["Edit Materi"]
    C --> C4["Kelola Submateri"]

    D --> D1["Daftar Pengajar"]
    D --> D2["Tambah Pengajar"]
    D --> D3["Edit Pengajar"]
    D --> D4["Hapus Pengajar"]

    E --> E1["Daftar Siswa"]
    E --> E2["Detail Data Siswa"]

    F --> F1["Daftar Soal"]
    F --> F2["Tambah Soal"]
    F --> F3["Edit Soal"]
    F --> F4["Kelola Pilihan Jawaban"]
    F --> F5["Atur Kunci Jawaban"]

    G --> G1["Daftar Paket Tryout"]
    G --> G2["Tambah Paket"]
    G --> G3["Edit Paket"]
    G --> G4["Kelola Soal Paket"]
    G --> G5["Hapus Paket"]

    H --> H1["Ringkasan Aktivitas"]
    H --> H2["Hasil Latihan / Tryout"]
```

Rincian fungsi: 1. **Dashboard** --- ringkasan informasi dan aktivitas
platform. 2. **Kelola Materi** --- mengelola materi, kelas/topik, dan
submateri. Materi yang berstatus aktif ditampilkan kepada siswa. 3.
**Data Pengajar** --- mengelola profil pengajar, termasuk nama, foto,
pendidikan, bidang keahlian, pengalaman, dan deskripsi. Data yang
tersedia ditampilkan pada halaman utama. 4. **Data Siswa** --- melihat
dan mengelola data siswa yang terdaftar. 5. **Bank Soal** --- mengelola
soal, pilihan jawaban, dan kunci jawaban. 6. **Paket Tryout** ---
menyusun paket tryout dan menentukan soal yang termasuk di dalam paket.
7. **Laporan** --- melihat ringkasan aktivitas serta hasil pengerjaan
siswa. 8. **Kembali ke Website** --- kembali ke halaman publik.

### 2.3 Navigasi Siswa

``` mermaid
flowchart TD
    A["Siswa"]
    A --> B["Dashboard Siswa"]
    A --> C["Materi Belajar"]
    A --> D["Latihan Soal"]
    A --> E["Paket Tryout"]
    A --> F["Progres Belajar"]
    A --> G["Profil / Akun"]
    A --> H["Keluar"]

    C --> C1["Daftar Kelas / Materi"]
    C1 --> C2["Detail Materi"]
    C2 --> C3["Submateri"]
    C3 --> C4["Tandai Selesai"]

    D --> D1["Pilih Subtes"]
    D1 --> D2["Kerjakan Soal"]
    D2 --> D3["Hasil Latihan"]

    E --> E1["Daftar Paket Tryout Aktif"]
    E1 --> E2["Petunjuk Tryout"]
    E2 --> E3["Kerjakan Tryout"]
    E3 --> E4["Hasil Tryout"]

    F --> F1["Riwayat Pengerjaan"]
    F --> F2["Ringkasan Nilai"]
    F --> F3["Status Penyelesaian Materi"]
```

Keterangan: - Dashboard menjadi halaman ringkasan aktivitas siswa. -
Materi Belajar menyediakan materi dan submateri yang aktif. - Latihan
Soal menyediakan pengerjaan soal berdasarkan kelompok subtes. - Paket
Tryout menyediakan simulasi pengerjaan dengan batas waktu. - Progres
Belajar merangkum penyelesaian materi dan hasil pengerjaan. - Nama menu
dapat disesuaikan dengan label yang digunakan pada implementasi
antarmuka siswa.

------------------------------------------------------------------------

## 3. Rancangan ERD (Entity Relationship Diagram)

### 3.1 ERD Konseptual

ERD berikut menggambarkan entitas utama yang dibutuhkan agar alur
pengelolaan materi, pengajar, soal, tryout, dan aktivitas siswa dapat
saling terhubung.

``` mermaid
erDiagram
    STUDENTS {
        uuid id PK
        string name
        string email
        datetime created_at
    }

    INSTRUCTORS {
        uuid id PK
        string name
        string email
        string photo_url
        string university
        string major
        string degree
        string subject
        string experience
        text description
        datetime created_at
    }

    COURSES {
        uuid id PK
        string name
        string category
        string status
        uuid instructor_id FK
    }

    LESSONS {
        uuid id PK
        uuid course_id FK
        string title
        text content
        string status
    }

    LESSON_COMPLETIONS {
        uuid id PK
        uuid student_id FK
        uuid lesson_id FK
        datetime completed_at
    }

    QUESTIONS {
        uuid id PK
        string subject
        text question_text
        string question_type
        string explanation
    }

    ANSWER_OPTIONS {
        uuid id PK
        uuid question_id FK
        string option_label
        text option_text
        boolean is_correct
    }

    TRYOUT_PACKAGES {
        uuid id PK
        string title
        text description
        integer duration
        string status
        datetime created_at
    }

    TRYOUT_PACKAGE_QUESTIONS {
        uuid id PK
        uuid package_id FK
        uuid question_id FK
        integer question_order
    }

    TRYOUT_ATTEMPTS {
        uuid id PK
        uuid student_id FK
        uuid package_id FK
        datetime started_at
        datetime completed_at
        decimal score
        string status
    }

    STUDENT_ANSWERS {
        uuid id PK
        uuid attempt_id FK
        uuid question_id FK
        uuid selected_option_id FK
        boolean is_correct
    }

    STUDENTS ||--o{ LESSON_COMPLETIONS : menyelesaikan
    LESSONS ||--o{ LESSON_COMPLETIONS : memiliki_status

    INSTRUCTORS o|--o{ COURSES : mengajar
    COURSES ||--o{ LESSONS : memiliki

    QUESTIONS ||--o{ ANSWER_OPTIONS : memiliki

    TRYOUT_PACKAGES ||--o{ TRYOUT_PACKAGE_QUESTIONS : berisi
    QUESTIONS ||--o{ TRYOUT_PACKAGE_QUESTIONS : digunakan_dalam

    STUDENTS ||--o{ TRYOUT_ATTEMPTS : mengikuti
    TRYOUT_PACKAGES ||--o{ TRYOUT_ATTEMPTS : dikerjakan

    TRYOUT_ATTEMPTS ||--o{ STUDENT_ANSWERS : menghasilkan
    QUESTIONS ||--o{ STUDENT_ANSWERS : dijawab
    ANSWER_OPTIONS o|--o{ STUDENT_ANSWERS : dipilih
```

### 3.2 Penjelasan Entitas

  -----------------------------------------------------------------------
  Entitas                             Fungsi
  ----------------------------------- -----------------------------------
  `students`                          Menyimpan identitas akun siswa.

  `instructors`                       Menyimpan profil pengajar yang
                                      dikelola admin dan ditampilkan pada
                                      halaman publik.

  `courses`                           Menyimpan kelompok materi atau
                                      kelas pembelajaran.

  `lessons`                           Menyimpan materi/submateri yang
                                      menjadi bagian dari suatu kelas.

  `lesson_completions`                Mencatat submateri yang telah
                                      diselesaikan siswa beserta waktu
                                      penyelesaiannya.

  `questions`                         Menyimpan bank soal berdasarkan
                                      kelompok subtes atau kategori.

  `answer_options`                    Menyimpan pilihan jawaban untuk
                                      setiap soal serta penanda jawaban
                                      benar.

  `tryout_packages`                   Menyimpan informasi paket tryout,
                                      seperti judul, deskripsi, durasi,
                                      dan status.

  `tryout_package_questions`          Tabel penghubung many-to-many
                                      antara paket tryout dan bank soal.

  `tryout_attempts`                   Mencatat percobaan pengerjaan paket
                                      tryout oleh siswa, termasuk waktu
                                      dan nilai.

  `student_answers`                   Menyimpan jawaban siswa untuk
                                      setiap soal dalam suatu percobaan
                                      tryout.
  -----------------------------------------------------------------------

### 3.3 Relasi Utama

1.  **Pengajar --- Materi/Kelas:** satu pengajar dapat dikaitkan dengan
    beberapa kelas/materi. Penetapan relasi ini perlu disesuaikan jika
    skema aktual belum menyimpan `instructor_id` pada tabel materi.
2.  **Kelas --- Submateri:** satu kelas memiliki banyak submateri.
3.  **Siswa --- Penyelesaian Materi:** satu siswa dapat menyelesaikan
    banyak submateri. Relasi ini dicatat melalui tabel
    `lesson_completions`.
4.  **Soal --- Pilihan Jawaban:** satu soal dapat memiliki beberapa
    pilihan jawaban.
5.  **Paket Tryout --- Soal:** satu paket berisi banyak soal dan satu
    soal dapat digunakan pada beberapa paket. Karena itu diperlukan
    tabel penghubung `tryout_package_questions`.
6.  **Siswa --- Percobaan Tryout:** satu siswa dapat mengikuti banyak
    percobaan tryout.
7.  **Percobaan Tryout --- Jawaban Siswa:** satu percobaan memiliki
    banyak jawaban siswa, masing-masing terkait dengan soal yang
    dikerjakan.

------------------------------------------------------------------------

## 4. Catatan Implementasi dan Validasi Database

Beberapa informasi struktur database telah terlihat dalam proses
pengembangan, tetapi tidak seluruh skema dan foreign key telah
dikonfirmasi dalam dokumen ini.

-   Tabel `instructors` telah digunakan untuk menyimpan profil pengajar.
    Kolom yang pernah diperiksa meliputi `id`, `name`, `email`,
    `created_at`, `photo_url`, `university`, `major`, `degree`,
    `subject`, `experience`, dan `description`.
-   Tabel `lessons` pernah diperiksa dan memiliki kolom `id`,
    `student_id`, `lesson_id`, dan `completed_at` pada konteks
    pencatatan penyelesaian materi. Jika nama tabel aktual berbeda atau
    kolom tersebut berada di tabel progres, sesuaikan ERD dengan skema
    Supabase yang sebenarnya.
-   Data materi dan submateri telah dikelola berdasarkan kelas/topik
    serta status aktif/draft.
-   Bank soal telah dirancang dengan soal, pilihan jawaban, dan kunci
    jawaban.
-   Paket tryout dirancang agar admin dapat mengelola paket dan memilih
    soal dari bank soal.

**Sebelum menjadikan ERD ini sebagai dokumentasi skema fisik**, periksa
kembali nama tabel, tipe data, primary key, foreign key, serta
constraint yang benar-benar ada di Supabase. Entitas yang belum tersedia
di database merupakan rancangan konseptual, bukan klaim bahwa tabel
tersebut sudah dibuat.

------------------------------------------------------------------------

## 5. Ringkasan Alur Sistem

``` mermaid
flowchart TD
    A["Pengunjung membuka RuangUTBK"] --> B{"Sudah memiliki akun?"}
    B -- "Belum" --> C["Registrasi Siswa"]
    B -- "Sudah" --> D["Login"]
    C --> D
    D --> E["Dashboard Siswa"]

    E --> F["Belajar Materi"]
    E --> G["Latihan Soal"]
    E --> H["Mengikuti Tryout"]
    F --> I["Pembaruan Progres Belajar"]
    G --> J["Penyimpanan Hasil Latihan"]
    H --> K["Penyimpanan Hasil Tryout"]

    L["Admin Login"] --> M["Dashboard Admin"]
    M --> N["Kelola Materi"]
    M --> O["Kelola Pengajar"]
    M --> P["Kelola Siswa"]
    M --> Q["Kelola Bank Soal"]
    M --> R["Kelola Paket Tryout"]
    M --> S["Lihat Laporan"]

    O --> T["Profil Pengajar Tampil di Halaman Publik"]
```

Dokumen ini menjadi acuan awal untuk pengembangan antarmuka, pengelolaan
data, dan penyempurnaan struktur database RuangUTBK.
