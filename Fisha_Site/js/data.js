// Default seed data for Fisha Bana Village App (MVP)
const DEFAULT_APP_DATA = {
  app_settings: {
    initiative_name: "اتحاد شباب فيشا بنا; مبادرة فاعل خير",
    logo_url: "./assets/logo.png",
    about_us_text: "مبادرة فاعل خير بدأت كجهد تطوعي بسيط يهدف لدعم الأهالي والوصول لقرية نموذجية وتكون حلقة وصل بين الأهل المغتربين، ثم تطورت لتصبح عملاً منظماً.. اعتمدت على الشفافية وروح التعاون، ونجحت في نشر الأمل وصناعة أثر ملموس في حياة الناس.",
    vodafone_cash_number: "",
    instapay_handle: "",
    contact_phone: "",
    whatsapp_number: "",
    facebook_url: "https://www.facebook.com/EttehadShababFishaBena",
    prayer_offset_minutes: 0,
    post_prayer_adhkar_notif: true,
    prayer_notif_enabled: {
      fajr: true,
      sunrise: false,
      dhuhr: true,
      asr: true,
      maghrib: true,
      isha: true,
    },
  },

  // Base prayer times for Fisha Bana (Dakahlia, Egypt) - stored locally for offline use
  base_prayers: [
    { key: "fajr", name: "الفجر", time: "05:12" },
    { key: "sunrise", name: "الشروق", time: "06:44" },
    { key: "dhuhr", name: "الظهر", time: "11:58" },
    { key: "asr", name: "العصر", time: "14:52" },
    { key: "maghrib", name: "المغرب", time: "17:12" },
    { key: "isha", name: "العشاء", time: "18:34" },
  ],

  events: [
    {
      id: "ev1",
      title: "الاستعداد لشهر رمضان المبارك",
      type: "ramadan",
      event_date: "2027-02-08",
      location: "مساجد وساحات قرية فيشا بنا",
      details: "ترقبوا جدول مواعيد السحور والإمساك ودورة رمضان الرياضية فور انطلاق الشهر الكريم.",
      is_active: true,
    },
  ],

  ambulance_status: {
    status: "available", // available | busy
    updated_at: "اليوم",
    units: [],
  },

  clinic_bookings: [],

  blood_donors: [],

  pharmacies: [
    {
      id: "p1",
      name: "صيدلية محلية 1",
      phone: "",
      address: "شارع المسجد الكبير — فيشا بنا",
      status: "open",
      working_hours: "9 ص - 12 ص",
    },
    {
      id: "p2",
      name: "صيدلية محلية 2",
      phone: "",
      address: "أمام الوحدة الصحية — فيشا بنا",
      status: "on_call",
      working_hours: "نبطشية 24 ساعة",
    },
    {
      id: "p3",
      name: "صيدلية محلية 3",
      phone: "",
      address: "طريق المنصورة — مدخل القرية",
      status: "closed",
      working_hours: "10 ص - 10 م",
    },
  ],

  donations: [
    {
      id: "d1",
      donor_name: "فاعل خير",
      phone: "",
      description: "بطاطين شتوية جديدة (عدد 4) للتسليم للأسر الأولى بالرعاية",
      image_urls: [],
      status: "available", // pending | available | claimed
      created_at: "منذ يومين",
    },
  ],

  workers: [],

  fares: [
    { id: "f1", destination: "المنصورة", vehicle_type: "ميكروباص", price: "15 جنيه", updated_at: "2026-12-20" },
    { id: "f2", destination: "أجا", vehicle_type: "ميكروباص / سرفيس", price: "10 جنيه", updated_at: "2026-12-20" },
    { id: "f3", destination: "سندوب", vehicle_type: "ميكروباص", price: "12 جنيه", updated_at: "2026-12-20" },
    { id: "f4", destination: "مشاوير داخل القرية", vehicle_type: "توك توك", price: "10 جنيه", updated_at: "2026-12-20" },
  ],

  adhkar: {
    after_prayer: [
      { id: "ap1", text: "أَسْتَغْفِرُ اللَّهَ (ثلاثًا) اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.", target: 1 },
      { id: "ap2", text: "سُبْحَانَ اللَّهِ", target: 33 },
      { id: "ap3", text: "الْحَمْدُ لِلَّهِ", target: 33 },
      { id: "ap4", text: "اللَّهُ أَكْبَرُ", target: 33 },
      { id: "ap5", text: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.", target: 1 },
    ],
    morning: [
      { id: "m1", text: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ.", target: 1 },
      { id: "m2", text: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.", target: 3 },
      { id: "m3", text: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا.", target: 3 },
    ],
    evening: [
      { id: "e1", text: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ.", target: 1 },
      { id: "e2", text: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.", target: 3 },
      { id: "e3", text: "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.", target: 7 },
    ],
    duas: [
      { id: "du1", text: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.", target: 1 },
      { id: "du2", text: "اللَّهُمَّ بَارِكْ لِأَهْلِ قَرْيَتِنَا وَاحْفَظْهُمْ مِنْ كُلِّ سُوءٍ، وَاشْفِ مَرْضَانَا وَارْحَمْ مَوْتَانَا.", target: 1 },
      { id: "du3", text: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا.", target: 1 },
    ],
  },

  notifications: [
    {
      id: "n1",
      title: "مرحبًا بكم في تطبيق مبادرة فيشا بنا",
      body: "يمكنك الآن حجز العيادات، متابعة حالة الإسعاف، ومعرفة مواقيت الصلاة بدون إنترنت.",
      time: "الآن",
    },
  ],

  contact_messages: [],
};
