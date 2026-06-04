// AquaFlow translations — 8 languages
// Languages: en (English), hi (Hindi), gu (Gujarati), bn (Bengali),
//            ur (Urdu), ar (Arabic), es (Spanish), fr (French)
// RTL languages: ur, ar

export const LANGUAGES = [
  { code: "en", name: "English", native: "English", flag: "🇬🇧" },
  { code: "hi", name: "Hindi", native: "हिंदी", flag: "🇮🇳" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", flag: "🇮🇳" },
  { code: "bn", name: "Bengali", native: "বাংলা", flag: "🇧🇩" },
  { code: "ur", name: "Urdu", native: "اردو", flag: "🇵🇰" },
  { code: "ar", name: "Arabic", native: "العربية", flag: "🇸🇦" },
  { code: "es", name: "Spanish", native: "Español", flag: "🇪🇸" },
  { code: "fr", name: "French", native: "Français", flag: "🇫🇷" },
];

export const RTL_LANGUAGES = ["ur", "ar"];

// Translation dictionary. Keys are stable identifiers.
// Fallback chain: requested language -> English -> the key itself.
const T = {
  // ----- common -----
  "common.appName": {
    en: "AquaFlow", hi: "एक्वाफ्लो", gu: "એક્વાફ્લો", bn: "অ্যাকোয়াফ্লো",
    ur: "ایکوافلو", ar: "أكوافلو", es: "AquaFlow", fr: "AquaFlow",
  },
  "common.loading": {
    en: "Loading…", hi: "लोड हो रहा है…", gu: "લોડ થઈ રહ્યું છે…",
    bn: "লোড হচ্ছে…", ur: "لوڈ ہو رہا ہے…", ar: "جار التحميل…",
    es: "Cargando…", fr: "Chargement…",
  },
  "common.save": {
    en: "Save", hi: "सेव करें", gu: "સેવ કરો", bn: "সংরক্ষণ",
    ur: "محفوظ کریں", ar: "حفظ", es: "Guardar", fr: "Enregistrer",
  },
  "common.saving": {
    en: "Saving…", hi: "सेव हो रहा है…", gu: "સેવ થઈ રહ્યું છે…", bn: "সংরক্ষণ হচ্ছে…",
    ur: "محفوظ ہو رہا ہے…", ar: "جار الحفظ…", es: "Guardando…", fr: "Enregistrement…",
  },
  "common.saveChanges": {
    en: "Save Changes", hi: "बदलाव सेव करें", gu: "ફેરફારો સેવ કરો", bn: "পরিবর্তন সংরক্ষণ",
    ur: "تبدیلیاں محفوظ کریں", ar: "حفظ التغييرات", es: "Guardar Cambios", fr: "Enregistrer",
  },
  "common.cancel": {
    en: "Cancel", hi: "रद्द करें", gu: "રદ કરો", bn: "বাতিল",
    ur: "منسوخ کریں", ar: "إلغاء", es: "Cancelar", fr: "Annuler",
  },
  "common.logout": {
    en: "Logout", hi: "लॉग आउट", gu: "લોગઆઉટ", bn: "লগআউট",
    ur: "لاگ آؤٹ", ar: "تسجيل الخروج", es: "Cerrar Sesión", fr: "Déconnexion",
  },
  "common.namaste": {
    en: "Hello", hi: "नमस्ते", gu: "નમસ્તે", bn: "নমস্কার",
    ur: "السلام علیکم", ar: "مرحباً", es: "Hola", fr: "Bonjour",
  },
  "common.advanceMode": {
    en: "Advanced", hi: "एडवांस्ड", gu: "એડવાન્સ્ડ", bn: "উন্নত",
    ur: "ایڈوانسڈ", ar: "متقدم", es: "Avanzado", fr: "Avancé",
  },
  "common.simpleMode": {
    en: "Simple Mode", hi: "सरल मोड", gu: "સરળ મોડ", bn: "সরল মোড",
    ur: "آسان موڈ", ar: "الوضع البسيط", es: "Modo Simple", fr: "Mode Simple",
  },
  "common.search": {
    en: "Search…", hi: "खोजें…", gu: "શોધો…", bn: "অনুসন্ধান…",
    ur: "تلاش کریں…", ar: "بحث…", es: "Buscar…", fr: "Rechercher…",
  },

  // ----- navigation -----
  "nav.dashboard": {
    en: "Dashboard", hi: "डैशबोर्ड", gu: "ડેશબોર્ડ", bn: "ড্যাশবোর্ড",
    ur: "ڈیش بورڈ", ar: "لوحة التحكم", es: "Panel", fr: "Tableau",
  },
  "nav.orders": {
    en: "Orders", hi: "ऑर्डर", gu: "ઓર્ડર", bn: "অর্ডার",
    ur: "آرڈرز", ar: "الطلبات", es: "Pedidos", fr: "Commandes",
  },
  "nav.customers": {
    en: "Customers", hi: "ग्राहक", gu: "ગ્રાહકો", bn: "গ্রাহক",
    ur: "گاہک", ar: "العملاء", es: "Clientes", fr: "Clients",
  },
  "nav.deliveries": {
    en: "Deliveries", hi: "डिलीवरी", gu: "ડિલિવરી", bn: "ডেলিভারি",
    ur: "ڈلیوری", ar: "التوصيل", es: "Entregas", fr: "Livraisons",
  },
  "nav.deliveryStaff": {
    en: "Delivery Staff", hi: "डिलीवरी स्टाफ", gu: "ડિલિવરી સ્ટાફ", bn: "ডেলিভারি কর্মী",
    ur: "ڈلیوری اسٹاف", ar: "موظفو التوصيل", es: "Personal", fr: "Livreurs",
  },
  "nav.payments": {
    en: "Payments", hi: "भुगतान", gu: "પેમેન્ટ", bn: "পেমেন্ট",
    ur: "ادائیگیاں", ar: "المدفوعات", es: "Pagos", fr: "Paiements",
  },
  "nav.inventory": {
    en: "Inventory", hi: "स्टॉक", gu: "સ્ટોક", bn: "ইনভেন্টরি",
    ur: "اسٹاک", ar: "المخزون", es: "Inventario", fr: "Stock",
  },
  "nav.reports": {
    en: "Reports", hi: "रिपोर्ट", gu: "રિપોર્ટ", bn: "রিপোর্ট",
    ur: "رپورٹس", ar: "التقارير", es: "Informes", fr: "Rapports",
  },
  "nav.settings": {
    en: "Settings", hi: "सेटिंग्स", gu: "સેટિંગ્સ", bn: "সেটিংস",
    ur: "ترتیبات", ar: "الإعدادات", es: "Ajustes", fr: "Paramètres",
  },

  // ----- home (Simple Mode) -----
  "home.todayDelivery": {
    en: "Today's Delivery", hi: "आज की डिलीवरी", gu: "આજની ડિલિવરી", bn: "আজকের ডেলিভারি",
    ur: "آج کی ڈلیوری", ar: "توصيلات اليوم", es: "Entregas de Hoy", fr: "Livraisons du Jour",
  },
  "home.todayDeliveryDesc": {
    en: "See & deliver", hi: "देखो और डिलीवर करो", gu: "જુઓ અને ડિલિવર કરો", bn: "দেখুন ও পৌঁছান",
    ur: "دیکھیں اور پہنچائیں", ar: "اعرض ووصّل", es: "Ver y entregar", fr: "Voir & livrer",
  },
  "home.newOrder": {
    en: "New Order", hi: "नया ऑर्डर", gu: "નવો ઓર્ડર", bn: "নতুন অর্ডার",
    ur: "نیا آرڈر", ar: "طلب جديد", es: "Nuevo Pedido", fr: "Nouvelle Commande",
  },
  "home.newOrderDesc": {
    en: "Send jar to customer", hi: "ग्राहक को जार दो", gu: "ગ્રાહકને જાર આપો", bn: "গ্রাহককে জার দিন",
    ur: "گاہک کو جار دیں", ar: "أرسل جرة للعميل", es: "Enviar bidón", fr: "Envoyer une bonbonne",
  },
  "home.viewLedger": {
    en: "View Ledger", hi: "खाता देखो", gu: "ખાતું જુઓ", bn: "খাতা দেখুন",
    ur: "کھاتہ دیکھیں", ar: "عرض السجل", es: "Ver Cuenta", fr: "Voir Compte",
  },
  "home.viewLedgerDesc": {
    en: "All customers & balances", hi: "सभी ग्राहक और बकाया", gu: "બધા ગ્રાહકો અને બાકી",
    bn: "সব গ্রাহক ও বাকি", ur: "تمام گاہک اور بقایا", ar: "كل العملاء والأرصدة",
    es: "Clientes y saldos", fr: "Clients & soldes",
  },
  "home.viewReports": {
    en: "View Reports", hi: "रिपोर्ट देखो", gu: "રિપોર્ટ જુઓ", bn: "রিপোর্ট দেখুন",
    ur: "رپورٹ دیکھیں", ar: "عرض التقارير", es: "Ver Informes", fr: "Voir Rapports",
  },
  "home.viewReportsDesc": {
    en: "Revenue & bills", hi: "कमाई और बिल", gu: "આવક અને બિલ", bn: "আয় ও বিল",
    ur: "آمدنی اور بل", ar: "الإيرادات والفواتير", es: "Ingresos y facturas", fr: "Revenus & factures",
  },
  "home.pending": {
    en: "Pending", hi: "बाकी", gu: "બાકી", bn: "বাকি",
    ur: "باقی", ar: "متبقي", es: "Pendiente", fr: "En attente",
  },
  "home.pendingDeliveries": {
    en: "Pending Deliveries", hi: "बाकी डिलीवरी", gu: "બાકી ડિલિવરી", bn: "বাকি ডেলিভারি",
    ur: "باقی ڈلیوریز", ar: "توصيلات متبقية", es: "Entregas Pendientes", fr: "Livraisons en attente",
  },
  "home.outstanding": {
    en: "Outstanding", hi: "बकाया", gu: "બાકી રકમ", bn: "বকেয়া",
    ur: "بقایا", ar: "المستحقات", es: "Pendiente", fr: "Impayé",
  },
  "home.outstandingDues": {
    en: "Outstanding Dues", hi: "बकाया राशि", gu: "બાકી રકમ", bn: "বকেয়া পরিমাণ",
    ur: "بقایا رقم", ar: "المبالغ المستحقة", es: "Saldos Pendientes", fr: "Montants Dus",
  },
  "home.month": {
    en: "Month", hi: "महीना", gu: "મહિનો", bn: "মাস",
    ur: "ماہ", ar: "الشهر", es: "Mes", fr: "Mois",
  },
  "home.monthlyRevenue": {
    en: "Monthly Revenue", hi: "मासिक आय", gu: "માસિક આવક", bn: "মাসিক আয়",
    ur: "ماہانہ آمدنی", ar: "الإيرادات الشهرية", es: "Ingresos del Mes", fr: "Revenus du Mois",
  },
  "home.sendWhatsapp": {
    en: "Send WhatsApp", hi: "व्हाट्सएप भेजो", gu: "વ્હોટ્સએપ મોકલો", bn: "হোয়াটসঅ্যাপ পাঠান",
    ur: "واٹس ایپ بھیجیں", ar: "إرسال واتساب", es: "Enviar WhatsApp", fr: "Envoyer WhatsApp",
  },
  "home.recordPayment": {
    en: "Record Payment", hi: "भुगतान दर्ज करें", gu: "પેમેન્ટ રેકોર્ડ", bn: "পেমেন্ট রেকর্ড",
    ur: "ادائیگی درج کریں", ar: "تسجيل دفعة", es: "Registrar Pago", fr: "Enregistrer Paiement",
  },
  "home.planLimitReached": {
    en: "Plan limit reached!", hi: "प्लान सीमा पूरी!", gu: "પ્લાન મર્યાદા પૂરી!", bn: "প্ল্যানের সীমা শেষ!",
    ur: "پلان کی حد ختم!", ar: "تم بلوغ حد الخطة!", es: "¡Límite alcanzado!", fr: "Limite atteinte !",
  },
  "home.planLimitNear": {
    en: "Plan limit nearing!", hi: "प्लान सीमा करीब!", gu: "પ્લાન મર્યાદા નજીક!", bn: "সীমা প্রায় শেষ!",
    ur: "حد قریب آ گئی!", ar: "اقتراب الحد!", es: "Cerca del límite!", fr: "Limite proche !",
  },
  "home.customersUsed": {
    en: "customers used on", hi: "ग्राहक उपयोग,", gu: "ગ્રાહકો વપરાયા,", bn: "গ্রাহক ব্যবহৃত,",
    ur: "گاہک استعمال,", ar: "عميل مستخدم على", es: "clientes en", fr: "clients sur",
  },
  "home.plan": {
    en: "plan", hi: "प्लान पर", gu: "પ્લાન પર", bn: "প্ল্যানে",
    ur: "پلان", ar: "خطة", es: "plan", fr: "plan",
  },

  // ----- login -----
  "login.welcomeBack": {
    en: "Welcome back", hi: "वापसी पर स्वागत है", gu: "પાછા સ્વાગત છે", bn: "স্বাগতম",
    ur: "خوش آمدید", ar: "أهلاً بعودتك", es: "Bienvenido", fr: "Bienvenue",
  },
  "login.subtitle": {
    en: "Sign in to manage deliveries, customers & payments.",
    hi: "डिलीवरी, ग्राहक और भुगतान प्रबंधन के लिए साइन इन करें।",
    gu: "ડિલિવરી, ગ્રાહકો અને પેમેન્ટ માટે સાઇન ઇન કરો.",
    bn: "ডেলিভারি, গ্রাহক ও পেমেন্ট পরিচালনার জন্য সাইন ইন করুন।",
    ur: "ڈلیوریاں، گاہک اور ادائیگیاں سنبھالنے کے لیے سائن ان کریں۔",
    ar: "سجّل الدخول لإدارة التوصيل والعملاء والدفعات.",
    es: "Inicia sesión para gestionar entregas, clientes y pagos.",
    fr: "Connectez-vous pour gérer livraisons, clients et paiements.",
  },
  "login.email": {
    en: "Email", hi: "ईमेल", gu: "ઇમેઇલ", bn: "ইমেইল",
    ur: "ای میل", ar: "البريد الإلكتروني", es: "Correo", fr: "E-mail",
  },
  "login.password": {
    en: "Password", hi: "पासवर्ड", gu: "પાસવર્ડ", bn: "পাসওয়ার্ড",
    ur: "پاس ورڈ", ar: "كلمة المرور", es: "Contraseña", fr: "Mot de passe",
  },
  "login.signIn": {
    en: "Sign In", hi: "साइन इन", gu: "સાઇન ઇન", bn: "সাইন ইন",
    ur: "سائن ان", ar: "تسجيل الدخول", es: "Iniciar Sesión", fr: "Se Connecter",
  },
  "login.signingIn": {
    en: "Signing in…", hi: "साइन इन हो रहा है…", gu: "સાઇન ઇન થઈ રહ્યું છે…",
    bn: "সাইন ইন হচ্ছে…", ur: "سائن ان ہو رہا ہے…", ar: "جار تسجيل الدخول…",
    es: "Iniciando…", fr: "Connexion…",
  },
  "login.adminPanel": {
    en: "Admin Panel", hi: "एडमिन पैनल", gu: "એડમિન પેનલ", bn: "অ্যাডমিন প্যানেল",
    ur: "ایڈمن پینل", ar: "لوحة الإدارة", es: "Panel Admin", fr: "Panneau Admin",
  },
  "login.demoTitle": {
    en: "Demo credentials", hi: "डेमो लॉगिन", gu: "ડેમો લોગિન", bn: "ডেমো লগইন",
    ur: "ڈیمو لاگ ان", ar: "بيانات تجريبية", es: "Credenciales demo", fr: "Identifiants démo",
  },
  "login.newAccount": {
    en: "New here? Register your business",
    hi: "नए हैं? अपना व्यवसाय रजिस्टर करें",
    gu: "નવા છો? તમારો વ્યવસાય નોંધાવો",
    bn: "নতুন? আপনার ব্যবসা নিবন্ধন করুন",
    ur: "نئے ہیں؟ اپنا کاروبار رجسٹر کریں",
    ar: "جديد هنا؟ سجّل عملك",
    es: "¿Nuevo? Registra tu negocio",
    fr: "Nouveau ? Inscrivez votre entreprise",
  },

  // ----- signup -----
  "signup.title": {
    en: "Register your business", hi: "अपना व्यवसाय रजिस्टर करें", gu: "તમારો વ્યવસાય નોંધાવો",
    bn: "ব্যবসা নিবন্ধন করুন", ur: "اپنا کاروبار رجسٹر کریں", ar: "سجّل عملك",
    es: "Registra tu negocio", fr: "Inscrivez votre entreprise",
  },
  "signup.subtitle": {
    en: "Free plan — up to 50 customers. 1-minute setup.",
    hi: "फ्री प्लान — 50 ग्राहक तक। 1 मिनट में सेटअप।",
    gu: "ફ્રી પ્લાન — 50 ગ્રાહકો સુધી. 1 મિનિટમાં સેટઅપ.",
    bn: "ফ্রি প্ল্যান — ৫০ গ্রাহক পর্যন্ত। ১ মিনিটে সেটআপ।",
    ur: "مفت پلان — 50 گاہکوں تک۔ 1 منٹ میں سیٹ اپ۔",
    ar: "خطة مجانية — حتى 50 عميل. إعداد بدقيقة.",
    es: "Plan gratis — hasta 50 clientes. Configura en 1 minuto.",
    fr: "Gratuit — jusqu'à 50 clients. Setup en 1 minute.",
  },
  "signup.businessName": {
    en: "Business Name", hi: "व्यवसाय का नाम", gu: "વ્યવસાયનું નામ", bn: "ব্যবসার নাম",
    ur: "کاروبار کا نام", ar: "اسم العمل", es: "Nombre del Negocio", fr: "Nom de l'Entreprise",
  },
  "signup.ownerName": {
    en: "Your Name", hi: "आपका नाम", gu: "તમારું નામ", bn: "আপনার নাম",
    ur: "آپ کا نام", ar: "اسمك", es: "Tu Nombre", fr: "Votre Nom",
  },
  "signup.phone": {
    en: "Phone", hi: "फ़ोन", gu: "ફોન", bn: "ফোন",
    ur: "فون", ar: "الهاتف", es: "Teléfono", fr: "Téléphone",
  },
  "signup.city": {
    en: "City", hi: "शहर", gu: "શહેર", bn: "শহর",
    ur: "شہر", ar: "المدينة", es: "Ciudad", fr: "Ville",
  },
  "signup.jarPrice": {
    en: "Jar Price (₹)", hi: "जार की कीमत (₹)", gu: "જાર કિંમત (₹)", bn: "জার মূল্য (₹)",
    ur: "جار قیمت (₹)", ar: "سعر الجرة (₹)", es: "Precio Bidón (₹)", fr: "Prix Bonbonne (₹)",
  },
  "signup.upiOptional": {
    en: "UPI ID (optional)", hi: "UPI आईडी (वैकल्पिक)", gu: "UPI ID (વૈકલ્પિક)",
    bn: "UPI আইডি (ঐচ্ছিক)", ur: "UPI ID (اختیاری)", ar: "UPI ID (اختياري)",
    es: "ID UPI (opcional)", fr: "UPI ID (optionnel)",
  },
  "signup.createFree": {
    en: "Create Free Account", hi: "मुफ्त खाता बनाएं", gu: "મફત ખાતું બનાવો", bn: "ফ্রি অ্যাকাউন্ট তৈরি",
    ur: "مفت اکاؤنٹ بنائیں", ar: "إنشاء حساب مجاني", es: "Crear Cuenta Gratis", fr: "Créer un Compte",
  },
  "signup.creating": {
    en: "Creating account…", hi: "खाता बन रहा है…", gu: "ખાતું બની રહ્યું છે…",
    bn: "অ্যাকাউন্ট তৈরি হচ্ছে…", ur: "اکاؤنٹ بن رہا ہے…", ar: "جار إنشاء الحساب…",
    es: "Creando cuenta…", fr: "Création du compte…",
  },
  "signup.haveAccount": {
    en: "Already have an account?", hi: "खाता पहले से है?", gu: "પહેલેથી ખાતું છે?",
    bn: "অ্যাকাউন্ট আছে?", ur: "اکاؤنٹ پہلے سے ہے؟", ar: "لديك حساب بالفعل؟",
    es: "¿Ya tienes cuenta?", fr: "Vous avez déjà un compte ?",
  },

  // ----- onboarding -----
  "onboarding.chooseLang": {
    en: "Choose your language", hi: "अपनी भाषा चुनें", gu: "તમારી ભાષા પસંદ કરો",
    bn: "আপনার ভাষা নির্বাচন করুন", ur: "اپنی زبان منتخب کریں", ar: "اختر لغتك",
    es: "Elige tu idioma", fr: "Choisissez votre langue",
  },
  "onboarding.langSubtitle": {
    en: "We'll show the app in this language. You can change it later in Settings.",
    hi: "ऐप इसी भाषा में दिखाई देगा। आप इसे बाद में सेटिंग्स में बदल सकते हैं।",
    gu: "એપ આ ભાષામાં દેખાશે. તમે પછી સેટિંગ્સમાં બદલી શકો છો.",
    bn: "অ্যাপটি এই ভাষায় দেখাবে। পরে সেটিংসে পরিবর্তন করতে পারবেন।",
    ur: "ایپ اسی زبان میں نظر آئے گی۔ آپ بعد میں ترتیبات میں تبدیل کر سکتے ہیں۔",
    ar: "سيظهر التطبيق بهذه اللغة. يمكنك تغييرها لاحقاً من الإعدادات.",
    es: "Mostraremos la app en este idioma. Puedes cambiarlo en Ajustes.",
    fr: "L'application sera dans cette langue. Modifiable dans Paramètres.",
  },
  "onboarding.continue": {
    en: "Continue", hi: "जारी रखें", gu: "ચાલુ રાખો", bn: "চালিয়ে যান",
    ur: "جاری رکھیں", ar: "متابعة", es: "Continuar", fr: "Continuer",
  },
  "onboarding.setupTitle": {
    en: "Set up your business", hi: "अपना व्यवसाय सेट करें", gu: "તમારો વ્યવસાય સેટ કરો",
    bn: "আপনার ব্যবসা সেট করুন", ur: "اپنا کاروبار سیٹ کریں", ar: "إعداد عملك",
    es: "Configura tu negocio", fr: "Configurez votre entreprise",
  },
  "onboarding.welcome": {
    en: "Welcome", hi: "स्वागत है", gu: "સ્વાગત છે", bn: "স্বাগতম",
    ur: "خوش آمدید", ar: "أهلاً", es: "Bienvenido", fr: "Bienvenue",
  },
  "onboarding.subtitle": {
    en: "Tell us about your water business — we'll personalise the app, bills, and WhatsApp messages.",
    hi: "अपने पानी के व्यवसाय के बारे में बताएं — हम ऐप, बिल और व्हाट्सएप मैसेज को आपके नाम से करेंगे।",
    gu: "તમારા પાણીના વ્યવસાય વિશે જણાવો — અમે એપ, બિલ અને વ્હોટ્સએપ સંદેશા તમારા નામથી મોકલીશું.",
    bn: "আপনার পানির ব্যবসা সম্পর্কে বলুন — আমরা অ্যাপ, বিল ও হোয়াটসঅ্যাপ বার্তা আপনার নামে পাঠাব।",
    ur: "اپنے پانی کے کاروبار کے بارے میں بتائیں — ہم ایپ، بل اور واٹس ایپ پیغامات آپ کے نام سے بھیجیں گے۔",
    ar: "أخبرنا عن أعمالك في المياه — سنخصص التطبيق والفواتير ورسائل واتساب.",
    es: "Cuéntanos sobre tu negocio de agua — personalizaremos la app, facturas y WhatsApp.",
    fr: "Parlez-nous de votre entreprise — nous personnaliserons l'app, factures et WhatsApp.",
  },
  "onboarding.defaultPrice": {
    en: "Default Price per Jar (₹)", hi: "प्रति जार डिफ़ॉल्ट कीमत (₹)", gu: "પ્રતિ જાર ડિફોલ્ટ કિંમત (₹)",
    bn: "প্রতি জার ডিফল্ট মূল্য (₹)", ur: "فی جار ڈیفالٹ قیمت (₹)", ar: "السعر الافتراضي للجرة (₹)",
    es: "Precio por bidón (₹)", fr: "Prix par bonbonne (₹)",
  },
  "onboarding.logo": {
    en: "Business Logo (optional)", hi: "लोगो (वैकल्पिक)", gu: "લોગો (વૈકલ્પિક)",
    bn: "লোগো (ঐচ্ছিক)", ur: "لوگو (اختیاری)", ar: "شعار العمل (اختياري)",
    es: "Logo (opcional)", fr: "Logo (optionnel)",
  },
  "onboarding.saveStart": {
    en: "Save & Start", hi: "सेव करें और शुरू करें", gu: "સેવ કરો અને શરૂ કરો",
    bn: "সংরক্ষণ ও শুরু", ur: "محفوظ کریں اور شروع کریں", ar: "احفظ وابدأ",
    es: "Guardar y Empezar", fr: "Enregistrer & Démarrer",
  },

  // ----- settings -----
  "settings.title": {
    en: "Business Settings", hi: "व्यवसाय सेटिंग्स", gu: "વ્યવસાય સેટિંગ્સ", bn: "ব্যবসা সেটিংস",
    ur: "کاروبار کی ترتیبات", ar: "إعدادات العمل", es: "Ajustes del Negocio", fr: "Paramètres",
  },
  "settings.subtitle": {
    en: "Update your business info, default pricing, language & logo.",
    hi: "अपने व्यवसाय की जानकारी, कीमत, भाषा और लोगो अपडेट करें।",
    gu: "તમારી વ્યવસાય માહિતી, કિંમત, ભાષા અને લોગો અપડેટ કરો.",
    bn: "ব্যবসার তথ্য, মূল্য, ভাষা ও লোগো আপডেট করুন।",
    ur: "اپنے کاروبار کی معلومات، قیمت، زبان اور لوگو اپڈیٹ کریں۔",
    ar: "حدّث معلومات عملك والأسعار واللغة والشعار.",
    es: "Actualiza la información, precios, idioma y logo de tu negocio.",
    fr: "Mettez à jour vos infos, tarifs, langue et logo.",
  },
  "settings.appLanguage": {
    en: "App Language", hi: "ऐप की भाषा", gu: "એપ ભાષા", bn: "অ্যাপ ভাষা",
    ur: "ایپ کی زبان", ar: "لغة التطبيق", es: "Idioma de la App", fr: "Langue de l'App",
  },
  "settings.langHelp": {
    en: "The entire app will switch to this language.",
    hi: "पूरा ऐप इस भाषा में दिखेगा।",
    gu: "આખી એપ આ ભાષામાં દેખાશે.",
    bn: "পুরো অ্যাপ এই ভাষায় দেখাবে।",
    ur: "پوری ایپ اس زبان میں نظر آئے گی۔",
    ar: "سيتبدّل التطبيق بالكامل إلى هذه اللغة.",
    es: "Toda la aplicación cambiará a este idioma.",
    fr: "Toute l'application passera dans cette langue.",
  },

  // ----- dashboard -----
  "dash.liveOverview": {
    en: "Live overview", hi: "लाइव अवलोकन", gu: "લાઇવ ઝાંખી", bn: "লাইভ ওভারভিউ",
    ur: "لائیو جائزہ", ar: "نظرة عامة مباشرة", es: "Vista en vivo", fr: "Aperçu en direct",
  },
  "dash.snapshot": {
    en: "Today's business snapshot — orders, customers & ledger in one view.",
    hi: "आज का व्यवसाय स्नैपशॉट — ऑर्डर, ग्राहक और खाता एक जगह।",
    gu: "આજનો વ્યવસાય સ્નેપશોટ — ઓર્ડર, ગ્રાહકો અને ખાતું એક જગ્યાએ.",
    bn: "আজকের ব্যবসা স্ন্যাপশট — অর্ডার, গ্রাহক ও খাতা একসাথে।",
    ur: "آج کا کاروباری منظر — آرڈر، گاہک اور کھاتہ یکجا۔",
    ar: "لقطة عمل اليوم — الطلبات والعملاء والسجل في عرض واحد.",
    es: "Resumen del día — pedidos, clientes y cuentas.",
    fr: "Aperçu du jour — commandes, clients & comptes.",
  },
  "dash.totalOrders": {
    en: "Total Orders", hi: "कुल ऑर्डर", gu: "કુલ ઓર્ડર", bn: "মোট অর্ডার",
    ur: "کل آرڈرز", ar: "إجمالي الطلبات", es: "Pedidos Totales", fr: "Total Commandes",
  },
  "dash.activeCustomers": {
    en: "Active Customers", hi: "सक्रिय ग्राहक", gu: "સક્રિય ગ્રાહકો", bn: "সক্রিয় গ্রাহক",
    ur: "فعال گاہک", ar: "العملاء النشطون", es: "Clientes Activos", fr: "Clients Actifs",
  },
  "dash.viewOrders": {
    en: "View Orders", hi: "ऑर्डर देखें", gu: "ઓર્ડર જુઓ", bn: "অর্ডার দেখুন",
    ur: "آرڈرز دیکھیں", ar: "عرض الطلبات", es: "Ver Pedidos", fr: "Voir Commandes",
  },
  "dash.newCustomer": {
    en: "+ New Customer", hi: "+ नया ग्राहक", gu: "+ નવો ગ્રાહક", bn: "+ নতুন গ্রাহক",
    ur: "+ نیا گاہک", ar: "+ عميل جديد", es: "+ Nuevo Cliente", fr: "+ Nouveau Client",
  },
};

export function translate(key, lang) {
  const entry = T[key];
  if (!entry) return key;
  return entry[lang] || entry.en || key;
}
