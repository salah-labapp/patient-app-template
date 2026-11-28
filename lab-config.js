/* ============================================================
   إعدادات المعمل — عدّل القيم في الملف ده بس، ومتحتاجش تلمس أي ملف تاني.
   بعد أي تعديل: زوّد رقم النسخة في ملف sw.js (السطر const V = ...)
   عشان التعديل يظهر عند الناس اللي ثبّتوا التطبيق قبل كده.
   ============================================================ */
window.LAB = {
  // اسم المعمل (بيظهر في كل حتة في التطبيق)
  name: "معامل المثال الطبية",
  // اسم مختصر (عنوان الأيقونة على الموبايل)
  shortName: "معامل المثال",
  // جملة صغيرة تحت الاسم في أعلى التطبيق
  tagline: "تحاليل بدقة وراحة",

  // رقم موبايل المعمل اللي هيظهر للمرضى (بالصفر)
  phone: "01000000000",
  // رقم الواتساب بالصيغة الدولية من غير + ومن غير صفر البداية
  // مثال مصر: الرقم 01012345678 يتكتب 201012345678
  waNumber: "201000000000",
  // خط أرضي (اختياري — سيبه فاضي "" لو مفيش)
  landline: "",

  // مواعيد العمل كتابةً (بتظهر في صفحة الحجز وصفحة التواصل)
  hoursText: "المعمل مفتوح من 8 صباحًا حتى 10 مساءً",
  // ساعات الحجز المتاحة: أول ساعة وآخر ساعة (نظام 24 ساعة)
  hoursFrom: 8,
  hoursTo: 22,
  // يوم الإجازة الأسبوعية: 0=الأحد 1=الاتنين 2=التلات 3=الأربع 4=الخميس 5=الجمعة 6=السبت
  // حط -1 لو المعمل شغال طوال أيام الأسبوع
  closedDay: 5,
  closedDayName: "الجمعة",

  // فروع المعمل (بتظهر في صفحة "تواصل") — زوّد أو قلل أسطر براحتك
  branches: [
    "الفرع الرئيسي: 1 شارع المثال، المدينة",
    "فرع 2: 15 شارع آخر، المدينة"
  ],

  // لينك قناة اليوتيوب (اختياري — سيبه فاضي "" عشان الزرار يختفي)
  youtube: "",

  // ألوان التطبيق (أي كود لون، تقدر تختار من htmlcolorcodes.com)
  colors: {
    primary: "#0f766e",    // اللون الأساسي
    secondary: "#0891b2",  // اللون التاني في التدرج
    accent: "#f59e0b"      // لون الأزرار والخطوط المميزة
  },

  // عداد زيارات GoatCounter المجاني (اختياري) — اسم الموقع بس مثال: "mathal-lab"
  // سيبه فاضي "" لو مش عايز عداد
  goatcounter: "",

  // ملف شعار المعمل (بدّل الملف في فولدر images بنفس الاسم)
  logo: "data:image/png;base64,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",

  /* التفعيل ومنع النسخ: القفل على «صفحة المعمل» (#/lab) بس — صفحات المرضى
     مفتوحة للكل من غير مفتاح ومن غير أي بصمة جهاز.
     كل نسخة تبعتها لمعمل لازم يكون ليها labCode و secret خاصين:
     غيّر الاتنين دول قبل ما تبعت النسخة لأي معمل، وبعدين ولّد مفتاح التفعيل
     من ملف keygen.html (اللي عندك انت بس) وابعته لصاحب المعمل.
     التفاصيل في README.md */
  activation: {
    enabled: true,                 // false = شغّال من غير شاشة تفعيل
    labCode: "DEMO-0001",          // كود النسخة — يتغيّر لكل معمل
    secret: "غير-السر-ده-لكل-نسخة", // السر — يتغيّر لكل معمل ومحدش يعرفه غيرك
    // سيرفر التفعيل على حسابك (Google Apps Script): المفتاح يتقفل على أول جهاز يستخدمه.
    // ده سيرفرك انت — متغيروش. لو حبيت توقف نسخة، افتح شيت «سجل التفعيل» واكتب revoked (README قسم 5).
    // سيبه "" لو عايز الوضع الأوفلاين بدل السيرفر.
    server: "https://script.google.com/macros/s/AKfycbzi3udG1m-tp9oSEtSypdoUBsW4A5on1HqyXijGvX4bNnZOsAuVyVy-VQyPFk3IyoFO/exec"
  }
};
