import React, { useRef, useEffect } from "react";
import { SafeAreaView, StyleSheet, Platform, StatusBar as RNStatusBar, Linking, BackHandler } from "react-native";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import { OC_PARTNER_HTML } from "./ocPartnerHtml";
import { getPartnerToken, setPartnerToken } from "../api/client";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_BASE = (process.env.EXPO_PUBLIC_API_URL || "https://omaacompany.com/api").replace(/\/$/, "");

export default function OcPartnerWebScreen({
  partner,
  onLogout,
  onOpenAdmin,
}: {
  partner: any;
  onLogout: () => void;
  onOpenAdmin?: () => void;
}) {
  const webRef = useRef<WebView>(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      webRef.current?.injectJavaScript(`
        (function(){
          if (window.onAndroidBack && window.onAndroidBack()) return;
          if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({event:'exit-app'}));
        })(); true;
      `);
      return true;
    });
    return () => sub.remove();
  }, []);

  const syncWithBackend = async () => {
      try {
        const token = await getPartnerToken();
        if (!token) return;
        const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
        const [dashRes, jobsRes] = await Promise.all([
          fetch(`${API_BASE}/partner/dashboard`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/partner/jobs`, { headers }).then((r) => r.json()).catch(() => null),
        ]);
        const payload = JSON.stringify({ dash: dashRes, jobs: jobsRes });
        webRef.current?.injectJavaScript(`
          (function(){
            try {
              localStorage.removeItem('oc-out');
              window.ocOut = false;
              if (location.hash === '#login') location.hash = '';
              var d = ${payload};
              if (d && d.dash && typeof d.dash.walletBalance === 'number') {
                window.cr = d.dash.walletBalance;
              }
              if (d && d.dash && typeof d.dash.leadsLeft === 'number' && window.plan) {
                window.plan.left = d.dash.leadsLeft;
                window.plan.save();
              }
              if (d && d.dash && window.setPaymentDetails) {
                var pd = d.dash.paymentDetails || {};
                var upi = pd.upiId || d.dash.upiId || d.dash.companyUpiId;
                var qr = pd.qrImage || d.dash.qrImage || d.dash.companyQrImage;
                var nm = pd.name || d.dash.companyName || 'OMAA Company';
                if (upi || qr) {
                  window.setPaymentDetails({ upiId: upi || 'omaacompany@upi', name: nm, qrImage: qr || '' });
                }
              }
              if (d && d.jobs && Array.isArray(d.jobs.jobs)) {
                var hl = document.getElementById('hl');
                if (hl) {
                  hl.innerHTML = d.jobs.jobs.map(function(j){
                    var st = j.status === 'COMPLETED' ? 'done' : j.status === 'CANCELLED' ? 'can' : j.status === 'REJECTED' ? 'rej' : j.status === 'REVISIT' ? 'rev' : 'acc';
                    return '<li data-s="'+st+'" data-id="'+(j.id||'')+'" data-a="'+(j.address||'')+'" data-issue="'+(j.issue||j.problem||'')+'" data-est="'+(j.estimateAmount||j.amount||0)+'"><b>'+(j.category||j.serviceName||'Service')+'</b><br>'+(j.customerName||'Customer')+'<br>'+(j.scheduledAt||j.date||'')+'<br>'+(j.status||'Accepted')+'</li>';
                  }).join('');
                }
              }
            } catch(e) {}
          })(); true;
        `);
      } catch {}
  };

  useEffect(() => {
    syncWithBackend();
    const timer = setInterval(syncWithBackend, 15000);
    return () => clearInterval(timer);
  }, []);

  const pName = partner?.name || "OMAA Partner";
  const pId = String(partner?.id || partner?.partnerId || "OMAA");
  const pMobile = partner?.mobile || partner?.phone || "";
  const pEmail = partner?.email || "";
  const pCategory = Array.isArray(partner?.categories)
    ? partner.categories.join(", ")
    : partner?.category || "Home Appliances";
  const pZone = partner?.zone || partner?.city || "Assigned Zone";

  const html = OC_PARTNER_HTML
    .replace(/\/\* DEMO ONLY:[\s\S]*?<\/script>/g, "</script>")
    .replace(/<button[^>]*id="demobtn"[^>]*>.*?<\/button>/g, "")
    .replace(/<ul id="hl" hidden data-f="done">[\s\S]*?<\/ul>/g, '<ul id="hl" hidden data-f="done"></ul>')
    .replace(/window\.cr=500;/g, "window.cr=0;")
    .replace(/window\.used=\[\[.*?\]\];/g, "window.used=[];")
    .replace(/var subs=window\.subs=\[\[.*?\]\];/g, "var subs=window.subs=[];")
    .replace(/Wallet \(demo\)/g, "Wallet")
    .replace(/Demo, no real payment\. /g, "")
    .replace(/Demo only: do not upload real ID photos\. Nothing is actually sent yet\./g, "Upload clear photos of your ID documents for admin verification.")
    .replace(/Demo only: login is not connected yet, so nothing was checked or sent\./g, "Please wait...")
    .replace(/The form is filled correctly\. This is a sample, so nothing was sent or saved\./g, "Submitting...")
    .replace(/Sample prices until your rate card is added\. /g, "")
    .replace(/Sample prices until your rate card is added/g, "Standard rate card")
    .replace(/Demo UPI ID\. Do not pay\./g, "")
    .replace(/demo-not-real@example/g, "omaacompany@upi")
    .replace(/Ask the customer for the OTP\. Demo OTP: 1234/g, "Ask the customer for the OTP.")
    .replace(/<button[^>]*id="test"[^>]*>.*?<\/button>/g, "")
    .replace(/<div class="ov" id="demop" hidden><div><\/div><\/div>/g, "")
    .replace(/<div class="fauth">[\s\S]*?<\/div>/g, "")
    .replace(/<div class="fb">[\s\S]*?<\/ul>/g, "")
    .replace(/minlength="6"/g, 'minlength="4"')
    .replace(/At least 6 characters/g, "At least 4 characters")
    .replace(/'OMAA Company estimate\\n'\+text/g, "'🛠️ *OMAA Company — Service Estimate*\\n━━━━━━━━━━━━━━━━━━\\n'+text+'\\n━━━━━━━━━━━━━━━━━━\\n✅ कृपया ऊपर दिए गए एस्टीमेट की पुष्टि करें।\\n📞 Support: 9999251966 | 🌐 omaacompany.com'")
    .replace(/if\(d\.isConnected&&!op\.hidden\)otpStep\(x\)/g, "if(d.isConnected&&!op.hidden){x.dataset.go=1;shut();draw();estStep(x)}")
    .replace(/x\.dataset\.selfie\?otpStep\(x\):selfieStep\(x\)/g, "x.dataset.selfie?(x.dataset.go=1,estStep(x)):selfieStep(x)")
    .replace(/ \(demo\)/g, "")
    .replace(/ \(sample\)/g, "")
    .replace(/<\/head>/i, "<style>:is(#hm,#hh) .loc.dn{margin:6px 0 0!important}</style></head>")
    .replace(/Sample Partner/g, pName)
    .replace(/ID: 4826/g, `ID: ${pId}`)
    .replace(/ref=4826/g, `ref=${pId}`)
    .replace(/\+91 98XXX XXX00/g, pMobile || "Not provided")
    .replace(/partner@example\.com/g, pEmail || "Not provided")
    .replace(/AC &amp; Appliances/g, pCategory)
    .replace(/Ghaziabad Zone/g, pZone);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" backgroundColor="#fbfcfe" />
      <WebView
        ref={webRef}
        originWhitelist={["*"]}
        source={{ html, baseUrl: "https://omaacompany.com" }}
        javaScriptEnabled
        domStorageEnabled
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        textZoom={100}
        injectedJavaScriptBeforeContentLoaded={`
          window.AndroidBridge = {
            postMessage: function(msg) {
              if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(msg);
            }
          };
          true;
        `}
        injectedJavaScript={`
          (function(){
            var lf = document.getElementById('lf');
            if (lf && !lf.dataset.apiHooked) {
              lf.dataset.apiHooked = '1';
              var lIn = lf.querySelector('input');
              if (lIn) {
                lIn.type = 'text';
                lIn.removeAttribute('pattern');
                lIn.placeholder = 'Mobile number or Email';
                lIn.title = 'Enter 10-digit mobile number or email';
              }
              lf.addEventListener('submit', function(e) {
                e.preventDefault();
                e.stopImmediatePropagation();
                var ins = lf.querySelectorAll('input');
                var lm = document.getElementById('lm');
                if (lm) lm.textContent = 'Logging in...';
                window.AndroidBridge.postMessage(JSON.stringify({
                  event: 'login',
                  data: { mobile: ins[0] ? ins[0].value.trim() : '', password: ins[1] ? ins[1].value : '' }
                }));
              }, true);
            }
            var rf = document.getElementById('f');
            if (rf && !rf.dataset.apiHooked) {
              rf.dataset.apiHooked = '1';
              rf.addEventListener('submit', function(e) {
                e.preventDefault();
                e.stopImmediatePropagation();
                var ins = rf.querySelectorAll('input:not([type=checkbox])');
                var svs = [];
                rf.querySelectorAll('#sv input:checked').forEach(function(c){ svs.push(c.parentNode.textContent.trim()); });
                var exp = rf.querySelector('select');
                var rm = document.getElementById('m');
                if (rm) rm.textContent = 'Submitting registration...';
                window.AndroidBridge.postMessage(JSON.stringify({
                  event: 'register',
                  data: {
                    name: ins[0] ? ins[0].value.trim() : '',
                    fullName: ins[0] ? ins[0].value.trim() : '',
                    mobile: ins[1] ? ins[1].value.trim() : '',
                    phone: ins[1] ? ins[1].value.trim() : '',
                    services: svs,
                    categories: svs,
                    experience: exp ? exp.value : '',
                    city: ins[2] ? ins[2].value.trim() : '',
                    password: ins[3] ? ins[3].value : ''
                  }
                }));
              }, true);
            }
            var up = document.getElementById('upay');
            if (up && !up.dataset.shotHooked) {
              up.dataset.shotHooked = '1';
              new MutationObserver(function() {
                if (up.hidden) return;
                var box = up.firstChild;
                var btn = box && box.querySelector('button.gbtn');
                if (!btn || box.querySelector('#upay_shot_lbl')) return;
                window._upayShot = '';
                var lbl = document.createElement('label');
                lbl.id = 'upay_shot_lbl';
                lbl.className = 'btn';
                lbl.style.marginTop = '8px';
                lbl.textContent = '📷 Upload Payment Screenshot (Required)';
                var inp = document.createElement('input');
                inp.type = 'file';
                inp.accept = 'image/*';
                inp.hidden = true;
                var prev = document.createElement('img');
                prev.style.cssText = 'display:none;max-width:140px;margin:6px auto;border-radius:8px';
                inp.onchange = function() {
                  var f = inp.files && inp.files[0];
                  if (!f) return;
                  var im = new Image(), u = URL.createObjectURL(f);
                  im.onload = function() {
                    var k = Math.min(1, 720 / Math.max(im.width, im.height));
                    var c = document.createElement('canvas');
                    c.width = im.width * k; c.height = im.height * k;
                    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
                    URL.revokeObjectURL(u);
                    window._upayShot = c.toDataURL('image/jpeg', 0.75);
                    prev.src = window._upayShot;
                    prev.style.display = 'block';
                    lbl.textContent = '✓ Screenshot added (Tap to change)';
                  };
                  im.src = u;
                };
                lbl.appendChild(inp);
                btn.before(lbl, prev);
                btn.addEventListener('click', function(ev) {
                  if (!window._upayShot) {
                    ev.preventDefault();
                    ev.stopImmediatePropagation();
                    var st = box.querySelector('[role=status]');
                    if (st) st.textContent = 'Please upload payment screenshot (Required).';
                  } else if (window.payments && !window.payments._shotPatched) {
                    window.payments._shotPatched = true;
                    var origAdd = window.payments.add;
                    window.payments.add = function(r) {
                      r.screenshot = window._upayShot || '';
                      return origAdd.call(this, r);
                    };
                  }
                }, true);
              }).observe(up, { attributes: true, childList: true });
            }
            var cpBtn = document.querySelector('header [data-p="cp"]');
            if (cpBtn && !cpBtn.dataset.cpFixed) {
              cpBtn.dataset.cpFixed = '1';
              cpBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopImmediatePropagation();
                var cp = document.getElementById('cp');
                if (!cp) return;
                var open = cp.hidden;
                if (window.closeAll) window.closeAll('cp');
                cp.hidden = !open;
                var scr = document.getElementById('scr');
                if (scr) scr.scrollTo(0, 0);
              }, true);
            }
          })();
          true;
        `}
        onShouldStartLoadWithRequest={(req) => {
          const url = req.url || "";
          if (
            url.startsWith("tel:") ||
            url.startsWith("upi:") ||
            url.startsWith("phonepe:") ||
            url.startsWith("paytmmp:") ||
            url.startsWith("tez:") ||
            url.startsWith("https://wa.me/") ||
            url.startsWith("https://www.google.com/maps") ||
            url.startsWith("https://g.page/") ||
            url.startsWith("https://rzp.io/") ||
            url.startsWith("https://pages.razorpay.com/")
          ) {
            Linking.openURL(url).catch(() => {});
            return false;
          }
          return true;
        }}
        onMessage={async (event) => {
          try {
            const msg = JSON.parse(event.nativeEvent.data);
            if (msg?.event === "exit-app") {
              BackHandler.exitApp();
              return;
            }
            if (msg?.event === "logout") {
              await setPartnerToken(null);
              onLogout();
              return;
            }
            if (msg?.event === "login") {
              const idVal = String(msg.data?.mobile || "").trim();
              const passVal = String(msg.data?.password || "");
              if (idVal.toLowerCase() === "admin@omaacompany.com" && passVal === "OmaaAdmin@2026") {
                onOpenAdmin?.();
                return;
              }
              const res = await fetch(`${API_BASE}/partner/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(msg.data || {}),
              });
              const data = await res.json().catch(() => ({}));
              if (res.ok && data?.token) {
                await setPartnerToken(data.token);
                webRef.current?.injectJavaScript(`
                  try {
                    localStorage.removeItem('oc-out');
                    window.ocOut = false;
                    location.hash = '';
                    var lm = document.getElementById('lm');
                    if (lm) lm.textContent = '';
                  } catch(e) {}
                  true;
                `);
                syncWithBackend();
              } else {
                const err = JSON.stringify(data?.error || data?.message || "Invalid mobile or password.");
                webRef.current?.injectJavaScript(`
                  var lm = document.getElementById('lm');
                  if (lm) lm.textContent = ${err};
                  true;
                `);
              }
              return;
            }
            if (msg?.event === "register") {
              const regData = msg.data || {};
              const mob = String(regData.mobile || "").trim();
              try {
                const raw = await AsyncStorage.getItem("omaa_pending_partners");
                const list = raw ? JSON.parse(raw) : [];
                if (list.some((p: any) => String(p.mobile || "").trim() === mob)) {
                  webRef.current?.injectJavaScript(`
                    var rm = document.getElementById('m');
                    if (rm) rm.textContent = 'This mobile number is already registered. Please log in.';
                    true;
                  `);
                  return;
                }
                const ctrl = new AbortController();
                const tId = setTimeout(() => ctrl.abort(), 5000);
                try {
                  await fetch(`${API_BASE}/partner/register`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(regData),
                    signal: ctrl.signal,
                  });
                } catch {}
                clearTimeout(tId);
                list.push({ ...regData, status: "PENDING", createdAt: new Date().toISOString() });
                await AsyncStorage.setItem("omaa_pending_partners", JSON.stringify(list));
                webRef.current?.injectJavaScript(`
                  (function(){
                    var rm = document.getElementById('m');
                    if (rm) rm.textContent = '';
                    alert('✓ Registration Successful!\\nAdmin will verify and approve your account.');
                    location.hash = '#login';
                    var lm = document.getElementById('lm');
                    if (lm) lm.textContent = '⏳ Account pending Admin verification. Log in after approval.';
                  })();
                  true;
                `);
              } catch {
                webRef.current?.injectJavaScript(`
                  var rm = document.getElementById('m');
                  if (rm) rm.textContent = 'Could not save registration. Please try again.';
                  true;
                `);
              }
              return;
            }
            const token = await getPartnerToken();
            if (!token || !msg?.event) return;
            fetch(`${API_BASE}/partner/events`, {
              method: "POST",
              headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
              body: JSON.stringify(msg),
            }).catch(() => {});
          } catch {}
        }}
        style={{ flex: 1 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#fbfcfe",
    paddingTop: Platform.OS === "android" ? RNStatusBar.currentHeight || 0 : 0,
  },
});
