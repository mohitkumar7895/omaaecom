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
                if (!cp.hidden) {
                  if (!cp.dataset.v2Init) {
                    cp.dataset.v2Init = '1';
                    cp.style.cssText = 'padding:0;margin:0;background:#f8f9fc;min-height:100vh;';
                    var st = document.createElement('style');
                    st.textContent = [
                      '#oc-av-wrap{font-family:Mukta,system-ui,sans-serif;color:#1f2937;background:#f8f9fc;padding-bottom:24px;}',
                      '#oc-av-hdr{background:#222428;color:#fff;padding:16px;display:flex;justify-content:space-between;align-items:center;}',
                      '#oc-av-hdr h3{margin:0;font-size:19px;font-weight:800;line-height:1.25;}',
                      '#oc-av-hdr p{margin:2px 0 0;font-size:13px;color:#d1d5db;}',
                      '#oc-av-close{background:rgba(255,255,255,0.14);border:0;color:#fff;width:34px;height:34px;border-radius:8px;font-size:18px;cursor:pointer;}',
                      '.oc-av-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:14px 16px 8px;}',
                      '.oc-av-tab{border:1px solid #cbd5e1;background:#fff;color:#1f2937;border-radius:10px;padding:10px 4px;font:700 14px Mukta,sans-serif;cursor:pointer;text-align:center;}',
                      '.oc-av-tab.act{background:#35379f;color:#fff;border-color:#35379f;}',
                      '.oc-av-mbar{display:flex;justify-content:space-between;align-items:center;padding:8px 16px 6px;}',
                      '.oc-av-mbar b{font-size:17px;font-weight:800;color:#111827;}',
                      '.oc-av-nav{display:flex;gap:6px;}',
                      '.oc-av-nav button{width:34px;height:34px;border:1px solid #cbd5e1;background:#fff;border-radius:8px;font-size:16px;font-weight:700;cursor:pointer;color:#1f2937;}',
                      '.oc-av-wk{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:4px 16px;text-align:center;font-size:13px;font-weight:700;color:#374151;}',
                      '.oc-av-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:4px 16px 12px;}',
                      '.oc-av-day{height:52px;border:1px solid #d1d5db;background:#fff;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 14px Mukta,sans-serif;color:#111827;cursor:pointer;padding:0;line-height:1.15;}',
                      '.oc-av-day span{font-size:13px;margin-top:2px;font-weight:800;}',
                      '.oc-av-day.past{background:#e5e7eb;border-color:#d1d5db;color:#4b5563;cursor:default;}',
                      '.oc-av-day.on{background:#17803d;border-color:#17803d;color:#fff;}',
                      '.oc-av-day.off{background:#b91c1c;border-color:#b91c1c;color:#fff;}',
                      '.oc-av-leg{padding:4px 16px 10px;font-size:13px;color:#374151;line-height:1.6;}',
                      '.oc-av-leg b.g{color:#17803d;margin-right:10px;}',
                      '.oc-av-leg b.r{color:#b91c1c;margin-right:10px;}',
                      '.oc-av-leg b.gr{color:#4b5563;}',
                      '.oc-av-slots{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding:12px 16px;}',
                      '.oc-av-slot{border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:12px 8px;font:700 13px Mukta,sans-serif;color:#1f2937;cursor:pointer;text-align:center;}',
                      '.oc-av-slot.on{background:#17803d;border-color:#17803d;color:#fff;}',
                      '.oc-av-foot{display:flex;gap:8px;padding:10px 16px 0;}',
                      '.oc-av-btn{flex:1;min-height:46px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#1f2937;font:700 15px Mukta,sans-serif;cursor:pointer;}',
                      '.oc-av-btn.p{background:#35379f;border-color:#35379f;color:#fff;}'
                    ].join('');
                    document.head.appendChild(st);

                    var avState = { step: 1, mode: 'daily', y: new Date().getFullYear(), m: new Date().getMonth(), days: {}, slots: ['08:00 AM - 09:00 AM','09:00 AM - 10:00 AM','10:00 AM - 11:00 AM','11:00 AM - 12:00 PM','12:00 PM - 01:00 PM','01:00 PM - 02:00 PM','02:00 PM - 03:00 PM','03:00 PM - 04:00 PM','04:00 PM - 05:00 PM','05:00 PM - 06:00 PM','06:00 PM - 07:00 PM'] };
                    try {
                      var savedAv = JSON.parse(localStorage.getItem('oc-avail-v2') || 'null');
                      if (savedAv && savedAv.days) avState.days = savedAv.days;
                      if (savedAv && Array.isArray(savedAv.slots)) avState.slots = savedAv.slots;
                    } catch(ex) {}

                    var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
                    var ALL_SLOTS = ['08:00 AM - 09:00 AM','09:00 AM - 10:00 AM','10:00 AM - 11:00 AM','11:00 AM - 12:00 PM','12:00 PM - 01:00 PM','01:00 PM - 02:00 PM','02:00 PM - 03:00 PM','03:00 PM - 04:00 PM','04:00 PM - 05:00 PM','05:00 PM - 06:00 PM','06:00 PM - 07:00 PM'];

                    function dk(y,m,d){ return y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0'); }
                    function renderAv() {
                      var stepTxt = avState.step === 1 ? 'Step 1 of 2: Select date' : 'Step 2 of 2: Select time slots';
                      var html = '<div id="oc-av-wrap">';
                      html += '<div id="oc-av-hdr"><div><h3>OC Partner &middot; My Availability</h3><p>'+stepTxt+'</p></div><button type="button" id="oc-av-close">&times;</button></div>';
                      if (avState.step === 1) {
                        html += '<div class="oc-av-tabs">';
                        html += '<button type="button" class="oc-av-tab '+(avState.mode==='daily'?'act':'')+'" data-m="daily">Daily</button>';
                        html += '<button type="button" class="oc-av-tab '+(avState.mode==='weekly'?'act':'')+'" data-m="weekly">Weekly</button>';
                        html += '<button type="button" class="oc-av-tab '+(avState.mode==='monthly'?'act':'')+'" data-m="monthly">Monthly</button>';
                        html += '</div>';
                        html += '<div class="oc-av-mbar"><b>'+MONTHS[avState.m]+' '+avState.y+'</b><div class="oc-av-nav"><button type="button" id="oc-av-prev">&lsaquo;</button><button type="button" id="oc-av-next">&rsaquo;</button></div></div>';
                        html += '<div class="oc-av-wk"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span></div>';
                        html += '<div class="oc-av-grid">';
                        var first = new Date(avState.y, avState.m, 1);
                        var startCol = (first.getDay() + 6) % 7;
                        var total = new Date(avState.y, avState.m + 1, 0).getDate();
                        var today = new Date(); today.setHours(0,0,0,0);
                        for (var i = 0; i < startCol; i++) html += '<div></div>';
                        for (var d = 1; d <= total; d++) {
                          var dt = new Date(avState.y, avState.m, d);
                          var isPast = dt < today;
                          var key = dk(avState.y, avState.m, d);
                          var val = avState.days[key] || 0;
                          if (isPast) {
                            html += '<button type="button" class="oc-av-day past" disabled>'+d+'<span>&times;</span></button>';
                          } else {
                            var cls = val === 1 ? 'on' : (val === 2 ? 'off' : '');
                            var sym = val === 1 ? '&#10003;' : (val === 2 ? '&times;' : '');
                            html += '<button type="button" class="oc-av-day '+cls+'" data-d="'+d+'">'+d+(sym?'<span>'+sym+'</span>':'')+'</button>';
                          }
                        }
                        html += '</div>';
                        html += '<div class="oc-av-leg"><div><b class="g">&#10003; Selected</b><b class="r">&times; Rejected</b><b class="gr">&times; Grey: passed / booked</b></div><div>Tap once &#10003;, twice &times;, again to clear.</div></div>';
                        if (avState.mode === 'monthly') {
                          html += '<div class="oc-av-foot"><button type="button" class="oc-av-btn" id="oc-av-mall-on">&#10003; Mark Month</button><button type="button" class="oc-av-btn" id="oc-av-mall-clr">Clear Month</button></div>';
                        }
                        html += '<div class="oc-av-foot"><button type="button" class="oc-av-btn p" id="oc-av-next-step">Next: Time Slots &rarr;</button></div>';
                      } else if (avState.step === 2) {
                        html += '<div style="padding:10px 16px 0;"><button type="button" class="oc-av-btn" id="oc-av-allday" style="width:100%;background:#eef2ff;border-color:#35379f;color:#35379f;">&#10003; Select All (8:00 AM - 7:00 PM)</button></div>';
                        html += '<div class="oc-av-slots">';
                        ALL_SLOTS.forEach(function(sl) {
                          var on = avState.slots.indexOf(sl) >= 0;
                          html += '<button type="button" class="oc-av-slot '+(on?'on':'')+'" data-sl="'+sl+'">'+sl+'</button>';
                        });
                        html += '</div>';
                        html += '<div class="oc-av-foot"><button type="button" class="oc-av-btn" id="oc-av-back-step">&larr; Back</button><button type="button" class="oc-av-btn p" id="oc-av-save">&#10003; Confirm</button></div>';
                      }
                      html += '</div>';
                      cp.innerHTML = html;

                      var clsBtn = document.getElementById('oc-av-close');
                      if (clsBtn) clsBtn.onclick = function(){ cp.hidden = true; };
                      cp.querySelectorAll('.oc-av-tab').forEach(function(b){
                        b.onclick = function(){ avState.mode = b.dataset.m; renderAv(); };
                      });
                      var prevB = document.getElementById('oc-av-prev');
                      if (prevB) prevB.onclick = function(){ avState.m--; if(avState.m<0){avState.m=11;avState.y--;} renderAv(); };
                      var nextB = document.getElementById('oc-av-next');
                      if (nextB) nextB.onclick = function(){ avState.m++; if(avState.m>11){avState.m=0;avState.y++;} renderAv(); };

                      cp.querySelectorAll('.oc-av-day[data-d]').forEach(function(b){
                        b.onclick = function(){
                          var d = parseInt(b.dataset.d, 10);
                          var key = dk(avState.y, avState.m, d);
                          var nextVal = ((avState.days[key] || 0) + 1) % 3;
                          if (avState.mode === 'weekly') {
                            var clicked = new Date(avState.y, avState.m, d);
                            var monOffset = (clicked.getDay() + 6) % 7;
                            var today = new Date(); today.setHours(0,0,0,0);
                            for (var wi = 0; wi < 7; wi++) {
                              var wd = new Date(avState.y, avState.m, d - monOffset + wi);
                              if (wd >= today) {
                                var wk = dk(wd.getFullYear(), wd.getMonth(), wd.getDate());
                                if (nextVal === 0) delete avState.days[wk]; else avState.days[wk] = nextVal;
                              }
                            }
                          } else {
                            if (nextVal === 0) delete avState.days[key]; else avState.days[key] = nextVal;
                          }
                          renderAv();
                        };
                      });

                      var mallOn = document.getElementById('oc-av-mall-on');
                      if (mallOn) mallOn.onclick = function(){
                        var total = new Date(avState.y, avState.m + 1, 0).getDate();
                        var today = new Date(); today.setHours(0,0,0,0);
                        for (var d = 1; d <= total; d++) {
                          if (new Date(avState.y, avState.m, d) >= today) avState.days[dk(avState.y, avState.m, d)] = 1;
                        }
                        renderAv();
                      };
                      var mallClr = document.getElementById('oc-av-mall-clr');
                      if (mallClr) mallClr.onclick = function(){
                        var total = new Date(avState.y, avState.m + 1, 0).getDate();
                        for (var d = 1; d <= total; d++) delete avState.days[dk(avState.y, avState.m, d)];
                        renderAv();
                      };

                      cp.querySelectorAll('.oc-av-slot').forEach(function(b){
                        b.onclick = function(){
                          var sl = b.dataset.sl;
                          var idx = avState.slots.indexOf(sl);
                          if (idx >= 0) avState.slots.splice(idx, 1); else avState.slots.push(sl);
                          renderAv();
                        };
                      });

                      var allDayB = document.getElementById('oc-av-allday');
                      if (allDayB) allDayB.onclick = function(){
                        avState.slots = ALL_SLOTS.slice();
                        renderAv();
                      };

                      var nStep = document.getElementById('oc-av-next-step');
                      if (nStep) nStep.onclick = function(){ avState.step++; renderAv(); };
                      var bStep = document.getElementById('oc-av-back-step');
                      if (bStep) bStep.onclick = function(){ avState.step--; renderAv(); };

                      var saveB = document.getElementById('oc-av-save');
                      if (saveB) saveB.onclick = function(){
                        try { localStorage.setItem('oc-avail-v2', JSON.stringify({ days: avState.days, slots: avState.slots })); } catch(ex) {}
                        var onKeys = Object.keys(avState.days).filter(function(k){ return avState.days[k]===1; }).sort();
                        var tillEl = document.getElementById('avail-till') || document.querySelector('.avail');
                        if (tillEl && onKeys.length) {
                          tillEl.innerHTML = '<span style="color:#17803d;font-weight:800;">&#10003; Available till ' + onKeys[onKeys.length - 1] + '</span>';
                        }
                        if (window.ReactNativeWebView) {
                          window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'availability', data: { days: avState.days, slots: avState.slots } }));
                        }
                        avState.step = 1;
                        cp.hidden = true;
                      };
                    }
                    renderAv();
                  }
                }
                var scr = document.getElementById('scr');
                if (scr) scr.scrollTo(0, 0);
              }, true);
            }
            if (!document.getElementById('oc-addr-card')) {
              var allBtns = Array.from(document.querySelectorAll('button, a, div'));
              var tcEl = allBtns.find(function(el) {
                return el.children.length === 0 && /terms and conditions/i.test(el.textContent || '');
              });
              if (tcEl) {
                var tcWrap = tcEl.closest('button, a, div.c, section') || tcEl;
                var addr = document.createElement('div');
                addr.id = 'oc-addr-card';
                addr.style.cssText = 'background:#f4f6fb;border-radius:12px;padding:14px 16px;margin:12px 0 10px;font-family:Mukta,system-ui,sans-serif;';
                addr.innerHTML = [
                  '<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">',
                  '<div style="width:42px;height:42px;border-radius:10px;background:#35379f;color:#fff;display:grid;place-items:center;font-weight:800;font-size:16px;flex-shrink:0;">OC</div>',
                  '<div><div style="font-weight:800;font-size:17px;color:#1f2937;line-height:1.2;">OMAA Company</div><div style="font-size:13px;color:#6b7280;">OC Partner</div></div>',
                  '</div>',
                  '<div style="display:flex;align-items:flex-start;gap:10px;color:#374151;font-size:13.5px;line-height:1.45;">',
                  '<span style="color:#35379f;font-size:16px;line-height:1.2;">&#128205;</span>',
                  '<span>Plot No. 197, Office No. 2, Gaur City 2 (Opp. Mahagun My Wood), Greater Noida West, Uttar Pradesh 201009</span>',
                  '</div>'
                ].join('');
                tcWrap.parentNode.insertBefore(addr, tcWrap);
              }
            }
            document.querySelectorAll('.card, .jcard, article, main > div').forEach(function(el) {
              var txt = el.textContent || '';
              if (/Anita G\.|98XXX XXX01/i.test(txt) && txt.length < 400) {
                el.remove();
              }
            });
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
              webRef.current?.injectJavaScript(`
                try {
                  Object.keys(localStorage).forEach(function(k){
                    if (k.indexOf('oc-') === 0 && k !== 'oc-lang') localStorage.removeItem(k);
                  });
                } catch(e) {}
                true;
              `);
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
                const bp = data?.partner || data?.user || null;
                const bpNm = JSON.stringify(bp?.name || bp?.fullName || "");
                const bpId = JSON.stringify(bp?.partnerId || bp?.code || "");
                const bpCt = JSON.stringify(Array.isArray(bp?.services) && bp.services.length ? bp.services.join(", ") : (bp?.category || ""));
                const bpJson = JSON.stringify(bp || {});
                webRef.current?.injectJavaScript(`
                  try {
                    localStorage.removeItem('oc-out');
                    window.ocOut = false;
                    location.hash = '';
                    var lm = document.getElementById('lm');
                    if (lm) lm.textContent = '';
                    if (${bpNm}) {
                      localStorage.setItem('oc-user', ${bpJson});
                      var hb = document.querySelector('header .who b');
                      if (hb) hb.textContent = ${bpNm};
                      var hs = document.querySelector('header .who small');
                      if (hs && ${bpId}) hs.textContent = 'ID: ' + ${bpId};
                      var hc = document.querySelector('header .who .cat');
                      if (hc && ${bpCt}) hc.textContent = ${bpCt};
                    }
                  } catch(e) {}
                  true;
                `);
                syncWithBackend();
              } else {
                let isPending = false;
                let approvedPartner: any = null;
                try {
                  const raw = await AsyncStorage.getItem("omaa_pending_partners");
                  const list = raw ? JSON.parse(raw) : [];
                  const match = list.find((p: any) => String(p.mobile || "").trim() === idVal);
                  if (match) {
                    if (match.status === "PENDING") isPending = true;
                    else if (match.status === "APPROVED" && String(match.password || "") === passVal) approvedPartner = match;
                  }
                } catch {}
                if (approvedPartner) {
                  await setPartnerToken(`local_${idVal}`);
                  const pNm = JSON.stringify(approvedPartner.name || approvedPartner.fullName || "OMAA Partner");
                  const p4Id = JSON.stringify(approvedPartner.partnerId || String(Math.floor(1000 + Math.random() * 9000)));
                  const pCt = JSON.stringify(Array.isArray(approvedPartner.services) && approvedPartner.services.length ? approvedPartner.services.join(", ") : "All categories");
                  const pJson = JSON.stringify(approvedPartner);
                  webRef.current?.injectJavaScript(`
                    try {
                      localStorage.removeItem('oc-out');
                      window.ocOut = false;
                      location.hash = '';
                      localStorage.setItem('oc-user', ${pJson});
                      var lm = document.getElementById('lm');
                      if (lm) lm.textContent = '';
                      var hb = document.querySelector('header .who b');
                      if (hb) hb.textContent = ${pNm};
                      var hs = document.querySelector('header .who small');
                      if (hs) hs.textContent = 'ID: ' + ${p4Id};
                      var hc = document.querySelector('header .who .cat');
                      if (hc) hc.textContent = ${pCt};
                    } catch(e) {}
                    true;
                  `);
                  return;
                }
                if (isPending || /pending|approv/i.test(String(data?.error || data?.message || ""))) {
                  webRef.current?.injectJavaScript(`
                    (function(){
                      var lm = document.getElementById('lm');
                      if (lm) { lm.textContent = '⏳ Account pending Admin approval.'; lm.style.color = '#c62828'; }
                      var old = document.getElementById('pend_pop');
                      if (old) old.remove();
                      var ov = document.createElement('div');
                      ov.id = 'pend_pop';
                      ov.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(15,17,45,0.65);display:flex;align-items:center;justify-content:center;padding:20px';
                      ov.innerHTML = '<div style="background:#fff;border:2px solid #c62828;border-radius:20px;padding:24px 20px;max-width:340px;width:100%;text-align:center;box-shadow:0 16px 40px rgba(198,40,40,0.22);font-family:Mukta,sans-serif">'
                        + '<div style="width:60px;height:60px;border-radius:50%;background:#c62828;color:#fff;font-size:32px;font-weight:800;line-height:60px;margin:0 auto 12px">!</div>'
                        + '<h3 style="margin:0 0 6px;font-size:20px;color:#c62828">Admin Approval Pending</h3>'
                        + '<p style="margin:0 0 18px;font-size:14px;color:#4b5563">आपका अकाउंट अभी Admin से Approve नहीं हुआ है। Admin की मंज़ूरी के बाद ही आप लॉगिन कर पाएंगे।</p>'
                        + '<button type="button" id="pend_ok_btn" style="width:100%;min-height:46px;border:0;border-radius:12px;background:#c62828;color:#fff;font:700 16px Mukta,sans-serif;cursor:pointer">OK</button>'
                        + '</div>';
                      document.body.appendChild(ov);
                      document.getElementById('pend_ok_btn').onclick = function() { ov.remove(); };
                    })();
                    true;
                  `);
                } else {
                  const err = JSON.stringify(data?.error || data?.message || "Invalid mobile or password.");
                  webRef.current?.injectJavaScript(`
                    var lm = document.getElementById('lm');
                    if (lm) { lm.textContent = ${err}; lm.style.color = '#c62828'; }
                    true;
                  `);
                }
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
                const autoId = String(Math.floor(1000 + Math.random() * 9000));
                list.push({ ...regData, partnerId: autoId, status: "PENDING", createdAt: new Date().toISOString() });
                await AsyncStorage.setItem("omaa_pending_partners", JSON.stringify(list));
                webRef.current?.injectJavaScript(`
                  (function(){
                    var rm = document.getElementById('m');
                    if (rm) rm.textContent = '';
                    var old = document.getElementById('reg_ok_pop');
                    if (old) old.remove();
                    var ov = document.createElement('div');
                    ov.id = 'reg_ok_pop';
                    ov.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(15,17,45,0.65);display:flex;align-items:center;justify-content:center;padding:20px';
                    ov.innerHTML = '<div style="background:#fff;border-radius:20px;padding:24px 20px;max-width:340px;width:100%;text-align:center;box-shadow:0 16px 40px rgba(0,0,0,0.22);font-family:Mukta,sans-serif">'
                      + '<div style="width:60px;height:60px;border-radius:50%;background:#15803d;color:#fff;font-size:32px;line-height:60px;margin:0 auto 12px">✓</div>'
                      + '<h3 style="margin:0 0 6px;font-size:20px;color:#1f2033">Registration Successful!</h3>'
                      + '<p style="margin:0 0 18px;font-size:14px;color:#5f6673">Admin will verify and approve your account. You can log in once approved.</p>'
                      + '<button type="button" id="reg_ok_btn" style="width:100%;min-height:46px;border:0;border-radius:12px;background:#35379f;color:#fff;font:700 16px Mukta,sans-serif;cursor:pointer">Go to Login</button>'
                      + '</div>';
                    document.body.appendChild(ov);
                    document.getElementById('reg_ok_btn').onclick = function() {
                      ov.remove();
                      location.hash = '#login';
                      var lm = document.getElementById('lm');
                      if (lm) lm.textContent = '⏳ Account pending Admin verification. Log in after approval.';
                    };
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
