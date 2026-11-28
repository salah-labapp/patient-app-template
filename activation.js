/* ============================================================
   تفعيل نسخة المعمل — القفل على «صفحة المعمل» بس (صفحات المرضى مفتوحة).

   - صفحات المرضى (الأسعار، الحجز، الروشتة، التواصل) شغالة للكل من غير
     أي تفعيل ومن غير ما يتحسب أي بصمة لجهاز المريض.
   - صفحة المعمل (#/lab) بس هي اللي بتطلب مفتاح التفعيل، والمفتاح بيتقفل
     على أول جهاز يستخدمه (سيرفر التفعيل على حساب صاحب القالب).
   - أول تفعيل لازم يكون والجهاز متصل بالإنترنت (عشان المفتاح يتقفل على
     الجهاز على السيرفر). الفحوصات اللي بعد كده بتتسامح مع انقطاع النت.
   - السيرفر بيسجّل بس: كود النسخة + بصمة مشفرة للمفتاح + بصمة مشفرة
     للجهاز — مفيش أي بيانات مرضى ولا أسماء.
   الفكرة والحدود مكتوبة في README.md
   ============================================================ */
window.LABACT = (function () {
  var ALPH = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32
  function enc(s) { return new TextEncoder().encode(s); }
  function hex(buf) { return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  function fnv(s) { // fallback لو crypto.subtle مش موجود (مثلًا فتح من file://)
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return Promise.resolve(("0000000" + h.toString(16)).slice(-8).repeat(8).slice(0, 64));
  }
  function shaHex(s) {
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest("SHA-256", enc(s)).then(hex);
    }
    return fnv(s);
  }
  function shaBytes(s) {
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest("SHA-256", enc(s)).then(function (b) { return new Uint8Array(b); });
    }
    return shaHex(s).then(function (h) { return new Uint8Array(h.slice(0, 16).split("").map(function (c) { return parseInt(c, 16) * 16 + 7 & 255; })); });
  }
  function normalizeKey(k) {
    return String(k || "").toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-Z]/g, "");
  }
  function deriveKey(secret, labCode) {
    return shaBytes(String(secret || "").trim() + "|" + String(labCode || "").trim().toUpperCase()).then(function (bytes) {
      bytes = bytes.slice(0, 8);
      var bits = 0, val = 0, out = "";
      for (var i = 0; i < bytes.length; i++) {
        val = (val << 8) | bytes[i]; bits += 8;
        while (bits >= 5) { out += ALPH[(val >>> (bits - 5)) & 31]; bits -= 5; }
      }
      if (bits > 0) out += ALPH[(val << (5 - bits)) & 31];
      return out.slice(0, 12).replace(/(.{4})(?=.)/g, "$1-");
    });
  }
  function fpParts() {
    var p = [
      navigator.platform || "",
      screen.width + "x" + screen.height + "x" + screen.colorDepth,
      (Intl.DateTimeFormat().resolvedOptions().timeZone || ""),
      navigator.language || "",
      (navigator.languages || []).join(","),
      String(navigator.hardwareConcurrency || ""),
      String(navigator.maxTouchPoints || "")
    ];
    try {
      var c = document.createElement("canvas"); c.width = 220; c.height = 44;
      var g = c.getContext("2d"); g.textBaseline = "top"; g.font = "18px serif";
      g.fillStyle = "#0f766e"; g.fillText("معمل-lab-activation", 2, 2);
      g.fillStyle = "#f59e0b"; g.fillRect(2, 26, 120, 10);
      p.push(c.toDataURL().slice(-80));
    } catch (e) { p.push("nocanvas"); }
    return p;
  }
  function fpHashes() {
    return Promise.all(fpParts().map(shaHex));
  }
  function fpMatch(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
    return diff <= 1; // سماحية اختلاف عنصر واحد (تحديث متصفح مثلًا)
  }
  // بصمة ثابتة للسيرفر (من غير الكانفس عشان متتغيرش مع تحديثات المتصفح)
  function stableFp() {
    return fpHashes().then(function (fp) { return shaHex(fp.slice(0, 7).join("|")); });
  }
  // نداء السيرفر عن طريق JSONP (بيشتغل من أي استضافة من غير مشاكل CORS)
  function serverRequest(url, params) {
    return new Promise(function (resolve) {
      var cb = "labact_cb_" + Math.random().toString(36).slice(2);
      var done = false;
      function finish(v) {
        if (done) return; done = true;
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (s.parentNode) s.parentNode.removeChild(s);
        resolve(v);
      }
      var t = setTimeout(function () { finish({ status: "error", error: "timeout" }); }, 9000);
      window[cb] = function (v) { clearTimeout(t); finish(v || { status: "error", error: "empty" }); };
      var q = Object.keys(params).map(function (k) {
        return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]);
      }).join("&");
      var s = document.createElement("script");
      s.onerror = function () { clearTimeout(t); finish({ status: "error", error: "network" }); };
      s.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + q + "&callback=" + cb;
      document.head.appendChild(s);
    });
  }
  return { deriveKey: deriveKey, normalizeKey: normalizeKey, fpHashes: fpHashes, fpMatch: fpMatch, shaHex: shaHex, stableFp: stableFp, serverRequest: serverRequest };
})();

/* بوابة صفحة المعمل — بتشتغل لما صفحة #/lab بس تتفتح */
window.LABACT_GATE = (function () {
  var STORE = "labact_v1";
  var DAY = 24 * 60 * 60 * 1000;
  function load() { try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { return null; } }
  function save(st) { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch (e) {} }
  function wipe() { try { localStorage.removeItem(STORE); } catch (e) {} }
  function fmt(ts) {
    if (!ts) return "—";
    try { return new Date(ts).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return new Date(ts).toISOString(); }
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function card(box, inner) {
    box.innerHTML = '<div class="card" style="text-align:center">' + inner + '</div>';
  }
  function checking(box, L) {
    card(box, '<b style="font-size:18px">صفحة المعمل — ' + esc(L.name || "") + '</b><p class="note">جارِ التحقق من التفعيل...</p>');
  }
  function locked(box, L, msg) {
    card(box, '<b style="font-size:18px">صفحة المعمل مقفولة على الجهاز ده</b>'
      + '<p class="note" style="line-height:1.9">' + msg + '</p>'
      + '<p class="note">صفحات المرضى (الأسعار والحجز والروشتة) شغالة عادي للكل.</p>'
      + (L.phone ? '<p class="note">للمساعدة كلم المعمل: <b dir="ltr">' + esc(L.phone) + '</b></p>' : ''));
  }

  function adminView(box, L, A, st) {
    var url = location.href.split("#")[0];
    box.innerHTML = '<div class="card"><b>صفحة المعمل</b>'
      + '<p class="note">الصفحة دي ليك انت كصاحب المعمل — مش للمرضى.</p>'
      + '<p style="text-align:right;line-height:2">'
      + 'المعمل: <b>' + esc(L.name || "") + '</b><br>'
      + 'كود النسخة: <b dir="ltr">' + esc(A.labCode || "") + '</b><br>'
      + 'التفعيل على الجهاز ده: ' + fmt(st && st.at) + '<br>'
      + 'آخر فحص للسيرفر: ' + fmt(st && st.chk) + (st && st.pend ? ' <span class="note">(معلّق لحد ما النت يشتغل)</span>' : '')
      + '</p>'
      + '<button class="btn" id="labShare" type="button">نسخ لينك التطبيق (ابعته للمرضى)</button>'
      + '<div class="ok" id="labShareMsg"></div>'
      + '<a class="btn wa" href="https://wa.me/' + String(L.waNumber || "") + '" target="_blank" rel="noopener">فتح واتساب المعمل</a>'
      + '<button class="btn alt" id="labWipe" type="button">مسح التفعيل من الجهاز ده</button>'
      + '<p class="note">مسح التفعيل بيخلّي الصفحة تطلب المفتاح من الأول على الجهاز ده. لو هتستخدم موبايل تاني، امسح التفعيل هنا الأول وفعّل بنفس المفتاح هناك.</p>'
      + '</div>';
    var sh = document.getElementById("labShare");
    if (sh) sh.onclick = function () {
      var m = document.getElementById("labShareMsg");
      function ok() { if (m) m.textContent = "تم نسخ اللينك: " + url; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok).catch(function () { if (m) m.textContent = url; });
      else if (m) m.textContent = url;
    };
    var wp = document.getElementById("labWipe");
    if (wp) wp.onclick = function () {
      if (!confirm("متأكد إنك عايز تمسح التفعيل من الجهاز ده؟")) return;
      wipe(); gate(box);
    };
  }

  function ask(box, L, A, SERVER, prefill, notice) {
    card(box, '<b style="font-size:18px">صفحة المعمل — ' + esc(L.name || "") + '</b>'
      + '<p class="note" style="line-height:1.9">الصفحة دي خاصة بصاحب المعمل ومحتاجة <b>مفتاح التفعيل</b>.<br>صفحات المرضى شغالة عادي من غير مفتاح.</p>'
      + '<input id="actKey" dir="ltr" placeholder="XXXX-XXXX-XXXX" style="width:100%;padding:12px;font-size:18px;text-align:center;border:1px solid #bcd6d6;border-radius:10px;letter-spacing:2px">'
      + '<div id="actErr" style="color:#b3261e;font-size:14px;margin:6px 0;min-height:20px">' + (notice || "") + '</div>'
      + '<button id="actGo" type="button" class="btn" style="width:100%">تفعيل</button>');
    var inp = document.getElementById("actKey");
    if (prefill) inp.value = prefill;
    var busy = false;
    var go = function () {
      if (busy) return;
      var nk = window.LABACT.normalizeKey(inp.value);
      var err = document.getElementById("actErr");
      if (!nk) { err.textContent = "اكتب المفتاح الأول"; return; }
      window.LABACT.deriveKey(A.secret || "", A.labCode || "").then(function (exp) {
        if (window.LABACT.normalizeKey(exp) !== nk) {
          err.textContent = "المفتاح غير صحيح. تأكد من الحروف والأرقام وجرّب تاني.";
          return;
        }
        busy = true; err.textContent = "";
        checking(box, L);
        Promise.all([window.LABACT.fpHashes(), window.LABACT.shaHex(nk), window.LABACT.stableFp()]).then(function (r) {
          var fp = r[0], kh = r[1], sfp = r[2];
          function finish(extra) {
            var st = { k: kh, f: fp, s: sfp, at: Date.now(), chk: Date.now() };
            if (extra) for (var k2 in extra) st[k2] = extra[k2];
            save(st); adminView(box, L, A, st);
          }
          if (!SERVER) { finish(); return; }
          window.LABACT.serverRequest(SERVER, { action: "activate", lab: A.labCode || "", kh: kh, fp: sfp }).then(function (res) {
            var st2 = res && res.status;
            if (st2 === "ok" || st2 === "active") { finish(); }
            else if (st2 === "refused") { busy = false; ask(box, L, A, SERVER, inp.value, "المفتاح ده متفعّل على جهاز تاني بالفعل. لو ده جهازك الجديد، اللي سلّمك التطبيق يفك المفتاح من سجل التفعيل الأول."); }
            else if (st2 === "revoked") { lockRevoked(box, L); }
            else { busy = false; ask(box, L, A, SERVER, inp.value, "التفعيل أول مرة محتاج اتصال إنترنت. اتأكد إن النت شغال وجرّب تاني."); }
          });
        });
      });
    };
    document.getElementById("actGo").onclick = go;
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    inp.focus();
  }

  function lockRevoked(box, L) {
    var st = load() || {}; st.rev = true; save(st);
    locked(box, L, "النسخة دي اتوقفت من مصدر التطبيق. لو في خطأ راجع اللي سلّمك التطبيق.");
  }

  function gate(box) {
    var L = window.LAB || {}, A = L.activation || {};
    if (!A.enabled) { adminView(box, L, A, load()); return; }
    var SERVER = String(A.server || "").trim();
    checking(box, L);
    window.LABACT.fpHashes().then(function (fp) {
      var st = load();
      if (!st) { ask(box, L, A, SERVER); return; }
      window.LABACT.deriveKey(A.secret || "", A.labCode || "").then(function (exp) {
        window.LABACT.shaHex(window.LABACT.normalizeKey(exp)).then(function (expHash) {
          if (st.k !== expHash) { ask(box, L, A, SERVER); return; } // السر أو الكود اتغير
          if (st.rev) { locked(box, L, "النسخة دي اتوقفت من مصدر التطبيق. لو في خطأ راجع اللي سلّمك التطبيق."); return; }
          if (!window.LABACT.fpMatch(st.f, fp)) { locked(box, L, "النسخة دي اتفعّلت على جهاز تاني. فعّلها على الجهاز ده بنفس المفتاح (لو المفتاح لسه متاح)، أو راجع اللي سلّمك التطبيق."); return; }
          adminView(box, L, A, st);
          // إعادة فحص هادية كل 24 ساعة لو في سيرفر — بتقفل صفحة المعمل بس، المرضى مش بتتأثر
          if (SERVER && (Date.now() - (st.chk || 0) > DAY || st.pend)) {
            var sfpP = st.s ? Promise.resolve(st.s) : window.LABACT.stableFp();
            sfpP.then(function (sfp) {
              return window.LABACT.serverRequest(SERVER, { action: "activate", lab: A.labCode || "", kh: st.k, fp: sfp });
            }).then(function (res) {
              var stt = res && res.status;
              if (stt === "ok" || stt === "active") { st.chk = Date.now(); st.pend = false; save(st); }
              else if (stt === "refused") { locked(box, L, "المفتاح اتفعّل على جهاز تاني. راجع اللي سلّمك التطبيق."); }
              else if (stt === "revoked") { lockRevoked(box, L); }
              // لو مفيش نت: سيبها شغالة لحد الفحص الجاي
            });
          }
        });
      });
    }).catch(function () { ask(box, L, A, SERVER); });
  }

  return gate;
})();
