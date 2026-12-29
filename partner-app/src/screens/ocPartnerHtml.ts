export const OC_PARTNER_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>OC Partner: Service Provider Home</title>
<meta name="claude:search" content="A demo mobile app for home appliance repair partners. Accept a ringing job alert, share an estimate on WhatsApp, upload work proof, take payment, manage a wallet, mark availability and see job history. Home shows the time in hours and minutes with a time-of-day greeting.">
<link href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;800&display=swap" rel="stylesheet">
<style>
:root{box-sizing:border-box;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0);--blue:#35379f;--ink:#242426;--bg:#fbfcfe;--soft:#eceefa;--card:#fff}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--ink:#eef0ff;--bg:#121326;--soft:#1d1f3b;--card:#191b33}}
:root[data-theme=dark]{--ink:#eef0ff;--bg:#121326;--soft:#1d1f3b;--card:#191b33}
*{box-sizing:border-box;margin:0}
body{background:var(--bg);color:var(--ink);font:16px/1.55 Mukta,system-ui,sans-serif;max-width:430px;margin:0 auto;min-height:100vh;box-shadow:0 0 0 1px var(--soft)}
.w{padding:0 16px}
header{display:flex;justify-content:space-between;align-items:center;padding-top:16px;padding-bottom:16px}
.logo{display:flex;gap:10px;align-items:center;font-weight:800;font-size:24px}
.logo i{background:var(--blue);color:#fff;font-style:normal;width:42px;height:42px;border-radius:9px;display:grid;place-items:center;font-size:20px}
.logo b{color:var(--blue)}
:root[data-theme=dark] .logo b{color:#aeb1ff}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .logo b{color:#aeb1ff}}
.btn{display:inline-block;background:var(--blue);color:#fff;border:0;border-radius:9px;padding:10px 22px;font:600 17px Mukta,sans-serif;text-decoration:none;cursor:pointer}
.hero{background:var(--blue);color:#fff;padding:32px 0}
h1{font-size:32px;line-height:1.2;font-weight:800;max-width:14em}
.hero p{margin:16px 0 28px;max-width:34em}
.hero .btn{background:#fff;color:#35379f}
section{padding-top:32px}
h2{font-size:23px;margin-bottom:12px}
.g{display:grid;gap:10px}
.g div{background:var(--soft);border-radius:12px;padding:18px}
.g h3{font-size:19px}
.chips{display:flex;flex-wrap:wrap;gap:10px;list-style:none;padding:0}
.chips li{border:2px solid var(--blue);border-radius:30px;padding:5px 18px}
form{background:var(--card);border:1px solid var(--soft);border-radius:14px;padding:22px;display:grid;gap:12px;width:100%}.hero .btn,form .btn{width:100%;text-align:center;min-height:48px}input,select{min-height:48px;width:100%}.bar{position:sticky;bottom:0;background:var(--card);border-top:1px solid var(--soft);padding:10px 16px}.bar .btn{display:block;text-align:center}header .btn{font-size:15px;padding:8px 14px}
label{display:grid;gap:4px;font-weight:600}
input,select{font:inherit;padding:9px;border-radius:8px;border:1px solid #8a8db5;background:var(--bg);color:var(--ink)}
.r{display:flex;gap:8px}.ic{width:46px;height:46px;border-radius:50%;border:0;background:var(--soft);color:var(--ink);display:grid;place-items:center;cursor:pointer}.ic svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.pn{padding-bottom:16px}[hidden]{display:none}#cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:8px;text-align:center}#cal button{font:inherit;height:40px;border:0;border-radius:8px;background:var(--soft);color:var(--ink)}#cal button{padding:0;font-size:14px}#slots{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}#slots p{grid-column:1/-1}#slots button{font:inherit;min-height:44px;border:0;border-radius:8px;background:var(--soft);color:var(--ink)}#cal button.on,#slots button.on{background:#17803d;color:#fff}#cal button.past,#slots button.past{opacity:.45;color:#d33}#prev,#next{width:40px;height:40px;border:0;border-radius:8px;background:var(--soft);color:var(--ink);font-size:22px}#prev:disabled{opacity:.3}
.ic.ok{position:relative}.ic.ok::after{content:'✓';position:absolute;right:-3px;bottom:-3px;width:20px;height:20px;border-radius:50%;background:#17803d;color:#fff;font:800 13px/20px sans-serif}
#job,#hist{position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px}#job[hidden],#hist[hidden]{display:none}#job>div,#hist>div{background:var(--card);width:100%;max-width:398px;border-radius:20px;padding:22px 16px;text-align:center}#tm{font-size:48px;font-weight:800}#track{position:relative;height:64px;border-radius:32px;background:var(--soft);line-height:64px;font-weight:600}#knob{position:absolute;left:4px;top:4px;width:56px;height:56px;border:0;border-radius:50%;background:#17803d;color:#fff;font-size:30px;cursor:grab;touch-action:none}
#hist>div{max-height:80%;overflow:auto}#hl{list-style:none;padding:0;margin:12px 0;text-align:left}#hl li{padding:10px 0;border-bottom:1px solid var(--soft)}
#greet{display:flex;justify-content:space-between;align-items:center;gap:12px;border-radius:18px;padding:18px;color:#fff;background:linear-gradient(150deg,#23256e,#11122f)}#greet.am{background:linear-gradient(150deg,#35379f,#1f6fb8)}#greet.pm{background:linear-gradient(150deg,#35379f,#8a4a9e)}#greet div{display:grid}#gr{font-size:23px}#ck{font-size:28px;font-weight:800;font-variant-numeric:tabular-nums}.wx{text-align:center;font-size:30px}.wx strong{font-size:26px}.wx small{font-size:12px}
.who{display:grid;flex:1;min-width:0;padding:0 8px;line-height:1.25;font-size:13px}.who b{font-size:14px}header .r{gap:4px}header .ic{width:42px;height:42px;flex:none}
footer{margin-top:56px;background:var(--soft);padding:24px 0}
.page{position:fixed;inset:0;z-index:5;max-width:430px;margin:auto;overflow:auto;background:var(--soft);padding-bottom:32px}.page[hidden]{display:none}
.top{background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20360%20150%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22w%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23fff%22/%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23cfd5e6%22/%3E%3C/linearGradient%3E%3ClinearGradient%20id%3D%22m%22%20x2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23eef1f6%22/%3E%3Cstop%20offset%3D%22.5%22%20stop-color%3D%22%23b9c1d1%22/%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%238f98ac%22/%3E%3C/linearGradient%3E%3CradialGradient%20id%3D%22g%22%20cx%3D%22.35%22%20cy%3D%22.3%22%3E%3Cstop%20stop-color%3D%22%238ed0ff%22/%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2314356b%22/%3E%3C/radialGradient%3E%3C/defs%3E%3Cellipse%20cx%3D%22180%22%20cy%3D%22142%22%20rx%3D%22170%22%20ry%3D%227%22%20fill%3D%22%23000%22%20opacity%3D%22.2%22/%3E%3Crect%20x%3D%22142%22%20y%3D%226%22%20width%3D%2274%22%20height%3D%22136%22%20rx%3D%228%22%20fill%3D%22url%28%23m%29%22/%3E%3Cpath%20d%3D%22M142%2054h74%22%20stroke%3D%22%2369728a%22%20stroke-width%3D%222%22/%3E%3Cpath%20d%3D%22M152%2022v22M152%2066v36%22%20stroke%3D%22%234d556b%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22/%3E%3Crect%20x%3D%228%22%20y%3D%2234%22%20width%3D%22118%22%20height%3D%2242%22%20rx%3D%2212%22%20fill%3D%22url%28%23w%29%22/%3E%3Cpath%20d%3D%22M18%2064h98%22%20stroke%3D%22%2359627a%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22/%3E%3Ccircle%20cx%3D%22108%22%20cy%3D%2247%22%20r%3D%223%22%20fill%3D%22%232ecc71%22/%3E%3Cpath%20d%3D%22M32%2086q-8%2012%200%2022M66%2086q-8%2012%200%2022M100%2086q-8%2012%200%2022%22%20fill%3D%22none%22%20stroke%3D%22%239fdcff%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22/%3E%3Crect%20x%3D%22236%22%20y%3D%2242%22%20width%3D%22108%22%20height%3D%22100%22%20rx%3D%2210%22%20fill%3D%22url%28%23w%29%22/%3E%3Cpath%20d%3D%22M236%2066h108%22%20stroke%3D%22%23aab2c6%22/%3E%3Crect%20x%3D%22246%22%20y%3D%2250%22%20width%3D%2234%22%20height%3D%229%22%20rx%3D%223%22%20fill%3D%22%2335379f%22/%3E%3Ccircle%20cx%3D%22324%22%20cy%3D%2254%22%20r%3D%227%22%20fill%3D%22url%28%23m%29%22/%3E%3Ccircle%20cx%3D%22290%22%20cy%3D%22103%22%20r%3D%2231%22%20fill%3D%22url%28%23m%29%22/%3E%3Ccircle%20cx%3D%22290%22%20cy%3D%22103%22%20r%3D%2223%22%20fill%3D%22url%28%23g%29%22/%3E%3Cpath%20d%3D%22M274%2098q5-12%2018-13%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%223%22%20opacity%3D%22.7%22%20stroke-linecap%3D%22round%22/%3E%3C/svg%3E") center bottom 44px/88% no-repeat,linear-gradient(160deg,#4a4cc4,#23256e);color:#fff;text-align:center;padding:calc(14px + env(safe-area-inset-top,0px)) 16px 210px;position:relative}
.top a{position:absolute;left:16px;color:#fff;text-decoration:none;font-weight:600}.top .logo{justify-content:center;margin-top:34px}.top .logo i{background:#fff;color:#35379f}.page .top .logo b{color:#fff}.top h2{margin:6px 0 0;font-size:24px}
.page form{position:relative;margin:-28px 16px 16px;border:0;box-shadow:0 10px 30px rgba(35,37,110,.18);gap:14px}.page>p{text-align:center}.page>p a{color:inherit;font-weight:800}.page input:focus,.page select:focus{outline:3px solid #6668c8}
#sv{border:0;padding:0;display:grid;gap:6px}#sv legend{font-weight:600;margin-bottom:6px}#sv label{display:flex;align-items:center;gap:10px;background:var(--soft);border-radius:8px;padding:0 12px;min-height:44px;font-weight:400}#sv input{width:20px;height:20px;min-height:0;accent-color:#35379f}
#so{font:inherit;text-align:left;min-height:48px;padding:8px 12px;border-radius:8px;border:1px solid #8a8db5;background:var(--bg);color:var(--ink)}#sv{position:fixed;z-index:8;top:50%;left:50%;transform:translate(-50%,-50%);width:min(340px,92%);max-height:85%;overflow:auto;margin:0;padding:16px;border-radius:16px;background:var(--card);box-shadow:0 0 0 100vmax rgba(0,0,0,.6)}#sv[hidden]{display:none}#sv legend{float:left;width:100%}
:is(#hm,#hh) li{background:var(--soft);border-radius:12px;padding:12px 14px;margin-bottom:10px}
#tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}#tabs button,.act button{font:600 15px Mukta,sans-serif;min-height:44px;border-radius:9px;border:2px solid #6668c8;background:none;color:var(--ink)}#tabs button[aria-pressed=true]{background:#35379f;color:#fff}.act{display:flex;gap:8px;margin-top:8px}.act button{flex:1}
#tabs{display:flex;justify-content:space-between;gap:4px;border-bottom:1px solid var(--soft)}#tabs button{border:0;border-radius:0;border-bottom:3px solid transparent;padding:0 1px;font-size:13px;white-space:nowrap}#tabs button[aria-pressed=true]{background:none;color:var(--ink);border-bottom-color:#6668c8}
:is(#hm,#hh) li{position:relative;padding-right:48px}:is(#hm,#hh) summary{position:absolute;top:4px;right:4px;width:44px;height:44px;line-height:44px;text-align:center;font-size:24px;font-weight:800;list-style:none;cursor:pointer}:is(#hm,#hh) summary::-webkit-details-marker{display:none}.act{display:grid;gap:0;margin-top:8px;border-top:1px solid #8a8db5}.act button{border:0;border-radius:0;text-align:left}
:root{--g:#17803d;--o:#b45309;--x:#c62828}header .ic{background:#35379f;color:#fff}header .ic[data-p=np]{background:var(--o)}header .ic.ok::after{border:2px solid var(--bg)}#tabs button:nth-child(1){color:#5b5ed0}#tabs button:nth-child(2){color:var(--g)}#tabs button:nth-child(3){color:var(--x)}#tabs button:nth-child(4){color:var(--o)}#tabs button[aria-pressed=true]{color:inherit;border-bottom-color:currentColor}#tabs button:nth-child(1)[aria-pressed=true]{color:#5b5ed0}#tabs button:nth-child(2)[aria-pressed=true]{color:var(--g)}#tabs button:nth-child(3)[aria-pressed=true]{color:var(--x)}#tabs button:nth-child(4)[aria-pressed=true]{color:var(--o)}li[data-s]{border-left:5px solid #5b5ed0;padding-left:10px}li[data-s=done]{border-left-color:var(--g)}li[data-s=can]{border-left-color:var(--x)}li[data-s=rev]{border-left-color:var(--o)}.act button[data-o=done]{color:var(--g)}.act button[data-o=rev]{color:var(--o)}.act button[data-o=can]{color:var(--x)}#ok,#sv .btn{background:var(--g)}#test{background:var(--o)}
#nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);z-index:4;width:100%;max-width:430px;display:grid;grid-template-columns:repeat(5,1fr);background:var(--card);border-top:1px solid var(--soft);padding-bottom:env(safe-area-inset-bottom,0px)}#nav button{display:grid;justify-items:center;border:0;background:none;color:var(--ink);font:600 12px Mukta,sans-serif;padding:8px 0 6px;cursor:pointer}#nav svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#nav [aria-current]{color:#5b5ed0}body{padding-bottom:72px}.card{background:var(--soft);border-radius:12px;padding:14px;margin:12px 0}#sec h2{margin-top:8px}
.wal{background:#35379f;color:#fff}.wal b{font-size:32px}.chart{--a:#6d28d9;--b:#ec4899;background:var(--card);border:1px solid var(--soft);border-radius:18px;padding:16px 12px 10px;margin:14px 0;box-shadow:0 8px 24px rgba(53,55,159,.12)}.chart.green{--a:#0d9488;--b:#fbbf24}.chart h3{font-size:17px}.chart strong{font-size:24px}.chart em{font-style:normal;font-weight:800;font-size:13px;padding:2px 8px;border-radius:20px;background:var(--soft);margin-left:4px}.chart .up{color:#17803d}.chart .down{color:#c62828}
.gr{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-top:10px}.gr button{display:grid;gap:6px;justify-items:center;border:0;background:none;color:var(--ink);font:600 12px Mukta,sans-serif;padding:0;cursor:pointer}.gr span{position:relative;width:100%;height:140px;border-bottom:2px solid var(--soft);background:repeating-linear-gradient(to top,transparent 0 34px,var(--soft) 34px 35px)}.gr i{position:absolute;bottom:0;left:12%;width:76%;border-radius:8px 8px 2px 2px;background:linear-gradient(var(--b),var(--a));opacity:.6}.gr small{position:absolute;left:0;right:0;margin-bottom:2px;font-size:11px}.gr button[aria-pressed=true] i{opacity:1}.gr button[aria-pressed=true]{color:var(--b);font-weight:800}
.row{display:flex;justify-content:space-between;padding:4px 0}
.rec{display:flex;gap:8px;margin:10px 0 4px}.rec input{flex:1;min-width:0}.rec button{font:800 16px Mukta,sans-serif;border:0;border-radius:8px;background:#fff;color:#35379f;padding:0 18px}
.red{color:var(--x)}.green{color:var(--g)}.chart.green{color:inherit}
:root,:root:not([data-theme=light]),:root[data-theme=dark]{--bg:#fff;--card:#fff;--ink:#242426;--soft:#eceefa;color-scheme:light}html,body,.page{background:#fff}
#hl li{display:none}#hl[data-f=done] li[data-s=done],#hl[data-f=can] li[data-s=can],#hl[data-f=rev] li[data-s=rev]{display:list-item}.seg{display:flex;gap:4px;margin-bottom:10px}.seg button{flex:1;min-height:42px;border:0;border-bottom:3px solid var(--soft);background:none;color:var(--ink);font:600 14px Mukta,sans-serif}.seg button[aria-pressed=true]{border-bottom-color:#35379f;color:#35379f}#tabs button:nth-child(2),#tabs button:nth-child(2)[aria-pressed=true]{color:var(--o)}#tabs button:nth-child(3),#tabs button:nth-child(3)[aria-pressed=true]{color:var(--g)}#tabs{margin-bottom:12px}#tabs button{flex:1;font-size:15px}
#hist[data-view=""]{justify-content:flex-start;align-items:stretch;padding:0 0 0 max(0px,calc(50% - 215px))}#hist[data-view=""]>div{width:min(300px,80%);max-height:none;border-radius:0 18px 18px 0;text-align:left;animation:in .25s ease-out}@keyframes in{from{transform:translateX(-100%)}}@media(prefers-reduced-motion:reduce){#hist>div{animation:none!important}}#dl{display:none}#hist[data-view=""] #dl{display:grid;margin-bottom:16px}#dl button{display:flex;justify-content:space-between;border:0;border-bottom:1px solid var(--soft);background:none;color:var(--ink);font:600 17px Mukta,sans-serif;min-height:54px;align-items:center;cursor:pointer}#bk{border:0;background:none;color:#35379f;font:600 15px Mukta,sans-serif;min-height:40px}#hist[data-view=""] #bk{display:none}
:is(#hm,#hh) li{background:#fff;border:1px solid #dfe1f5;border-left:6px solid #35379f;border-radius:16px;padding:14px 48px 14px 14px;margin-bottom:14px;box-shadow:0 6px 18px rgba(53,55,159,.10)}:is(#hm,#hh) li[data-s=rev]{border-left-color:var(--o)}:is(#hm,#hh) li[data-s=done]{border-left-color:var(--g)}:is(#hm,#hh) li>b:first-child{font-size:18px;color:#35379f}.loc{margin:10px -34px 0 0;border-top:1px dashed #cfd2ee;padding-top:10px;display:grid;gap:8px}.loc a{display:block;text-align:center;background:#35379f;color:#fff;text-decoration:none;font-weight:600;border-radius:10px;padding:10px}
#tabs button:nth-child(1),#tabs button:nth-child(1)[aria-pressed=true]{color:var(--g)}#tabs button:nth-child(1)[aria-pressed=true]{background:var(--g);color:#fff;border-radius:8px 8px 0 0}#tabs button:nth-child(3),#tabs button:nth-child(3)[aria-pressed=true]{color:#35379f}:is(#hm,#hh) li,:is(#hm,#hh) li[data-s=acc]{border-left-color:var(--g)}:is(#hm,#hh) li[data-s=rev]{border-left-color:var(--o)}:is(#hm,#hh) li[data-s=done]{border-left-color:#35379f}
.badge{display:inline-block;margin-top:8px;background:var(--g);color:#fff;font-weight:800;padding:4px 14px;border-radius:20px}.loc select{font:inherit;width:auto;min-height:40px}.loc label{display:flex;align-items:center;gap:8px;font-weight:600}
#rate{position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px}#rate[hidden]{display:none}#rate>div{background:#fff;width:100%;max-width:398px;border-radius:20px;padding:22px 16px;text-align:center}
#est{position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px}#est[hidden]{display:none}#est>div{background:#fff;width:100%;max-width:398px;max-height:90%;overflow:auto;border-radius:20px;padding:20px 16px}#est .btn{width:100%;margin-top:8px}#el label{min-height:42px;align-items:center}#el input{width:20px;height:20px;min-height:0;vertical-align:middle;margin-right:6px}#ev{background:var(--soft);border-radius:10px;padding:12px;white-space:pre-wrap;font:inherit;margin-top:10px}
#rate{padding:0;align-items:stretch;background:rgba(0,0,0,.4)}#rate>div{max-width:430px;border-radius:0;overflow:auto;padding:calc(20px + env(safe-area-inset-top,0px)) 16px 24px;animation:sl .3s ease-out}@keyframes sl{from{transform:translateX(100%)}}@media(prefers-reduced-motion:reduce){#rate>div{animation:none}}#rl{text-align:left;margin-bottom:16px}#rl .row{border-bottom:1px solid var(--soft);padding:12px 0}
#est{padding:0;align-items:stretch}#est>div{max-width:430px;max-height:none;border-radius:0;padding:calc(20px + env(safe-area-inset-top,0px)) 16px 24px;animation:sl .3s ease-out}@media(prefers-reduced-motion:reduce){#est>div{animation:none}}.man{display:grid;grid-template-columns:1fr 80px auto;gap:6px;margin:10px 0}.man input{min-width:0}#est .man .btn{margin:0;width:auto}
.ov{position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px}.ov[hidden]{display:none}.ov>div{background:#fff;width:100%;max-width:398px;max-height:90%;overflow:auto;border-radius:20px;padding:20px 16px;text-align:center}.ov .btn{width:100%;margin-top:8px}.ov pre{text-align:left;white-space:pre-wrap;font:inherit;background:var(--soft);border-radius:10px;padding:12px}.stars{display:flex;justify-content:center}.stars button{font-size:40px;border:0;background:none;color:#c4c6d6;width:52px;cursor:pointer}.stars button.on{color:#f5a400}.btn.gbtn{background:var(--g)}.btn.grey{background:#555}.btn:disabled{opacity:.45}
#greet,#greet.am,#greet.pm{position:relative;overflow:hidden;isolation:isolate;text-shadow:0 1px 4px rgba(0,0,0,.45);background:linear-gradient(135deg,#1d4ed8,#7c3aed 55%,#db2777)}
#greet.sun{background:linear-gradient(135deg,#0369a1,#0284c7 45%,#ea580c)}
#greet.night{background:linear-gradient(135deg,#0f1147,#3b2a8c 60%,#6d28a8)}
#greet.dawn{background:linear-gradient(135deg,#4c1d95,#be185d 55%,#c2410c)}
#greet.dawn::before{width:170px;height:170px;border-radius:50%;right:-40px;bottom:-95px;background:radial-gradient(circle,#fde047 30%,rgba(253,224,71,0) 70%);animation:glow 3s ease-in-out infinite alternate}
#greet::before,#greet::after{content:"";position:absolute;z-index:-1;pointer-events:none}
#greet.sun::before{width:150px;height:150px;border-radius:50%;right:-35px;top:-55px;background:radial-gradient(circle,#fde047 30%,rgba(253,224,71,0) 70%);animation:glow 3s ease-in-out infinite alternate}
#greet.night::before{inset:0;background-image:radial-gradient(circle,#fff 1px,transparent 2px);background-size:47px 39px;animation:glow 2.5s ease-in-out infinite alternate}
@keyframes glow{from{opacity:.55}to{opacity:1}}
@media (prefers-reduced-motion:reduce){#greet::before,#greet::after{animation:none!important}}
.otp{text-align:center;font-size:22px;letter-spacing:8px}
:is(#hm,#hh) li,:is(#hm,#hh) li[data-s]{border:0;border-bottom:1px solid var(--soft);border-radius:0;box-shadow:none;margin:0;padding:8px 0;font-size:13px;line-height:1.35}
:is(#hm,#hh) li>b:first-child{font-size:15px}
:is(#hm,#hh) summary{top:0;right:-10px;width:36px;height:36px;line-height:36px}
:is(#hm,#hh) .iss{font-weight:600}
:is(#hm,#hh) .when{color:#b45309;font-weight:700}
:is(#hm,#hh) .loc{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0;padding:0;border:0}
:is(#hm,#hh) .loc a{background:none;color:var(--ink);padding:0;border-radius:0}
:is(#hm,#hh) .loc a.map,:is(#hm,#hh) .loc a.call{width:32px;height:28px;line-height:28px;text-align:center;font-size:16px}
:is(#hm,#hh) .last{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:2px}
:is(#hm,#hh) .last label{display:flex;align-items:center;gap:4px;font-weight:600}
:is(#hm,#hh) .last select{width:auto;min-height:32px;border:0;padding:0;background:none;color:var(--blue);font-weight:800}
:is(#hm,#hh) .btn{min-height:34px;padding:4px 16px;font-size:14px;border-radius:18px}
:is(#hm,#hh) .badge{background:none;color:var(--g);padding:0;margin-top:2px;font-size:12px}
:is(#hm,#hh) .last{justify-content:flex-end}
:is(#hm,#hh) .cust>.last{margin:0 0 0 auto}
:is(#hm,#hh) .nm{font-size:15px;font-weight:800}
:is(#hm,#hh) li>b{color:var(--blue);font-size:14px}
:is(#hm,#hh) .fee{flex-basis:100%;font-weight:700;color:var(--g)}
:is(#hm,#hh) .cust>.last{flex-basis:100%;margin:0 -30px 0 0;justify-content:space-between}
:is(#hm,#hh) li,:is(#hm,#hh) li[data-s]{background:linear-gradient(135deg,#eef0ff,#f6f0ff);border:0;border-radius:14px;margin-bottom:8px;padding:10px 40px 10px 12px}
:is(#hm,#hh) summary{right:2px;top:2px}
:is(#hm,#hh) .loc.adr{flex-wrap:nowrap;align-items:flex-start;justify-content:flex-start}
:is(#hm,#hh) .loc.adr span{min-width:0;overflow-wrap:anywhere}
:is(#hm,#hh) .loc.adr a.map{flex:none;height:18px;line-height:18px}
:is(#hm,#hh) .loc.dn{display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 8px;margin:2px -30px 0 0}
:is(#hm,#hh) .dn>*{grid-column:1/-1}:is(#hm,#hh) .dn>.badge{grid-column:1}:is(#hm,#hh) .dn>.btn{grid-column:2}
.ov,#est{z-index:10}#hist>div{padding-left:12px;padding-right:12px}
.mbx{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:-6px 0 14px}.mbx p{border-radius:10px;padding:5px;text-align:center;font-size:12px;background:#ede9fe;color:#4c1d95}.mbx b{display:block;font-size:14px}.mbx p:nth-child(3n+2){background:#dcfce7;color:#14532d}.mbx p:nth-child(3n){background:#ffedd5;color:#9a3412}
.wh{display:flex;justify-content:space-between;align-items:center;border-radius:10px;padding:5px 10px;margin-bottom:5px;font-size:13px;line-height:1.3;text-align:left}.wh small{display:block;font-size:11px;font-weight:800}.wh.in{background:#dcfce7;color:#14532d}.wh.out{background:#fee2e2;color:#7f1d1d}
.gr,.mbx{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.gr button{flex:0 0 calc((100% - 24px)/4);scroll-snap-align:start}.mbx p{flex:0 0 calc((100% - 12px)/3);scroll-snap-align:start}
.sl{display:flex;justify-content:space-between;margin-top:6px}.sl button{width:40px;height:40px;border:0;border-radius:50%;background:#ffc93c;color:#23256e;font:800 22px Mukta,sans-serif;cursor:pointer}
#pav{width:96px;height:96px;margin:6px auto;border-radius:50%;background:#35379f center/cover;color:#fff;display:grid;place-items:center;font:800 30px Mukta,sans-serif;border:3px solid #ffc93c}.pbtn{display:flex;gap:8px;margin:10px 0}.pbtn .btn{flex:1;text-align:center;font-size:15px;padding:10px 6px}#pp .card{margin:6px 0;padding:8px 12px}#pp h3{margin-top:14px}
.row.kyc{align-items:center}.kbtn{font-size:14px;padding:6px 12px;flex:none}[data-st]{color:var(--g);font-weight:600}
#slots #unm{grid-column:1/-1;background:#b91c1c;border-color:#b91c1c;color:#fff}
.tj{display:flex;gap:8px;margin-bottom:12px}.tj button{flex:1;min-height:44px;border-radius:10px;border:2px solid #35379f;background:#fff;color:#35379f;font:600 15px Mukta,sans-serif;cursor:pointer}.tj button[aria-pressed=true]{background:#35379f;color:#fff}.tj [data-tj=rejt]{border-color:#c62828;color:#c62828}.tj [data-tj=rejt][aria-pressed=true]{background:#c62828;color:#fff}
#jh .seg{flex-wrap:wrap}#jh .seg button{flex:1 0 30%}.act button[data-o=rej]{color:var(--x)}
body.panel main,body.panel #sec,body.panel footer{display:none}
#chead{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#1d4ed8,#7c3aed 55%,#be185d);color:#fff;border-radius:16px;padding:8px;margin:8px 0}#mt{font-size:21px}
#chead #prev,#chead #next{width:44px;height:44px;border-radius:50%;background:#ffc93c;color:#23256e;font-size:28px;font-weight:800;cursor:pointer}#chead #prev:disabled{opacity:.5}
#cp .act{display:flex;gap:8px;border:0;margin:10px 0 4px}#cp .act button{flex:1;text-align:center;border:0;border-radius:12px;min-height:46px;background:#0f766e;color:#fff}#cp .act #mo{background:#6d28d9}
#cal{gap:5px}#cal>span{font-weight:800;color:#35379f}#cal>span:first-child{color:#c62828}
#cal button{height:48px;line-height:1.15;white-space:pre-line;font-weight:800;border:2px solid #8b8fd6;background:#eef0ff;color:#23256e}
#slots button{white-space:pre-line;line-height:1.15;font-weight:600;border:2px solid #8b8fd6}
#cal button.on,#slots button.on{border-color:#0f5c2b}
#cal button.past,#slots button.past{opacity:1;background:#fdeaea;border-color:#e39a9a;color:#b91c1c}
</style>
<style>
/* Premium UI & 60FPS Micro-interactions Upgrade */
html,body{overflow-x:hidden;scroll-behavior:smooth}
.card,.jc,.amx,.chart,:is(#hm,#hh) li{border-radius:18px!important;box-shadow:0 8px 24px rgba(53,55,159,.08),0 2px 6px rgba(0,0,0,.04)!important;transition:transform .18s cubic-bezier(.22,1,.36,1),box-shadow .18s ease}
.btn,.ic,#nav button,.tj button,.plb,.seg button,.ch button,.gr button{transition:transform .15s cubic-bezier(.22,1,.36,1),opacity .15s ease,background-color .2s ease}
.btn:active,.ic:active,#nav button:active,.tj button:active,.plb:active{transform:scale(.96)}
#nav{background:rgba(255,255,255,.92)!important;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 -4px 20px rgba(53,55,159,.08);border-top:1px solid rgba(53,55,159,.08)!important}
#greet{border-radius:22px!important;box-shadow:0 12px 28px rgba(53,55,159,.22)}
#job,#hist,.ov{backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
#job>div,.ov>div{border-radius:24px!important;box-shadow:0 20px 50px rgba(15,17,71,.28)!important;animation:popIn .24s cubic-bezier(.22,1,.36,1)}
:is(#hm,#hh) li,.jc,.amx{animation:cardIn .28s cubic-bezier(.22,1,.36,1) both}
input,select,textarea{border-radius:12px!important;transition:border-color .18s ease,box-shadow .18s ease}
input:focus,select:focus,textarea:focus{border-color:#35379f!important;box-shadow:0 0 0 3px rgba(53,55,159,.15)!important;outline:none!important}
@keyframes popIn{from{opacity:0;transform:scale(.94) translateY(10px)}to{opacity:1;transform:scale(1) translateY(0)}}
@keyframes cardIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
</head>
<body>
<script>
/* Backend hook: listen with addEventListener('oc:job-accepted',fn) or provide window.AndroidBridge.postMessage(json) */
window.warranty=function(x){var at=(x.dataset.at||'').split(',')[0],parts=[],rep=[];
(x.dataset.items||'').split('\\n').forEach(function(t){var k=t.match(/^(.*): ₹[0-9]+$/);if(!k||k[1]==='Total'||k[1]==='Service charge')return;(/gas refill|wiring|repair/i.test(k[1])?rep:parts).push(k[1])});
var list=[];if(parts.length)list.push(['Parts warranty ('+parts.join(', ')+')',90]);if(rep.length||!parts.length)list.push(['Repair warranty'+(rep.length?' ('+rep.join(', ')+')':''),45]);
return list.map(function(w){var end=new Date(Date.parse(at));end.setDate(end.getDate()+w[1]);var left=Math.round((end-new Date().setHours(0,0,0,0))/864e5);
return {name:w[0],text:w[1]+' days, valid till '+end.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),state:left<0?'exp':'ok',label:left<0?'Expired':left===0?'Last day':'Active, '+left+' days left'}})};
window.commission={rates:{default:15},rate:function(c){var v=this.rates[c];return v===undefined?this.rates.default:v},
text:function(){var r=this.rates;return Object.keys(r).map(function(k){return (k==='default'?'Other jobs':k)+' '+r[k]+'%'}).join(', ')}};
window.setCommissionRates=function(o){var r={default:15};Object.keys(o||{}).forEach(function(k){var v=+o[k];if(o[k]!==''&&v>=0&&v<=100)r[k]=v});commission.rates=r;try{localStorage.setItem('oc-commission',JSON.stringify(r))}catch(e){}};
try{Object.assign(commission.rates,JSON.parse(localStorage.getItem('oc-commission'))||{})}catch(e){}
window.access={CATS:['AC','RO','Refrigerator','Washing machine','Microwave','Geyser','Chimney'],HUBS:['Ghaziabad','Noida','Delhi'],
cat:function(n){var w=String(n).split(' ')[0];return this.categories.some(function(c){return c.split(' ')[0]===w})},
hub:function(t){return this.hubs.some(function(h){return t.indexOf(h)>=0})},
ok:function(x){var b=x.querySelector('b');return !!b&&this.cat(b.textContent)&&this.hub(x.outerHTML)}};
access.categories=access.CATS.slice();access.hubs=access.HUBS.slice();
try{var ax=JSON.parse(localStorage.getItem('oc-access'));if(ax){access.categories=ax.categories;access.hubs=ax.hubs}}catch(e){}
window.setPartnerAccess=function(a){access.categories=a.categories;access.hubs=a.hubs;try{localStorage.setItem('oc-access',JSON.stringify(a))}catch(e){}location.reload()};
window.plan={left:0,history:[],
use:function(job){this.left--;this.history.push({t:Date.now(),used:1,job:job,bal:this.left});this.save();if(this.left<=5)this.warn()},
warn:function(){var o=document.getElementById('low');if(!o)return;o.querySelector('h2').textContent=this.left?'Only '+this.left+(this.left===1?' lead':' leads')+' left':'No leads left';o.hidden=false},
save:function(){try{localStorage.setItem('oc-plan',JSON.stringify({left:this.left,history:this.history}))}catch(e){}},
draw:function(){var sec=document.getElementById('sec'),old=document.getElementById('pl'),box=document.createElement('div'),me=this;box.id='pl';
box.innerHTML='<p class="card plh">Leads left: <b>'+me.left+'</b></p><h3>Subscription plans</h3>';
[[2500,25],[5000,50],[7500,75]].forEach(function(p){var b=document.createElement('button'),sure=false;b.type='button';b.className='plb';b.innerHTML='<strong>₹'+p[0].toLocaleString('en-IN')+'</strong><span>'+p[1]+' leads</span><em>Buy</em>';
b.onclick=function(){if(!sure){sure=true;b.querySelector('em').textContent='Tap to confirm';return}me.left+=p[1];me.history.push({t:Date.now(),price:p[0],leads:p[1]});me.save();OC.emit('subscription',{price:p[0],leads:p[1]});document.querySelector('#nav [data-n=lead]').click()};box.appendChild(b)});
box.insertAdjacentHTML('beforeend','<p><small>Buy again when your leads finish. 15% commission applies on work income.</small></p>'+me.history.slice().reverse().map(function(h){return '<p class="row"><span>'+new Date(h.t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+', '+h.leads+' leads</span><b>₹'+h.price+'</b></p>'}).join(''));
if(old)old.remove();sec.querySelector('h2').after(box)}};
try{var sp=JSON.parse(localStorage.getItem('oc-plan'));if(sp){plan.left=sp.left;plan.history=sp.history}}catch(e){}
window.OC={emit:function(n,d){window.dispatchEvent(new CustomEvent('oc:'+n,{detail:d}));try{if(window.AndroidBridge)AndroidBridge.postMessage(JSON.stringify({event:n,data:d}))}catch(e){console.error(e)}}};
</script>
<style>
header.w{display:flex;align-items:center;gap:12px;padding-top:14px;padding-bottom:14px}
header .oc-badge{width:56px;height:56px;border-radius:14px;background:var(--blue);color:#fff;font:800 20px/1 Mukta,sans-serif;display:grid;place-items:center;border:0;cursor:pointer;flex:none;box-shadow:0 6px 16px rgba(53,55,159,.22)}
header .who{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}
header .who .brand{color:var(--blue);font-size:13px;font-weight:700}
header .who b{font-size:18px;font-weight:800;color:var(--ink)}
header .who small{font-size:12px;color:#5f6673;white-space:normal}
header .r{display:grid;grid-template-columns:repeat(2,40px);gap:8px;flex:none}
header .r .ic{width:40px;height:40px;background:#eef1f8;color:var(--blue)}
header .r .lang-ic{font:700 14px/1 Mukta,sans-serif}
</style>
<header class="w"><button class="oc-badge" aria-label="Profile" data-p="pp">OC</button><span class="who"><span class="brand">OMAA Company Partner</span><b>OMAA Partner</b><small>ID: 4826<br>All categories</small></span><span class="r"><button class="ic lang-ic" id="langbtn" type="button" aria-label="Language" onclick="var l=localStorage.getItem('oc-lang')||'en',n=l==='en'?'hi':l==='hi'?'hg':'en';localStorage.setItem('oc-lang',n);location.reload()">अA</button><button class="ic" aria-label="Notifications" data-p="np"><svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/></svg></button><button class="ic" aria-label="Mark calendar" data-p="cp"><svg viewBox="0 0 24 24"><path d="M4 6h16v15H4zM4 10h16M8 3v5M16 3v5"/></svg></button><button class="ic" id="menu" type="button" aria-label="Menu: job history"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></span></header>
<div id="hist" role="dialog" aria-label="Menu" data-view="" hidden><div><h2 id="mh">Menu</h2><nav id="dl"><button type="button" data-v="jh">📋 My Job History <span>›</span></button><button type="button" data-v="mc">💳 My Wallet <span>›</span></button><button type="button" data-v="hb">📍 Service Zone <span>›</span></button><button type="button" data-v="ky">🪪 KYC Details <span>›</span></button></nav><button type="button" id="bk">‹ Menu</button><div id="jh"><div class="seg"><button type="button" data-f="all" aria-pressed="true">All jobs</button><button type="button" data-f="paused" aria-pressed="false">Paused</button><button type="button" data-f="done" aria-pressed="false">Completed</button><button type="button" data-f="pend" aria-pressed="false">Pending</button><button type="button" data-f="can" aria-pressed="false">Cancelled</button><button type="button" data-f="rev" aria-pressed="false">Revisit</button><button type="button" data-f="rej" aria-pressed="false">Rejected (<span id="rc3">0</span>)</button></div><ul id="hh" style="list-style:none;padding:0;text-align:left"></ul><ul id="hl" hidden data-f="done"></ul><script>
(function(){var u=document.getElementById('hl'),K='oc-jobs-v2';
if(u.children.length){var td=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});u.children[0].innerHTML=u.children[0].innerHTML.replace('27 Dec 2026',td);u.lastElementChild.innerHTML=u.lastElementChild.innerHTML.replace('26 Dec 2026',td);}
try{var v=localStorage.getItem(K);if(v){u.innerHTML=v;var t=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});[].forEach.call(u.children,function(x){if(x.dataset.at&&x.dataset.at.indexOf(t)!==0)delete x.dataset.today})}}catch(e){}
new MutationObserver(function(){try{localStorage.setItem(K,u.innerHTML)}catch(e){}}).observe(u,{subtree:true,childList:true,attributes:true,characterData:true});
})();
</script></div><div id="mc" hidden></div><div id="ky" hidden><div class="card"><div class="row kyc"><span>Aadhaar<br><b>XXXX XXXX 1234</b></span><label class="btn kbtn">Upload photo<input type="file" accept="image/*" class="kup" data-k="a" hidden></label></div><small data-st="a"></small></div><div class="card"><div class="row kyc"><span>PAN<br><b>XXXXX1234X</b></span><label class="btn kbtn">Upload photo<input type="file" accept="image/*" class="kup" data-k="p" hidden></label></div><small data-st="p"></small></div><div class="card"><div class="row kyc"><span>Bank account<br><b>XXXXXX5678</b></span><label class="btn kbtn">Upload photo<input type="file" accept="image/*" class="kup" data-k="b" hidden></label></div><small data-st="b"></small></div><p class="card row kyc"><span>Police verification<br><small>Added by admin only</small></span><b>Pending</b></p><small>Upload clear photos of your ID documents for admin verification.</small></div><div id="hb" hidden><p class="card"><b>Ghaziabad Zone</b> (sample)<br>Hub: Ghaziabad<br>Category: AC &amp; Appliances<br>Job area: Indirapuram, Vaishali, Vasundhara<br><small>Assigned by admin</small></p></div><button type="button" class="btn" id="hx" style="width:100%">Close</button></div></div>
<div class="w pn" id="pp" hidden><h2>My profile</h2><div id="pav">OC</div><div class="pbtn"><label class="btn">Upload photo<input type="file" accept="image/*" class="pin" hidden></label><label class="btn gbtn">Take selfie<input type="file" accept="image/*" capture="user" class="pin" hidden></label></div>
<p class="card row"><span>Name</span><b>Sample Partner</b></p><p class="card row"><span>Mobile</span><b>+91 98XXX XXX00</b></p><p class="card row"><span>Email</span><b>partner@example.com</b></p><p class="card row"><span>Category</span><b>AC &amp; Appliances</b></p>
<h3>Payment QR code</h3><img class="qri" alt="Your payment QR code" hidden><div class="pbtn"><label class="btn">Add QR code<input type="file" accept="image/*" id="qrin" hidden></label><button type="button" class="btn grey" id="qrx" hidden>Remove</button></div><p id="qrm" role="status"></p><h3>KYC</h3><div id="pk"></div><p><small>Details are view only. Photos you upload go to admin.</small></p>
<h3>Refer a partner</h3><input id="refl" readonly value="https://omaacompany.example/join?ref=4826" aria-label="Referral link"><div class="pbtn"><button type="button" class="btn" id="refc">Copy link</button><a class="btn gbtn" id="refw" target="_blank" rel="noopener">Share on WhatsApp</a></div><p id="refm" role="status"></p>
<a href="#register" style="color:inherit">Register</a> &nbsp; <a href="#login" style="color:inherit">Log in</a></div>
<div class="w pn" id="np" hidden><b>Notifications</b><br><span id="nt">No new notifications.</span></div>
<style>#job>div{max-height:100%;overflow:auto}#jd{margin:10px 0;padding:8px 12px;border-radius:12px;background:#eef2ff;color:#242426;text-align:left}#jd div{display:flex;gap:10px;padding:5px 0}#jd span{flex:none;width:78px;color:#555}#jd b{flex:1}#jadr{display:block;color:#1d4ed8;text-decoration:underline}</style>
<style>#hm a.call,#hm a.map,#hh a.call,#hh a.map{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px}</style>
<style>#hm .loc.adr,#hm .loc.cust,#hh .loc.adr,#hh .loc.cust{display:flex;align-items:center;gap:8px;min-height:44px;margin:0}header .who small{white-space:normal}</style>
<div id="job" role="alertdialog" aria-label="New job" hidden><div><button type="button" class="xb" id="jx" aria-label="Close">✕</button><h2>New job!</h2><div id="jd"><div><span>Category</span><b id="jcat"></b></div><div><span>Issue</span><b id="jiss"></b></div><div><span>Time</span><b id="jtime"></b></div><div><span>Address</span><b><a id="jadr" target="_blank" rel="noopener"></a></b></div></div><p id="tm" role="timer">2:00</p><div id="track"><span>Slide right to accept ››</span><button type="button" id="knob" aria-label="Accept job">›</button></div><p><small>First partner to accept gets the job. 1 lead is used from your subscription.</small></p><button type="button" class="btn grey" id="rj">Reject</button></div></div>
<div class="w pn" id="cp" hidden><div id="chead"><button type="button" id="prev" aria-label="Previous month">‹</button><b id="mt"></b><button type="button" id="next" aria-label="Next month">›</button></div>Tap a date to mark it available, then pick times. To remove a date, select it and press “Remove this date”.<div class="act" style="display:flex"><button type="button" id="wk">Mark week</button><button type="button" id="mo">Mark month</button></div><small>Week: 7 days from the selected date or today. All times are marked.</small><div id="cal"></div><div id="slots"></div><button type="button" class="btn" id="ok" style="width:100%;margin-top:12px;background:#c2410c" hidden>Confirm</button></div>
<p class="w pn" id="done" role="status"></p>
<main class="w"><div id="greet"><div><b id="gr"></b><strong id="ck"></strong><span id="dt"></span></div><div class="wx"><span id="wi" aria-hidden="true"></span><small id="wt"></small></div></div>
<script>
(function(){var $=function(i){return document.getElementById(i)};function t(){var d=new Date(),h=d.getHours(),m=h>=4&&h<12,a=h>=12&&h<19;$('gr').textContent=(m?'Good Morning':h>=12&&h<17?'Good Afternoon':'Good Evening')+' Partner';var g=$('greet').classList;g.toggle('am',m);g.toggle('pm',a);$('ck').textContent=d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',hour12:true});$('dt').textContent=d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}t();setInterval(t,1000)})();
</script>
<section><div class="tj"><button type="button" data-tj="today" aria-pressed="true">Today’s jobs</button><button type="button" data-tj="paused" aria-pressed="false">Paused jobs (<span id="rc4">0</span>)</button><button type="button" data-tj="rejt" aria-pressed="false">Rejected jobs (<span id="rc2">0</span>)</button></div><ul id="hm" style="list-style:none;padding:0"></ul></section></main>
<footer><div class="w"><div class="fb"><i>OC</i><span><b>OMAA Company</b><small>OC Partner</small></span></div><p style="font-size:13px;margin:8px 0">Plot No. 197, Office No. 2, Gaur City 2 (Opp. Mahagun My Wood), Greater Noida West, UP 201009 · <a href="https://omaacompany.com" target="_blank" rel="noopener">omaacompany.com</a></p><div style="display:flex;gap:12px;align-items:center;margin-top:8px"><a href="tel:+919999251966" class="btn" style="padding:6px 14px;font-size:14px">📞 Support</a><a href="https://omaacompany.com/terms" target="_blank" rel="noopener" style="color:inherit;font-weight:600;font-size:14px">Terms &amp; Conditions</a></div></div></footer>
<div class="page" id="register" hidden><div class="top"><a href="#">‹ Home</a><div class="logo"><i>OC</i><span><b>OC</b> Partner</span></div><h2>Partner registration</h2></div><form id="f">
<label>Full name<input required></label>
<label>Mobile number<input type="tel" pattern="[6-9][0-9]{9}" title="10-digit mobile number" required></label>
<fieldset id="sv"><legend>Services (choose one or more)</legend><label><input type="checkbox">AC repair</label><label><input type="checkbox">RO repair</label><label><input type="checkbox">Refrigerator repair</label><label><input type="checkbox">Washing machine repair</label><label><input type="checkbox">Microwave repair</label><label><input type="checkbox">Geyser repair</label><label><input type="checkbox">Chimney repair</label></fieldset><label>Experience<select required><option value="">Select</option><option>Less than 1 year</option><option>1 to 3 years</option><option>3 to 5 years</option><option>5 to 10 years</option><option>More than 10 years</option></select></label>
<label>City<input id="ct" required></label>
<label>Password<input type="password" minlength="6" autocomplete="new-password" required oninput="var v=this.value,t=[/[a-z]/,/[A-Z]/,/[0-9]/,/[^A-Za-z0-9]/].filter(function(r){return r.test(v)}).length;document.getElementById('ps').textContent=v.length<6?'At least 6 characters':v.length>=8&&t>=3?'Strong password ✓':'Normal password. For a strong one, use 8+ characters with letters, numbers and a symbol.'"><small id="ps" style="font-weight:400">At least 6 characters</small></label><button class="btn">Register</button>
<p id="m" role="status"></p>
</form><p>Already registered? <a href="#login">Log in</a></p></div>
<div class="page" id="login" hidden><div class="top"><a href="#">‹ Home</a><div class="logo"><i>OC</i><span><b>OC</b> Partner</span></div><h2>Partner login</h2></div><form id="lf"><label>Mobile number<input type="tel" pattern="[6-9][0-9]{9}" title="10-digit mobile number" autocomplete="tel" required></label><label>Password<input type="password" autocomplete="current-password" required></label><button class="btn">Log in</button><p id="lm" role="status"></p></form><p>New here? <a href="#register">Register</a></p></div>
<script>
(function(){var $=function(i){return document.getElementById(i)},ac,ring,tick,end,x0=null,dx=0,k=$('knob');
function beep(){[0,.25,.5].forEach(function(d,i){var o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+d;o.frequency.value=i%2?1175:880;g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.23)});if(navigator.vibrate)navigator.vibrate([300,100,300])}
function stop(msg){clearInterval(ring);clearInterval(tick);$('job').hidden=true;$('nt').textContent=msg;$('np').hidden=false;x0=null;k.style.transform=''}
function count(){var s=Math.max(0,Math.ceil((end-Date.now())/1000));$('tm').textContent=Math.floor(s/60)+':'+('0'+s%60).slice(-2);if(!s){OC.emit('job-missed',{});stop('Job expired. You did not accept it in time.')}}
var jobs=1;
var J;function jt(t){return new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true})}
function jli(st,status){var li=document.createElement('li'),h=document.createElement('b');li.dataset.s=st;li.dataset.a=J.address;li.dataset.issue=J.issue;if(J.phone)li.dataset.tel=J.phone;h.textContent=J.category;function br(){return document.createElement('br')}li.append(h,J.sample?' (sample)':'',br(),J.name||'Customer',br(),jt(J.time),br(),status);return li}
function accept(){if(!plan.left){stop('No leads left. Buy a subscription in Leads.');return}plan.left--;plan.save();OC.emit('job-accepted',{leadsLeft:plan.left,job:J});stop('✓ Job accepted: '+J.category+'. Now closed for other partners.');$('hl').prepend(jli('acc','✓ Accepted, ₹700'));$('np').hidden=true}
$('jx').onclick=function(){OC.emit('job-missed',{});stop('Job alert closed. It was not accepted.')};$('menu').onclick=function(){$('hist').hidden=false};$('hx').onclick=function(){$('hist').hidden=true};$('rj').onclick=function(){$('hl').prepend(jli('rej','✕ Rejected'));OC.emit('job-rejected',{job:J});stop('Job rejected.')};
window.newJob=function(j){if(!plan.left){$('nt').textContent='No leads left. Buy a subscription in Leads.';return}J=j;$('jcat').textContent=j.category;$('jiss').textContent=j.issue;$('jtime').textContent=jt(j.time);$('jadr').textContent='📍 '+j.address;$('jadr').href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(j.address);clearInterval(ring);clearInterval(tick);var A=window.AudioContext||window.webkitAudioContext;if(A){ac=ac||new A();ac.resume();beep();ring=setInterval(beep,1500)}end=Date.now()+120000;closeAll();$('job').hidden=false;count();tick=setInterval(count,500)};
if($('test'))$('test').onclick=function(){window.newJob({sample:1,category:'AC repair',issue:'Not cooling',time:Date.now()+72e5,address:'Flat 302, Vasundhara Sector 5, Ghaziabad',name:'Test customer'})};
k.onpointerdown=function(e){x0=e.clientX;dx=0;k.setPointerCapture(e.pointerId)};
k.onpointermove=function(e){if(x0===null)return;dx=Math.max(0,Math.min(e.clientX-x0,$('track').clientWidth-64));k.style.transform='translateX('+dx+'px)'};
k.onpointerup=k.onpointercancel=function(e){if(x0===null)return;x0=null;if(e.type==='pointerup'&&dx>=($('track').clientWidth-64)*.9)accept();else k.style.transform=''};
k.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();accept()}};
})();
document.querySelectorAll('[data-p]').forEach(function(b){b.onclick=function(){['pp','np','cp'].forEach(function(i){var e=document.getElementById(i);e.hidden=i!==b.dataset.p||!e.hidden})}});
(function(){
var $=function(i){return document.getElementById(i)},c=$('cal'),sl=$('slots'),off=0,avail={},sel=null;try{avail=JSON.parse(localStorage.getItem('oc-avail'))||{}}catch(e){}
function key(d){return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()}
function btn(p,text,past,on,label,fn){var b=document.createElement('button');b.type='button';b.textContent=text+(past?'\\n✕':on?'\\n✓':'');b.disabled=past;b.className=past?'past':on?'on':'';b.setAttribute('aria-label',label+(past?', past':on?', available':''));b.onclick=fn;p.appendChild(b)}
function draw(){
var now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate()),first=new Date(now.getFullYear(),now.getMonth()+off,1),y=first.getFullYear(),m=first.getMonth();
$('mt').textContent=first.toLocaleString('en',{month:'long',year:'numeric'});$('prev').disabled=off===0;
c.textContent='';'SMTWTFS'.split('').forEach(function(x){c.insertAdjacentHTML('beforeend','<span>'+x+'</span>')});
for(var i=0;i<first.getDay();i++)c.appendChild(document.createElement('span'));
for(var n=1;n<=new Date(y,m+1,0).getDate();n++)(function(d){var k=key(d);btn(c,d.getDate(),d<today,!!avail[k],d.toDateString(),function(){if(!avail[k])avail[k]={};sel=d;draw()})})(new Date(y,m,n));
sl.textContent='';
if(sel&&avail[key(sel)]){var t=avail[key(sel)];sl.insertAdjacentHTML('beforeend','<p>Times for '+sel.toDateString()+'</p>');
for(var h=8;h<20;h++)(function(h){var label=(h%12||12)+(h<12?' AM':' PM');btn(sl,label,new Date(sel.getFullYear(),sel.getMonth(),sel.getDate(),h)<=now,!!t[h],label,function(){t[h]=!t[h];$('done').textContent='';document.querySelector('[data-p=cp]').classList.remove('ok');draw()})})(h)}
if(sel&&avail[key(sel)]){var rm=document.createElement('button');rm.type='button';rm.id='unm';rm.textContent='Remove this date';rm.onclick=function(){delete avail[key(sel)];sel=null;document.querySelector('[data-p=cp]').classList.remove('ok');$('done').textContent='';draw()};sl.appendChild(rm)}
try{localStorage.setItem('oc-avail',JSON.stringify(avail))}catch(e){}
$('ok').hidden=!Object.keys(avail).some(function(k){var p=k.split('-');return Object.keys(avail[k]).some(function(h){return avail[k][h]&&new Date(p[0],p[1],p[2],h)>now})})}
function fill(from,days){var now=new Date();for(var i=0;i<days;i++){var d=new Date(from.getFullYear(),from.getMonth(),from.getDate()+i);if(new Date(d.getFullYear(),d.getMonth(),d.getDate(),19)<=now)continue;var t={};for(var h=8;h<20;h++)t[h]=true;avail[key(d)]=t;sel=sel||d}$('done').textContent='';document.querySelector('[data-p=cp]').classList.remove('ok');draw()}
$('wk').onclick=function(){var n=new Date();fill(sel||(off?new Date(n.getFullYear(),n.getMonth()+off,1):n),7)};
$('mo').onclick=function(){var n=new Date(),f=new Date(n.getFullYear(),n.getMonth()+off,1);fill(f,new Date(f.getFullYear(),f.getMonth()+1,0).getDate())};
$('ok').onclick=function(){document.querySelector('[data-p=cp]').classList.add('ok');$('cp').hidden=true;OC.emit('availability',avail);$('done').textContent='✓ Available till '+new Date(Math.max.apply(null,Object.keys(avail).filter(function(k){return Object.keys(avail[k]).some(function(h){return avail[k][h]})}).map(function(k){var p=k.split('-');return +new Date(p[0],p[1],p[2])}))).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})};
$('prev').onclick=function(){off--;draw()};$('next').onclick=function(){off++;draw()};
draw();setInterval(draw,60000);
})();
document.getElementById('f').addEventListener('submit',function(e){e.preventDefault();OC.emit('register',{form:e.target});document.getElementById('m').textContent='The form is filled correctly. This is a sample, so nothing was sent or saved.'})
</script>
<script>
(function(){function go(){if(window.closeAll)closeAll();['register','login'].forEach(function(i){document.getElementById(i).hidden=location.hash!=='#'+i})}addEventListener('hashchange',go);go();
document.getElementById('lf').onsubmit=function(e){e.preventDefault();OC.emit('login',{form:e.target});document.getElementById('lm').textContent='Demo only: login is not connected yet, so nothing was checked or sent.'}})();
</script>
<script>
(function(){var sv=document.getElementById('sv'),b=sv.querySelectorAll('input'),o=document.createElement('button'),d=document.createElement('button');
o.type=d.type='button';o.id='so';d.className='btn';d.textContent='Done';sv.before(o);sv.appendChild(d);sv.hidden=true;
function v(){var n=[];b.forEach(function(x){if(x.checked)n.push(x.parentNode.textContent)});b[0].setCustomValidity(n.length?'':'Choose at least one service');o.textContent=n.length?n.join(', '):'Select services ▾'}
b.forEach(function(x){x.onchange=v});v();
o.onclick=b[0].oninvalid=function(){sv.hidden=false};d.onclick=function(){sv.hidden=true;o.focus()}})();
</script>
<script>
(function(){var a=document.getElementById('hl'),m=document.getElementById('hm'),tb=document.getElementById('tabs'),cur='acc',T={acc:'Accepted',done:'Completed',can:'Cancelled',rev:'Revisit',rej:'Rejected'};
function el(p,tag,text,fn){var e=document.createElement(tag);e.textContent=text;if(fn){e.type='button';e.onclick=fn}p.appendChild(e);return e}
var op=document.createElement('div');op.className='ov';op.hidden=true;op.setAttribute('role','dialog');op.setAttribute('aria-modal','true');op.setAttribute('aria-label','Job step');document.body.appendChild(op);
function popup(title,note){closeAll();op.textContent='';var d=el(op,'div','');el(d,'h2',title);el(d,'p',note);op.hidden=false;return d}
function shut(){op.hidden=true}
function pt(t){return new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true})}
function resume(x){delete x.dataset.pause;x.dataset.resumed=1;OC.emit('job-resumed',{});draw()}
function pauseStep(x){var d=popup('Pause job','When will you continue this work?'),i=el(d,'input',''),er=el(d,'p','');i.type='datetime-local';i.className='otp pzi';i.setAttribute('aria-label','Start date and time');er.className='red';
el(d,'button','Pause job',function(){var t=new Date(i.value).getTime();if(!(t>Date.now())){er.textContent='Choose a future date and time.';return}x.dataset.pause=t;OC.emit('job-paused',{until:t});shut();draw()}).className='btn';el(d,'button','Cancel',shut).className='btn grey'}
setInterval(function(){[].forEach.call(a.children,function(x){if(x.dataset.pause&&+x.dataset.pause<=Date.now())resume(x)})},15000);
function later(x){return +x.dataset.pause>=new Date().setHours(24,0,0,0)}
function selfieStep(x){var d=popup('Take a selfie','Take a live selfie before starting the job.'),vid=el(d,'video',''),img=el(d,'img',''),msg=el(d,'p',''),stream,shot='';
vid.autoplay=vid.muted=true;vid.setAttribute('playsinline','');img.alt='Your selfie';img.hidden=true;vid.style.cssText=img.style.cssText='width:100%;max-height:240px;border-radius:14px;background:#000;object-fit:cover';msg.setAttribute('role','status');
function stop(){if(stream)stream.getTracks().forEach(function(t){t.stop()});stream=null}
var take=el(d,'button','📸 Take selfie',function(){if(!vid.videoWidth)return;var c=document.createElement('canvas');c.width=480;c.height=480*vid.videoHeight/vid.videoWidth;c.getContext('2d').drawImage(vid,0,0,c.width,c.height);got(c.toDataURL('image/jpeg',.8))}),
again=el(d,'button','Retake',function(){start()}),send=el(d,'button','Submit selfie',function(){x.dataset.selfie=Date.now();OC.emit('selfie',{image:shot});shut();draw();otpStep(x)});
take.className='btn';again.className='btn grey';send.className='btn gbtn';again.hidden=send.hidden=true;
function got(u){shot=u;stop();img.src=u;img.hidden=false;vid.hidden=true;take.hidden=true;again.hidden=send.hidden=false;msg.textContent=''}
function fail(){vid.hidden=true;take.hidden=true;msg.textContent='Allow camera access and try again.'}
function start(){stop();shot='';img.hidden=true;vid.hidden=false;take.hidden=false;again.hidden=send.hidden=true;msg.textContent='';
if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return fail();
navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}}).then(function(st){if(!d.isConnected||op.hidden){st.getTracks().forEach(function(t){t.stop()});return}stop();stream=st;vid.srcObject=st},fail)}
el(d,'button','Cancel',shut).className='btn grey';start()}
function otpStep(x){var d=popup('Enter customer OTP','Ask the customer for the 4-digit OTP sent by OMAA Company.'),i=el(d,'input',''),er=el(d,'p','');i.inputMode='numeric';i.maxLength=4;i.placeholder='4-digit OTP';i.setAttribute('aria-label','Customer OTP');i.className='otp';er.className='red';
el(d,'button','Verify and start',function(){if(i.value.trim()!=='1234'){er.textContent='Wrong OTP. Ask the customer again.';return}x.dataset.go=1;OC.emit('otp-verified',{});shut();draw();estStep(x)}).className='btn';el(d,'button','Cancel',shut).className='btn grey';i.focus()}
function estStep(x){shut();if(x.dataset.amc){x.dataset.ok=1;draw();workStep(x);return}openEst(x,function(){draw();workStep(x)})}
function workStep(x){var d=popup('Work in progress','Estimate ₹'+x.dataset.est+' approved by the customer.');
el(d,'button','Work completed',function(){proofStep(x)}).className='btn gbtn';el(d,'button','Change estimate',function(){estStep(x)}).className='btn';el(d,'button','Close',shut).className='btn grey'}
function proofStep(x){var d=popup('Work proof','Take photos and a video with the camera. Video can be up to 10 seconds.'),st,rec,tm,shots=[],clip=null;d.style.cssText='max-height:92vh;overflow:auto';
var v=el(d,'video','');v.muted=true;v.playsInline=true;v.autoplay=true;v.style.cssText='width:100%;max-height:240px;background:#000;border-radius:12px';
var pb=el(d,'button','📷 Take photo',snap),list=el(d,'div',''),rb=el(d,'button','🎥 Record video',record),play=el(d,'video',''),er=el(d,'p',''),again=el(d,'button','Open camera again',start);
pb.className=rb.className='btn';again.className='btn grey';er.className='red';play.controls=true;play.playsInline=true;play.style.cssText='width:100%;max-height:200px';play.style.display=again.style.display='none';pb.disabled=rb.disabled=true;
function live(){return v.isConnected&&v.getClientRects().length}
function stopAll(s){s.getTracks().forEach(function(t){t.stop()})}
var w=setInterval(function(){if(!live()){clearInterval(w);clearInterval(tm);if(st)stopAll(st);st=null}},500);
function fail(){er.textContent='Camera could not open. Allow camera permission and try again.';again.style.display=''}
function start(){er.textContent='';again.style.display='none';var md=navigator.mediaDevices,c={facingMode:'environment'};if(!md||!md.getUserMedia){fail();return}
md.getUserMedia({video:c,audio:true}).catch(function(){return md.getUserMedia({video:c})}).then(function(s){if(!live()){stopAll(s);return}st=s;v.srcObject=s;pb.disabled=rb.disabled=false},fail)}
function snap(){if(!v.videoWidth)return;var c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);c.toBlob(function(b){shots.push(b);var im=el(list,'img','');im.src=URL.createObjectURL(b);im.alt='Work photo, tap to remove';im.style.cssText='width:64px;height:64px;object-fit:cover;margin:4px;border-radius:8px';im.onclick=function(){shots.splice(shots.indexOf(b),1);im.remove()}},'image/jpeg',.85)}
function record(){if(rec&&rec.state==='recording'){rec.stop();return}if(!st)return;if(!window.MediaRecorder){er.textContent='Video recording is not supported on this phone.';return}
var parts=[],left=10;clip=null;play.style.display='none';rec=new MediaRecorder(st);rec.ondataavailable=function(e){parts.push(e.data)};
rec.onstop=function(){clearInterval(tm);rb.textContent='🎥 Record video';if(!live())return;clip=new Blob(parts,{type:rec.mimeType});play.src=URL.createObjectURL(clip);play.style.display=''};
rec.start();rb.textContent='⏹ Stop (10 s)';tm=setInterval(function(){if(--left<=0){clearInterval(tm);rec.stop()}else rb.textContent='⏹ Stop ('+left+' s)'},1000)}
el(d,'button','Upload and continue',function(){if(rec&&rec.state==='recording')return;if(!shots.length||!clip){er.textContent='Take at least one photo and one video.';return}x.dataset.proof=shots.length+' photo(s), 1 video';OC.emit('work-proof',{photos:shots,video:clip});payStep(x)}).className='btn gbtn';el(d,'button','Close',shut).className='btn grey';start()}
function payStep(x){var d=popup('Collect payment','Take ₹'+x.dataset.est+' from the customer.');
var q=window.qr();if(q){var im=el(d,'img','');im.src=q;im.alt='Payment QR code';im.className='qri';el(d,'p','Customer can scan to pay ₹'+x.dataset.est+'. Check the money has arrived before pressing Online received.')}else el(d,'p','For online payment, add your QR code in Profile.');
var payUrl='upi://pay?pa=omaacompany@upi&pn=OMAA%20Company&am='+encodeURIComponent(x.dataset.est)+'&cu=INR';
var pl=el(d,'a','🔗 Open UPI Payment Link',null);pl.href=payUrl;pl.className='btn';pl.style.cssText='display:block;text-align:center;text-decoration:none';
var ws=el(d,'a','📲 Send Payment Link on WhatsApp',null);ws.href='https://wa.me/?text='+encodeURIComponent('OMAA Company Payment Link (₹'+x.dataset.est+'): '+payUrl);ws.target='_blank';ws.rel='noopener';ws.className='btn';ws.style.cssText='display:block;text-align:center;text-decoration:none;background:#17803d';
['Cash','Online'].forEach(function(p){el(d,'button',p+' received',function(){if(!x.dataset.pay){var c=Math.round(+x.dataset.est*.15);window.cr-=c;if(window.cr<0){window.due=(window.due||0)-window.cr;window.cr=0}OC.emit('payment',{amount:+x.dataset.est,mode:p,commission:c});window.used.push([new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+', 15% commission',c,'Customer paid '+p])}x.dataset.pay=p;shut();finish(x,draw)}).className='btn gbtn'});el(d,'button','Close',shut).className='btn grey'}
var hh=document.getElementById('hh'),hcur='all',tj='today';
function when(x){return Date.parse((x.innerHTML.split('<br>')[2]||'').split(',')[0])}
function draw(){m.textContent='';hh.textContent='';var all=[].slice.call(a.children),t0=new Date().setHours(0,0,0,0);
function of(k){return all.filter(function(x){var st=x.dataset.s;if(k==='today')return st==='rev'||st==='acc'&&!(when(x)<t0);if(k==='rejt')return st==='rej'&&!(when(x)<t0);if(k==='all')return true;if(k==='pend')return st==='acc'&&when(x)<t0;return st===k})}
document.getElementById('rc2').textContent=of('rejt').length;if(document.getElementById('rc4'))document.getElementById('rc4').textContent=of('later').length;document.getElementById('rc3').textContent=of('rej').length;
[[m,of(tj==='paused'?'later':tj),tj==='rejt'?'No rejected jobs.':tj==='paused'?'No paused jobs.':'No jobs for today.'],[hh,of(hcur),'No jobs here.']].forEach(function(g){var m=g[0];g[1].forEach(function(x){var li=x.cloneNode(true);m.appendChild(li);
var p=li.innerHTML.split('<br>'),st='';if(p.length>3){st=p[3];li.innerHTML=p[0].replace(/ \\((demo|sample)\\)/,'');var nm=document.createElement('div');nm.className='nm';nm.innerHTML=p[1].split(',')[0];li.prepend(nm);var job=li.querySelector('b').textContent,iss=x.dataset.issue||{Microwave:'Not heating',Geyser:'No hot water',RO:'Low water flow',Chimney:'Low suction',Refrigerator:'Not cooling',Washing:'Drum not spinning',AC:'Not cooling'}[job.split(' ')[0]]||'Not specified';el(li,'div','🔧 '+iss).className='iss';el(li,'div','').className='when';li.lastChild.innerHTML='🗓 '+p[2]}if(x.dataset.a&&x.dataset.s!=='rej'){var lc=el(li,'div','');lc.className='loc adr';el(lc,'span',x.dataset.a);var go=el(lc,'a','📍');go.href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(x.dataset.a);go.target='_blank';go.setAttribute('aria-label','Open map');go.className='map';go.rel='noopener'}if(x.dataset.s==='acc'){var box=el(li,'div','');box.className='loc cust';el(box,'span',x.dataset.tel||'+91 98XXX XXX01');var tel=el(box,'a','📞');tel.href='tel:'+(x.dataset.tel||'+910000000001');tel.className='call';tel.setAttribute('aria-label','Call customer');}
if(x.dataset.s==='done'&&x.dataset.at){var dn=el(li,'div','');dn.className='loc dn';var w=li.querySelector('.when');if(w)w.remove();var val=+(x.dataset.est||350);el(dn,'span','💰 Job value: ₹'+val+(x.dataset.pay?' ('+x.dataset.pay+')':'')).className='fee';el(dn,'span','🕒 Completed: '+x.dataset.at);var rt=el(dn,'span','Customer rating: '+(x.dataset.star?'':'collected by admin'));if(x.dataset.star){el(rt,'span','★'.repeat(+x.dataset.star)).style.cssText='color:#f5a400;font-size:20px;letter-spacing:2px';if(x.dataset.fb)el(rt,'span',' “'+x.dataset.fb+'”')}var on=warranty(x).some(function(w){return w.state==='ok'});el(dn,'span',on?'🛡 Warranty Active':'🛡 Warranty Expired').className=on?'wst':'wst off';el(dn,'span','✓ Completed').className='badge';el(dn,'button','Invoice',function(){invoice(x)}).className='btn'}
if(x.dataset.s==='rev')el(li,'div','Warranty revisit: given to you because you did this job.').className='fee';
if(x.dataset.s==='acc'){el(box,'div','Visit charge: ₹'+(x.dataset.charge||350)).className='fee';var last=el(box,'div','');last.className='last';last.appendChild(li.querySelector('.when'));
if(x.dataset.pause){el(last,'span','⏸ Paused till '+pt(+x.dataset.pause)).className='pz';el(last,'button','▶ Open job',function(){resume(x)}).className='btn gbtn'}
else{el(last,'button',x.dataset.ok?'Continue job':x.dataset.go?'Make estimate':'Start job',function(){x.dataset.ok?workStep(x):x.dataset.go?estStep(x):x.dataset.selfie?otpStep(x):selfieStep(x)}).className='btn';if(x.dataset.go)el(last,'button','⏸ Pause',function(){pauseStep(x)}).className='btn grey'}}else if(st&&!(x.dataset.s==='done'&&x.dataset.at)){el(li,'div',st).className='badge'}
if(x.dataset.s!=='acc'&&x.dataset.s!=='rev')return;var dd=el(li,'details',''),sm=el(dd,'summary','⋮');sm.setAttribute('aria-label','Job options');var row=el(dd,'div','');row.className='act';
[['done','Complete'],['rev','Revisit'],['rej','Reject']].forEach(function(o){if(o[0]===x.dataset.s||o[0]==='rej'&&x.dataset.s!=='acc')return;var sure=false,btn=el(row,'button',o[1],function(){if(o[0]==='can'&&!sure){sure=true;btn.textContent='Tap again to cancel';return}if(o[0]==='rej'){if(x.dataset.go){btn.textContent='Job already started';return}if(!sure){sure=true;btn.textContent='Tap again to reject';return}}
if(o[0]==='done'&&x.dataset.s==='acc'&&!x.dataset.go){btn.textContent='Start the job with OTP first';return}if(o[0]==='done'){if(x.dataset.s==='rev')finish(x,draw);else if(x.dataset.ok)proofStep(x);else btn.textContent='Get the estimate approved first';return}[].forEach.call(x.childNodes,function(t){if(t.nodeType===3)t.textContent=t.textContent.replace(/^[✓↻] (Accepted|Revisit)/,(o[0]==='rev'?'↻ ':o[0]==='rej'?'✕ ':'✓ ')+T[o[0]])});x.dataset.s=o[0];if(o[0]==='done')x.dataset.today=1;draw()});btn.dataset.o=o[0]})});
if(!m.children.length)el(m,'li',g[2])})}
document.addEventListener('visibilitychange',function(){if(!document.hidden)draw()});setInterval(draw,3600000);
document.querySelectorAll('[data-tj]').forEach(function(b){b.onclick=function(){tj=b.dataset.tj;document.querySelectorAll('[data-tj]').forEach(function(y){y.setAttribute('aria-pressed',y===b)});draw()}});
document.querySelectorAll('button[data-f]').forEach(function(b){b.addEventListener('click',function(){hcur=b.dataset.f;draw()})});
new MutationObserver(function(){draw()}).observe(a,{childList:true});draw()})();
</script>
<div id="sec" class="w" hidden></div><nav id="nav"><button type="button" data-n="home"><svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8M6 9v12h12V9"/></svg>Home</button><button type="button" data-n="lead"><svg viewBox="0 0 24 24"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>Leads</button><button type="button" data-n="jobs"><svg viewBox="0 0 24 24"><path d="M3 8h18v12H3zM9 8V4h6v4"/></svg>My Jobs</button><button type="button" data-n="earn"><svg viewBox="0 0 24 24"><path d="M7 4h11M7 9h11M7 4c9 0 9 10 0 10l8 7"/></svg>Earnings</button><button type="button" data-n="me"><svg viewBox="0 0 24 24"><path d="M12 4a4 4 0 100 8 4 4 0 000-8M4 21c1-6 15-6 16 0"/></svg>Profile</button></nav>
<script>
(function(){var $=function(i){return document.getElementById(i)},main=document.querySelector('main'),sec=$('sec'),bs=document.querySelectorAll('#nav button');
window.cr=0;
window.used=[];
var subs=window.subs=[];
window.walletRows=function(){function row(c,a,m,v){return '<p class="wh '+c+'"><span>'+a+'<small>'+m+'</small></span><b>'+v+'</b></p>'}
return window.subs.slice().reverse().map(function(x){return row('in',x[0]+', recharge','Paid by '+(x[3]||'UPI'),'+₹'+x[1])}).join('')+window.used.slice().reverse().map(function(u){return row('out',u[0],u[2]||'Paid from wallet','−₹'+u[1])}).join('')};
function months(){var n=new Date();return [5,4,3,2,1,0].map(function(i){return new Date(n.getFullYear(),n.getMonth()-i,1).toLocaleString('en',{month:'short'})})}
function slot(t){var n=new Date(),d=new Date(typeof t==='string'?Date.parse(t.split(',')[0]):t);return 5-((n.getFullYear()-d.getFullYear())*12+n.getMonth()-d.getMonth())}
function col(i,sel,m,label,bars){return '<button type="button" data-m="'+i+'" aria-pressed="'+(i===sel)+'"><span><small style="bottom:'+(Math.max.apply(null,bars.map(function(b){return b[0]}))*100)+'%">'+label+'</small>'+bars.map(function(b,j){return '<i class="'+b[1]+(bars.length>1?' h'+j:'')+'" style="height:'+(b[0]*100)+'%"></i>'}).join('')+'</span>'+m+'</button>'}
function chart(title,head,cols){return '<div class="chart"><h3>'+title+'</h3><p>'+head+'</p><div class="gr">'+cols.join('')+'</div><small>Swipe left or right to see other months.</small></div>'}
function leadGraph(sel){var M=months(),ok=[0,0,0,0,0,0],no=[0,0,0,0,0,0],L=[];try{L=JSON.parse(localStorage.getItem('oc-leads'))||[]}catch(e){}
L.forEach(function(l){var i=slot(l.t);if(i>=0&&i<6)(l.ok?ok:no)[i]++});var top=Math.max.apply(null,ok.concat(no,1))*1.2;
var box=document.getElementById('lgr');box.innerHTML=chart('Leads per month',M[sel]+': <strong class="up">'+ok[sel]+' accepted</strong> · <strong class="down">'+no[sel]+' missed or rejected</strong>',M.map(function(m,i){return col(i,sel,m,ok[i]+' / '+no[i],[[ok[i]/top,'pl'],[no[i]/top,'dn']])}));
box.querySelectorAll('[data-m]').forEach(function(b){b.onclick=function(){leadGraph(+b.dataset.m)}});box.querySelector('.gr').scrollLeft=sel>=3?9999:0}
function wallet(sel){
var M=months(),on=[0,0,0,0,0,0],ca=[0,0,0,0,0,0],jb=[0,0,0,0,0,0];
[].forEach.call($('hl').children,function(x){if(x.dataset.s!=='done'||!x.dataset.at)return;var i=slot(x.dataset.at),v=+(x.dataset.est||(x.textContent.match(/₹([0-9]+)/)||[])[1]||0);if(i<0||i>5)return;(x.dataset.pay==='Online'?on:ca)[i]+=v;jb[i]++});
try{(JSON.parse(localStorage.getItem('oc-amc'))||[]).forEach(function(a){var i=slot(a.s);if(a.solo&&i>=0&&i<6)(a.c.pay==='Online'?on:ca)[i]+=a.c.total})}catch(e){}
var inc=M.map(function(_,i){return on[i]+ca[i]});
function R(n){return '₹'+n.toLocaleString('en-IN')}
function graph(title,v,fmt){var top=Math.max.apply(null,v.concat(1))*1.2,prev=sel?v[sel-1]:0,d=v[sel]-prev;
var tag=!d?'':' <em class="'+(d<0?'down':'up')+'">'+(d<0?'▼ ':'▲ ')+(prev?Math.abs(Math.round(d/prev*100))+'%':fmt(Math.abs(d)))+'</em>';
return chart(title,'<strong>'+fmt(v[sel])+'</strong> in '+M[sel]+tag,v.map(function(x,i){return col(i,sel,M[i],fmt(x),[[x/top,i&&x<v[i-1]?'dn':'pl']])}))}
sec.innerHTML='<h2>Wallet</h2><div class="card wal">'+'Wallet'+'<br><b>₹'+window.cr+'</b><br><small>15% commission on your work is cut from here.</small>'+(window.due?'<br><b>Due ₹'+window.due+'</b>':'')+'<select id="pm" aria-label="Payment mode"><option>UPI</option><option>Debit card</option><option>Net banking</option></select><div class="rec">'+[500,1000,2000].map(function(v){return '<button type="button" data-buy="'+v+'">+ ₹'+v+'</button>'}).join('')+'</div></div><h2>My earnings</h2>'+graph('Monthly income',inc,R)+graph('Jobs per month',jb,function(x){return x+' jobs'});
sec.insertAdjacentHTML('beforeend','<h3>Wallet history</h3>'+walletRows());
sec.querySelectorAll('[data-buy]').forEach(function(b){b.onclick=function(){var v=+b.dataset.buy;var q=Math.min(v,window.due||0);window.due=(window.due||0)-q;window.cr+=v-q;OC.emit('recharge',{amount:v,mode:$('pm').value});subs.push([new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),v,v/100,$('pm').value]);wallet(sel)}});
sec.querySelectorAll('[data-m]').forEach(function(b){b.onclick=function(){wallet(+b.dataset.m)}});
sec.querySelectorAll('.gr,.mbx').forEach(function(s){s.scrollLeft=sel>=3?s.scrollWidth:0});
sec.querySelectorAll('[data-sl]').forEach(function(b){b.onclick=function(){var c=b.closest('.chart'),n=c.nextElementSibling;[c.querySelector('.gr'),n&&n.classList.contains('mbx')?n:null].forEach(function(s){if(s)s.scrollBy({left:b.dataset.sl*s.clientWidth,behavior:'smooth'})})}})}
function show(k){bs.forEach(function(b){if(b.dataset.n===k)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
var home=k==='home';main.hidden=!home;sec.hidden=home;
if(k==='home')scrollTo(0,0);if(home)return;scrollTo(0,0);if(k==='jobs')myJobs('all');
if(k==='lead'&&!plan.left)sec.innerHTML='<h2>Leads</h2><p class="card">No leads left. Buy a subscription to get leads.</p>';else if(k==='lead')sec.innerHTML='<h2>Leads</h2><p class="card"><b>AC service</b><br>Delhi, 4 km away</p><p class="card"><b>Geyser installation</b><br>Noida, 6 km away</p>';
if(k==='lead'){sec.insertAdjacentHTML('beforeend','<div id="lgr"></div>');plan.draw();leadGraph(5)}
if(k==='earn')wallet(5);
if(k==='me'){sec.innerHTML='';$('pp').hidden=false}}
bs.forEach(function(b){b.onclick=function(){show(b.dataset.n)}});show('home')})();
</script>
<script>
window.closeAll=function(keep){['pp','np','cp','hist','est','fin','rate','sv'].forEach(function(i){var e=document.getElementById(i);if(e&&i!==keep)e.hidden=true});document.querySelectorAll('[aria-label="Job step"]').forEach(function(e){e.hidden=true})};
(function(){var p=['pp','np','cp'].map(function(i){return document.getElementById(i)}),m=new MutationObserver(function(){document.body.classList.toggle('panel',p.some(function(x){return !x.hidden}))});p.forEach(function(x){m.observe(x,{attributes:true,attributeFilter:['hidden']})})})();
document.addEventListener('click',function(e){var t=e.target.closest('#nav button,header button,summary,#pp a');if(!t)return;
if(!t.matches('summary'))closeAll(t.dataset.p);
document.querySelectorAll('details[open]').forEach(function(d){if(d!==t.parentNode)d.open=false})},true);
(function(){var $=function(i){return document.getElementById(i)},K='oc-photo',ic=document.querySelector('[data-p=pp]'),lk=$('refl').value;
$('pk').innerHTML=$('ky').innerHTML;
document.addEventListener('change',function(e){var i=e.target;if(i.className!=='kup'||!i.files[0])return;document.querySelectorAll('[data-st="'+i.dataset.k+'"]').forEach(function(s){s.textContent='✓ Photo added for admin approval.'})});
function put(u){$('pav').textContent='';$('pav').style.backgroundImage='url('+u+')';ic.innerHTML='';ic.style.background='url('+u+') center/cover'}
try{var s=localStorage.getItem(K);if(s)put(s)}catch(e){}
document.querySelectorAll('.pin').forEach(function(i){i.onchange=function(){var f=i.files[0];if(!f)return;var img=new Image(),rd=new FileReader();img.onload=function(){var c=document.createElement('canvas'),m=Math.min(img.width,img.height);c.width=c.height=240;c.getContext('2d').drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,240,240);var u=c.toDataURL('image/jpeg',.85);put(u);try{localStorage.setItem(K,u)}catch(e){}};rd.onload=function(){img.src=rd.result};rd.readAsDataURL(f)}});
$('refw').href='https://wa.me/?text='+encodeURIComponent('Join OMAA Company as a partner: '+lk);
$('refc').onclick=function(){function ok(){$('refm').textContent='Link copied.'}function no(){$('refl').select();$('refm').textContent='Select the link and copy it.'}navigator.clipboard?navigator.clipboard.writeText(lk).then(ok,no):no()}})();
</script>
<script>
(function(){var $=function(i){return document.getElementById(i)};
function press(b){[].forEach.call(b.parentNode.children,function(x){x.setAttribute('aria-pressed',x===b)})}
function credits(){$('mc').innerHTML='<p class="card"><b>Wallet balance ₹'+window.cr+'</b></p>'+walletRows()}
function view(v){$('hist').dataset.view=v;$('jh').hidden=v!=='jh';$('mc').hidden=v!=='mc';$('hb').hidden=v!=='hb';$('ky').hidden=v!=='ky';$('mh').textContent=v==='jh'?'My Job History':v==='mc'?'My Wallet':v==='hb'?'Service Zone':v==='ky'?'KYC Details':'Menu';if(v==='mc')credits()}
document.querySelectorAll('[data-v]').forEach(function(b){b.onclick=function(){view(b.dataset.v)}});$('bk').onclick=function(){view('')};
$('hist').addEventListener('click',function(e){if(e.target===this)this.hidden=true});
document.querySelectorAll('button[data-f]').forEach(function(b){b.onclick=function(){press(b);$('hl').dataset.f=b.dataset.f}});
$('menu').addEventListener('click',function(){view('')});view('')})();
</script>
<div id="rate" role="dialog" aria-label="Rate card" hidden><div><h2 id="rn">Rate card</h2><p><small>OMAA Company standard rate card</small></p><div id="rl"></div><button type="button" class="btn" style="width:100%;background:#555" onclick="this.closest('#rate').hidden=true">Close</button></div></div>
<div id="est" role="dialog" aria-label="Parts estimate" hidden><div><h2 id="eh">Rate card</h2><p><small>Tick the parts, or add your own.</small></p><div id="el"></div><div class="man"><input id="mn" placeholder="Part name" aria-label="Part name"><input id="mp" type="number" min="1" placeholder="₹" aria-label="Part price"><button type="button" class="btn" id="ma">Add</button></div><p class="row"><b>Total</b><b id="et"></b></p><button type="button" class="btn" id="eg">Generate estimate</button><div id="ea" hidden><div id="ev"></div><input id="wn" type="tel" placeholder="Customer WhatsApp number" aria-label="Customer WhatsApp number"><a class="btn" id="es" href="https://wa.me/" target="_blank" rel="noopener" style="text-align:center">Share estimate on WhatsApp</a><button type="button" class="btn" id="eo" style="background:var(--g)">Customer approved, start work</button></div><p id="em" role="status"></p><button type="button" class="btn" id="ec" style="background:#555">Close</button></div></div>
<script>
window.RATES={AC:[['Capacitor',450],['Fan motor',2200],['Gas refill',2500],['PCB',3200]],Washing:[['Drain pump',900],['Belt',350],['Door lock',700],['PCB',2800]],Refrigerator:[['Thermostat',600],['Relay',350],['Gas refill',2200],['Compressor',4500]],Microwave:[['Fuse',150],['Door switch',300],['Magnetron',1800]]};
window.showRates=function(c){var l=[['Service charge',350]].concat(window.RATES[c.split(' ')[0]]||[['Spare part',500],['Wiring',300]]);
document.getElementById('rn').textContent=c+' rate card';document.getElementById('rl').innerHTML=l.map(function(p){return '<p class="row"><span>'+p[0]+'</span><b>₹'+p[1]+'</b></p>'}).join('');document.getElementById('rate').hidden=false};
function openEst(x,done){var $=function(i){return document.getElementById(i)},name=x.querySelector('b').textContent,
P=window.RATES,
list=[['Service charge',350]].concat(P[name.split(' ')[0]]||[['Spare part',500],['Wiring',300]]),total=0,text='';
$('el').innerHTML=list.map(function(p,i){return '<label class="row"><span><input type="checkbox" value="'+i+'"'+(i?'':' checked disabled')+'> '+p[0]+'</span><b>₹'+p[1]+'</b></label>'}).join('');
function sum(){total=0;var lines=[];$('el').querySelectorAll('input:checked').forEach(function(c){var p=list[c.value];total+=p[1];lines.push(p[0]+': ₹'+p[1])});text=name+'\\n'+lines.join('\\n')+'\\nTotal: ₹'+total;$('et').textContent='₹'+total;$('ea').hidden=true;$('em').textContent=''}
$('eh').textContent=name.replace(/ (repair|service).*$/,'')+' rate card';
$('ma').onclick=function(){var n=$('mn').value.trim(),v=Math.round(+$('mp').value);if(!n||!(v>0)){$('em').textContent='Enter a part name and price.';return}
var i=list.push([n,v])-1,l=document.createElement('label'),sp=document.createElement('span'),c=document.createElement('input'),pr=document.createElement('b');l.className='row';c.type='checkbox';c.value=i;c.checked=true;sp.append(c,' '+n);pr.textContent='₹'+v;l.append(sp,pr);$('el').appendChild(l);$('mn').value=$('mp').value='';sum()};
$('wn').value='';$('el').onchange=sum;sum();closeAll();$('est').hidden=false;
$('eg').onclick=function(){var v=$('ev'),parts=0,svc=0,n=0;v.textContent='';
function line(a,b,c){var r=document.createElement('p'),x=document.createElement('span'),y=document.createElement('b');r.className='el '+(c||'');x.textContent=a;y.textContent=b;r.append(x,y);v.appendChild(r)}
line('Item','Rate','hd');$('el').querySelectorAll('input:checked').forEach(function(c){var p=list[c.value];line(p[0],'₹'+p[1]);if(c.value==0)svc+=p[1];else{parts+=p[1];n++}});
line('Summary','','hd');line('Service charge','₹'+svc);line('Parts ('+n+')','₹'+parts);line('Total payment','₹'+total,'tot');$('ea').hidden=false;$('ea').scrollIntoView()};
$('es').onclick=function(e){var n=$('wn').value.replace(/\\D/g,'').slice(-10);var raw=$('wn').value.trim();if(raw&&!/^(91)?[6-9][0-9]{9}$/.test(raw.replace(/[\\s+-]/g,''))){e.preventDefault();$('em').textContent='Enter a valid 10-digit mobile number.';return}this.href='https://wa.me/'+(n.length===10?'91'+n:'')+'?text='+encodeURIComponent('OMAA Company estimate\\n'+text);$('em').textContent='Press send in WhatsApp, then wait for the customer’s approval.'};
$('ec').onclick=function(){$('est').hidden=true};
$('eo').onclick=function(){x.dataset.ok=1;OC.emit('estimate-approved',{total:total,items:text});x.dataset.est=total;x.dataset.items=text;[].forEach.call(x.childNodes,function(t){if(t.nodeType===3)t.textContent=t.textContent.replace(/₹[0-9]+/,'₹'+total)});$('est').hidden=true;done()}}
</script>
<div id="fin" class="ov" role="dialog" aria-label="Rating and invoice" hidden><div id="fb"></div></div>
<script>
(function(){var f=document.getElementById('fin'),b=document.getElementById('fb');
function add(tag,text,fn,cls){var e=document.createElement(tag);e.textContent=text;if(fn){e.type='button';e.onclick=fn}if(cls)e.className=cls;b.appendChild(e);return e}
function open(){closeAll();b.textContent='';f.hidden=false}
function day(d){return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}
function back(){f.hidden=true;document.getElementById('hist').hidden=false;document.querySelector('[data-v=jh]').click();document.querySelector('button[data-f=done]').click()}
window.finish=function(x,done){open();add('h2','Close this job?');add('p','After closing, ask the customer to rate OMAA Company.');
add('button','Close job',function(){var now=new Date(),w=new Date(now),q=new Date(now);w.setDate(w.getDate()+90);q.setDate(q.getDate()+45);x.dataset.at=now.toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true});x.dataset.war=day(w)+' (parts), '+day(q)+' (repair)';x.dataset.today=1;
[].forEach.call(x.childNodes,function(t){if(t.nodeType===3)t.textContent=t.textContent.replace(/^[✓↻] (Accepted|Revisit)/,'✓ Completed')});x.dataset.s='done';done();OC.emit('job-closed',{at:x.dataset.at});rateScreen(x,done)},'btn gbtn');
add('button','Back',function(){f.hidden=true},'btn grey')};
window.rateScreen=function(x,done){open();add('h2','✓ Job closed');add('p','Admin will send the rating request to the customer.');add('button','View invoice',function(){invoice(x)},'btn');add('button','Close',function(){f.hidden=true},'btn grey')};
window.invoice=function(x){open();
function box(cls){var e=add('div','',null,cls);return e}
function row(p,l,r,cls){var e=document.createElement('p'),a=document.createElement('span'),c=document.createElement('b');e.className=cls||'';a.textContent=l;c.textContent=r;e.append(a,c);p.appendChild(e)}
var job=x.querySelector('b').textContent,m=x.textContent.match(/₹([0-9]+)/),amt=x.dataset.est||(m?m[1]:'0'),items=[];
(x.dataset.items||'').split('\\n').forEach(function(t){var k=t.match(/^(.*): ₹([0-9]+)$/);if(k&&k[1]!=='Total')items.push([k[1],k[2]])});if(!items.length)items=[[job,amt]];
var inv=box('inv'),h=document.createElement('div');h.className='ih';h.innerHTML='<strong>OMAA Company</strong><small>OC Partner</small><em>INVOICE</em>';inv.appendChild(h);
row(inv,'Invoice no','OC-4826-'+(x.dataset.at||'').replace(/[^0-9]/g,'').slice(-6));row(inv,'Date',x.dataset.at);
row(inv,'Customer',(x.innerHTML.split('<br>')[1]||'').split(',')[0]);row(inv,'Partner',document.querySelector('.who b').textContent+' (ID 4826)');row(inv,'Service',job);
row(inv,'Item','Amount','hd');items.forEach(function(i){row(inv,i[0],'₹'+i[1])});row(inv,'Total','₹'+amt,'tot');
if(x.dataset.pay)row(inv,'Payment','Paid by '+x.dataset.pay);
row(inv,'Warranty','','hd');warranty(x).forEach(function(w){var d=document.createElement('div');d.className='wr '+w.state;var n=document.createElement('b'),t=document.createElement('span');n.textContent=w.name;t.textContent=w.text;d.append(n,t);if(w.label){var l=document.createElement('i');l.textContent=w.label;d.appendChild(l)}inv.appendChild(d)});
add('p','✓ Invoice sent to admin. Admin shares it with the customer.');add('button','Close',back,'btn grey')}})();
</script>
<script>
(function(){var $=function(i){return document.getElementById(i)},R=Math.PI/180;
function alt(t){var d=t/864e5-10957.5,g=(357.529+.98560028*d)*R,L=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,e=23.439*R,ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L)),H=(280.46061837+360.98564736629*d+77.45)*R-ra,lat=28.67*R;return Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H))/R}
function show(){var t=Date.now(),a=alt(t),up=alt(t+6e5)>a,k=a<-.83?['🌙','Night','night']:a<8?(up?['🌅','Sunrise','dawn']:['🌇','Sunset','dawn']):['☀️','Sunny day','sun'];$('wi').textContent=k[0];$('wt').textContent=k[1];var g=$('greet').classList;g.remove('sun','night','dawn');g.add(k[2])}
show();setInterval(show,60000);
})();
</script>
<style>
#done{color:#17803d;font-weight:800}
.xb{float:right;margin-left:auto;align-self:flex-end;justify-self:end;position:sticky;top:0;z-index:2;width:40px;height:40px;flex:none;padding:0;border:0;border-radius:50%;background:#eceefa;color:#242426;font:800 18px/40px sans-serif;cursor:pointer}
#sv legend{width:calc(100% - 48px)}
.bb{display:block;justify-self:start;align-self:flex-start;margin:0 0 8px;min-height:40px;padding:0 14px 0 8px;border:0;border-radius:10px;background:#eceefa;color:#35379f;font:600 16px Mukta,sans-serif;cursor:pointer}
</style>
<script>
(function(){var $=function(i){return document.getElementById(i)};
function btn(cls,text,label,fn){var b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.setAttribute('aria-label',label);b.onclick=function(e){e.stopPropagation();fn()};return b}
function back(box,fn){box.prepend(btn('bb','‹ Back','Back',fn))}
function cross(box,fn){box.prepend(btn('xb','✕','Close',fn))}
['pp','np','cp'].forEach(function(i){back($(i),function(){$(i).hidden=true;var c=document.querySelector('#nav [aria-current]');if(c&&c.dataset.n==='me')document.querySelector('#nav [data-n=home]').click()})});
back($('est').firstElementChild,function(){$('est').hidden=true});
back($('rate').firstElementChild,function(){$('rate').hidden=true});
back($('hist').firstElementChild,function(){if($('hist').dataset.view)$('bk').click();else $('hist').hidden=true});
$('bk').style.display='none';
cross($('sv'),function(){$('sv').hidden=true});
document.querySelectorAll('.ov').forEach(function(o){
function put(){var c=o.id==='fin'?$('fb'):o.firstElementChild;if(c&&c.firstChild&&!c.querySelector(':scope>.xb'))cross(c,function(){o.hidden=true})}
new MutationObserver(put).observe(o,{childList:true,subtree:true});put()});
})();
</script>
<style>*{-webkit-tap-highlight-color:transparent}.who b,.who span,.who small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}</style>
<script>
(function(){var $=function(i){return document.getElementById(i)},K='oc-wallet';
try{var w=JSON.parse(localStorage.getItem(K));if(w){window.cr=w.cr;window.due=w.due||0;[['used',w.used],['subs',w.subs]].forEach(function(a){window[a[0]].length=0;[].push.apply(window[a[0]],a[1])})}}catch(e){}
function save(){try{localStorage.setItem(K,JSON.stringify({cr:window.cr,due:window.due||0,used:window.used,subs:window.subs}))}catch(e){}}
['click','pointerup','keyup'].forEach(function(t){document.addEventListener(t,function(){setTimeout(save,0)},true)});addEventListener('pagehide',save);
try{if(localStorage.getItem('oc-ok')&&!$('ok').hidden)$('ok').click()}catch(e){}
new MutationObserver(function(){try{localStorage.setItem('oc-ok',$('done').textContent?'1':'')}catch(e){}}).observe($('done'),{childList:true});
/* Android hardware back button: returns true if the page handled it */
window.onAndroidBack=function(){var q=function(s){var e=document.querySelector(s);return e&&e.offsetParent!==null||e&&e.getClientRects().length?e:null},e;
if(e=q('.ov:not([hidden])')){e.hidden=true;return true}
var am=document.getElementById('amc');if(am&&!am.hidden){am.hidden=true;return true}
var list=['#sv .xb','#jx','#est .bb','#rate .bb','#hist .bb','#pp .bb','#np .bb','#cp .bb','.page:not([hidden]) .top a'];
for(var i=0;i<list.length;i++)if(e=q(list[i])){e.click();return true}
var c=document.querySelector('#nav [aria-current]');if(c&&c.dataset.n!=='home'){document.querySelector('#nav [data-n=home]').click();return true}return false};
})();
</script>
<style>#est #ev{background:#fff;padding:0;margin:12px 0 8px;border:1px solid #dfe1f5;border-radius:12px;overflow:hidden}#est #ev .el{margin:0;display:flex;justify-content:space-between;gap:12px;padding:8px 12px;border-bottom:1px solid #eceefa}#ev .el span{min-width:0;overflow-wrap:anywhere}#ev .el b{white-space:nowrap}#est #ev .hd{background:#eceefa;font-weight:800}#est #ev .tot{background:#17803d;color:#fff;font-weight:800;font-size:19px;border:0}</style>
<style>.qri{display:block;width:220px;max-width:100%;margin:8px auto;border:1px solid #dfe1f5;border-radius:12px;background:#fff;padding:8px}.qri[hidden]{display:none}</style>
<script>
(function(){var $=function(i){return document.getElementById(i)},K='oc-qr',cur='';
try{cur=localStorage.getItem(K)||''}catch(e){}
window.qr=function(){return cur};
function show(){var i=document.querySelector('#pp .qri');i.hidden=!cur;if(cur)i.src=cur;$('qrx').hidden=!cur}
function set(u,msg){cur=u;show();try{u?localStorage.setItem(K,u):localStorage.removeItem(K)}catch(e){msg='QR code could not be saved on this phone.'}$('qrm').textContent=msg;OC.emit('qr-updated',{image:u})}
$('qrin').onchange=function(){var f=this.files[0];this.value='';if(!f)return;var img=new Image(),u=URL.createObjectURL(f);
img.onload=function(){var k=Math.min(1,800/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);set(c.toDataURL('image/png'),'✓ QR code added.')};
img.onerror=function(){$('qrm').textContent='Choose a photo of your QR code.'};img.src=u};
$('qrx').onclick=function(){set('','QR code removed.')};show()})();
</script>
<style>.inv{clear:both;width:100%;text-align:left;border:1px solid #dfe1f5;border-radius:12px;overflow:hidden;font-size:14px}.inv .ih{display:grid;background:#35379f;color:#fff;padding:14px}.ih strong{font-size:20px}.ih em{font-style:normal;font-weight:800;letter-spacing:3px;margin-top:6px}.inv p{display:flex;justify-content:space-between;gap:12px;margin:0;padding:7px 14px;border-bottom:1px solid #eceefa}.inv p b{text-align:right;min-width:0;overflow-wrap:anywhere}.inv .hd{background:#eceefa;font-weight:800}.inv .tot{background:#17803d;color:#fff;font-size:18px}.wr{display:grid;justify-items:start;gap:3px;padding:10px 14px;border-bottom:1px solid #eceefa}.wr i{font-style:normal;font-weight:800;border-radius:20px;padding:2px 10px;background:#e3f4e8;color:#17803d}.wr.exp i{background:#fde8e8;color:#c62828}.w-ok{color:#17803d}.w-exp{color:#c62828}</style>
<style>#hh .wst,#hm .wst{justify-self:start;border-radius:20px;padding:4px 14px;font-weight:800;background:#e3f4e8;color:#17803d}#hh .wst.off,#hm .wst.off{background:#fde8e8;color:#c62828}</style>
<style>body:has(#sec:not([hidden])) footer{display:none}.gr i.pl{background:linear-gradient(#34d399,#15803d)}.gr i.dn{background:linear-gradient(#fb7185,#c62828)}.gr i.h0{left:8%;width:40%}.gr i.h1{left:52%;width:40%}.gr button[aria-pressed=true]{color:var(--ink)}.gr{touch-action:pan-x pan-y}</style>
<script>(function(){function add(ok){var L=[];try{L=JSON.parse(localStorage.getItem('oc-leads'))||[];L.push({t:Date.now(),ok:ok});localStorage.setItem('oc-leads',JSON.stringify(L))}catch(e){}}
[['job-accepted',1],['job-rejected',0],['job-missed',0]].forEach(function(a){addEventListener('oc:'+a[0],function(){add(a[1])})})})();</script>
<style>.mj{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}.mj button{border:2px solid transparent;border-radius:12px;background:#eceefa;color:#242426;font:600 13px Mukta,sans-serif;padding:8px 2px;min-width:0}.mj b{display:block;font-size:24px;color:#35379f}.mj button[aria-pressed=true]{border-color:#35379f}.jc{border:1px solid #dfe1f5;border-radius:14px;padding:12px 14px;margin-bottom:10px}.jc b{color:#35379f;font-size:17px}.jc span{display:block}.jc i{display:inline-block;font-style:normal;font-weight:800;margin-top:4px}</style>
<script>
window.myJobs=function(f){var sec=document.getElementById('sec'),all=[].slice.call(document.getElementById('hl').children),
T=[['all','All jobs'],['acc','Open'],['done','Completed'],['rev','Revisit'],['can','Cancelled'],['rej','Rejected']],C={acc:'#35379f',done:'#17803d',rev:'#b45309',can:'#c62828',rej:'#c62828'};
function of(k){return all.filter(function(x){return k==='all'||x.dataset.s===k})}
function add(p,tag,text,cls){var e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;p.appendChild(e);return e}
sec.textContent='';add(sec,'h2','My Jobs: history');var g=add(sec,'div','','mj');
T.forEach(function(t){var b=add(g,'button','');b.type='button';add(b,'b',of(t[0]).length);b.append(t[1]);b.setAttribute('aria-pressed',t[0]===f);b.onclick=function(){myJobs(t[0])}});
of(f).forEach(function(x){var p=x.innerHTML.split('<br>'),d=add(sec,'div','','jc'),t=document.createElement('div');t.innerHTML=p[1]||'';
add(d,'b',x.querySelector('b').textContent);add(d,'span',t.textContent);t.innerHTML=p[2]||'';add(d,'span','🗓 '+t.textContent);
var st=x.dataset.s,name=T.filter(function(t){return t[0]===st})[0],amt=x.dataset.est||(x.textContent.match(/₹([0-9]+)/)||[])[1];
add(d,'i',(name?name[1]:st)+(st==='done'&&amt?' · ₹'+amt:'')).style.color=C[st]});
if(!of(f).length)add(sec,'p','No jobs here.')};
</script>
<style>#jh .seg{flex-wrap:wrap}#jh .seg button{flex:1 0 30%}</style>
<style>.plh b{font-size:28px;color:#35379f}.plb{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;margin:0 0 10px;padding:14px;border:2px solid #35379f;border-radius:14px;background:#fff;color:#242426;font:600 16px Mukta,sans-serif;cursor:pointer}.plb strong{font-size:22px;color:#35379f}.plb em{font-style:normal;background:#17803d;color:#fff;border-radius:8px;padding:6px 14px}</style>
<style>
#amc{position:fixed;inset:0;z-index:9;max-width:430px;margin:auto;overflow:auto;background:#f1f7fd;color:#242426;padding:calc(12px + env(safe-area-inset-top,0px)) 14px 30px}#amc[hidden]{display:none}
#amc .hd{display:flex;justify-content:space-between;align-items:center}.pl{border-radius:16px;padding:14px;color:#fff;margin-top:12px;background:linear-gradient(135deg,#1d4ed8,#4338ca)}.pl.f{background:linear-gradient(135deg,#0f766e,#0e7490)}.pl h3{font-size:19px}.pl button{margin-top:8px;width:100%;min-height:44px;border:0;border-radius:10px;background:#fff;color:#1e3a8a;font:800 15px Mukta,sans-serif;cursor:pointer}
.amx{background:#fff;border-radius:14px;padding:12px;margin-top:10px;border-top:5px solid #1d4ed8}.amx.f{border-top-color:#0f766e}.vs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}.vs button{min-height:58px;border:2px dashed #94a3b8;border-radius:12px;background:#fff;color:#334155;font:600 12px Mukta,sans-serif;cursor:pointer}.vs button{white-space:pre-line;line-height:1.3}.vs button.open{border:3px solid #17803d;color:#14532d;background:#dcfce7}.vs button.miss{border-color:#c62828;color:#c62828}.vs button.ok{border:0;background:#17803d;color:#fff}.vs button:disabled{opacity:.4}
.ov input:not(.otp),.ov textarea{width:100%;font:inherit;padding:10px;margin-top:8px;border:1px solid #8a8db5;border-radius:8px}
.ov .fl{display:flex;align-items:center;gap:8px;font-weight:400;min-height:34px;text-align:left}.ov .fl span{flex:1}.ov input[type=checkbox]{width:20px;height:20px;min-height:0;margin:0;padding:0}.sub,.tot{font-weight:800;margin-top:8px;white-space:pre-line}.dt{font-size:13px;background:#eef6ff;color:#242426;border-radius:10px;padding:8px 10px;margin-top:6px;text-align:left}
.ov [hidden]{display:none}.sub{text-align:left}.tot{font-size:19px;background:#fef3c7;border-radius:10px;padding:8px}.ch{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.ch button{flex:1 0 28%;min-height:48px;border:2px solid #35379f;border-radius:10px;background:#fff;color:#35379f;font:800 17px Mukta,sans-serif}.ch button.on{background:#35379f;color:#fff}
.br{display:flex;justify-content:space-between;gap:8px;text-align:left;padding:2px 0}.br.ln{border-top:1px solid #8a8db5;margin-top:4px;padding-top:4px}.br.big{font-size:22px;color:#17803d}.rem{display:block;width:100%;text-align:left;margin-bottom:8px;border:0;border-radius:12px;padding:10px;background:#fef3c7;color:#7c2d12;font:800 15px Mukta,sans-serif}
.ov .inv{text-align:left;font-size:13px;line-height:1.35;border-radius:8px;padding:14px;color:#262626}.xh,.amc-pty{display:flex;justify-content:space-between;gap:8px}.xh{border-bottom:3px solid #33399F;padding-bottom:8px}.xh small,.amc-pty small,.xh b{display:block}.logo2{display:inline-block;background:#33399F;color:#fff;font-weight:800;border-radius:7px;padding:2px 8px}.xr{text-align:right}.xr b{font-size:19px;color:#33399F}.amc-pty{margin:8px 0}.amc-pty>div{flex:1;background:#f1f2fb;border-radius:6px;padding:6px}.inv table{width:100%;border-collapse:collapse}.inv th{background:#33399F;color:#fff;text-align:left}.inv th,.inv td{padding:4px 5px;border-bottom:1px solid #dde}.inv td:last-child,.inv th:last-child{text-align:right;white-space:nowrap}.inv tr.ln{font-weight:800}.inv tr.gt{background:#33399F;color:#fff;font-weight:800;font-size:16px}.wd{margin:6px 0;font-style:italic}.bx{border:1px solid #33399F;border-radius:6px;padding:6px;margin-top:6px}.sg{text-align:right;white-space:pre-line;margin-top:8px}.ft{text-align:center;border-top:2px solid #33399F;margin-top:8px;padding-top:4px}.st{font-weight:800}
@media print{body>*:not(.ov.bill){display:none!important}.ov.bill{position:static;background:none;padding:0;display:block}.ov.bill>div{max-height:none;overflow:visible;max-width:none}.ov .np{display:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:12mm}}
.ov .amp h2{clear:both;color:#fff;background:linear-gradient(135deg,#1d4ed8,#4338ca);border-radius:12px;padding:12px;font-size:20px;margin-bottom:8px}.ov .amp.f h2{background:linear-gradient(135deg,#0f766e,#0e7490)}.ov .amp .chip{background:#eef2ff;border-radius:20px;padding:5px 12px;font-weight:600;margin-bottom:8px}.ov .amp.f .chip{background:#e0f7f4}.ov .amp .big{width:72px;height:72px;line-height:72px;margin:6px auto;border-radius:50%;background:#17803d;color:#fff;font-size:40px}.ov .amp .stars button{font-size:46px}.ov .amp .fl{border-bottom:1px solid #eceefa}.ov .amp input:not([type=checkbox]){border-radius:12px;min-height:48px}.ov .amp .btn{min-height:50px;border-radius:12px;font-size:17px}
</style>
<style>#amc .plan{display:block;width:100%;margin-top:10px;padding:16px;border:0;border-radius:14px;background:#1d4ed8;color:#fff;text-align:left;font:800 18px Mukta,sans-serif;cursor:pointer}#amc .plan.f{background:#0f766e}#amc .plan small{display:block;font-weight:400;font-size:14px}.dots{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:8px 0}.dots span{white-space:pre-line;text-align:center;font-size:11px;padding:6px 2px;border-radius:8px;background:#e8edf5}.dots span.ok{background:#17803d;color:#fff}.demo{width:100%;margin:6px 0;padding:8px;border:1px dashed #64748b;border-radius:8px;background:none;color:#475569;font:inherit}</style>
<div id="amc" role="dialog" aria-label="RO AMC" hidden></div>
<script>
(function(){var K='oc-amc',A=document.getElementById('amc'),list=[],P={c:'Complete RO AMC',f:'All Filter AMC'},pre={};
try{list=JSON.parse(localStorage.getItem(K))||[]}catch(e){}
function who(a){return a.n.trim().replace(/\\s+/g,' ').toLowerCase()+'|'+a.m}
function save(){try{localStorage.setItem(K,JSON.stringify(list))}catch(e){}}
function el(p,t,x,c,fn){var e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;if(fn){e.type='button';e.onclick=fn}p.appendChild(e);return e}
function day(d){return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}
var op=el(document.body,'div','','ov');op.hidden=true;
function pop(t,k){op.classList.remove('bill');op.textContent='';var d=el(op,'div','','amp '+(k||''));el(d,'h2',t);op.hidden=false;return d}
function shut(){op.hidden=true;op.classList.remove('bill')}
function field(d,label,type,val){var i=el(d,'input');i.type=type;i.placeholder=label;i.setAttribute('aria-label',label);i.value=val||'';return i}
function lines(c){return c.parts.map(function(f){return f[0]+': ₹'+f[1]}).concat(['Parts total: ₹'+c.sub,'Discount'+(c.pct?' '+c.pct+'%':'')+': −₹'+c.dis,'Repair amount: ₹'+(c.sub-c.dis),'AMC amount ('+c.name+'): ₹'+c.am,'Total: ₹'+c.total,c.pay?'Payment received: ₹'+c.total+' ('+c.pay+')':'Payment received: not recorded'])}
function detail(p,c,title){var b=el(p,'div','','dt');el(b,'b',title);lines(c).forEach(function(t){el(b,'div',t)})}
if(window.RATES)window.RATES.RO=[['Sediment filter',250],['Pre-carbon filter',300],['Post-carbon filter',300],['RO membrane',1500],['UF filter',450],['TDS / mineral cartridge',350],['Booster pump',1400],['SMPS adapter',600]];
function addM(t,n){var d=new Date(t),q=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(q,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return +d}
function due(a,i){return addM(a.s,3*(i+1))}
function state(a,i){return a.v[i]?'done':'wait'}
function next(a){for(var i=0;i<4;i++)if(!a.v[i])return i;return 4}
function cnt(a,k){return [0,1,2,3].filter(function(i){return state(a,i)===k}).length}
function row(d,l,v,c){var r=el(d,'p','','br '+(c||''));el(r,'span',l);el(r,'b',v)}
function words(n){var o='Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' '),t=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
function w(n){if(n<20)return n?o[n]:'';if(n<100)return t[Math.floor(n/10)]+(n%10?' '+o[n%10]:'');var u=[[10000000,'Crore'],[100000,'Lakh'],[1000,'Thousand'],[100,'Hundred']];for(var i=0;i<4;i++)if(n>=u[i][0])return w(Math.floor(n/u[i][0]))+' '+u[i][1]+(n%u[i][0]?' '+w(n%u[i][0]):'')}
return n?w(n):o[0]}
function bill(a,after){var c=a.c,d=pop('');d.textContent='';d.className='inv';op.classList.add('bill');
function R(n){return '₹'+n.toLocaleString('en-IN')}
var h=el(d,'div','','xh'),l=el(h,'div');el(l,'div','OC','logo2');el(l,'b','OMAA Company');el(l,'small','Home Appliance Repair & Service');var rt=el(h,'div','','xr');el(rt,'b','INVOICE');el(rt,'small','No: AMC-'+String(a.s).slice(-8));el(rt,'small','Date: '+day(a.s));
var bx=el(d,'div','','amc-pty'),p=el(bx,'div');el(p,'b','Service Provider');el(p,'small','OMAA Company, Plot No.197, Office No.2, Gaur City - 2 (Opp. Mahagun My Wood), Noida Extension');var q=el(bx,'div');el(q,'b','Bill To');el(q,'small',a.n);el(q,'small',a.m);if(c.addr)el(q,'small',c.addr);
var tb=el(d,'table');function tr(cells,cls){var r=el(tb,'tr','',cls);cells.forEach(function(v,i){var td=el(r,cls==='th'?'th':'td',v);if(cells.length===2&&!i)td.colSpan=3})}
tr(['#','Item','Qty','Amount'],'th');c.parts.forEach(function(f,i){tr([i+1,f[0],1,R(f[1])])});
tr(['Parts total',R(c.sub)],'ln');tr(['Discount '+(c.pct||0)+'%','− '+R(c.dis)]);tr(['Repair amount',R(c.sub-c.dis)],'ln');tr([c.name+' (1 year, 4 free services)',R(c.am)]);tr(['Grand Total',R(c.total)],'gt');tr(['Received'+(c.pay?' ('+c.pay+')':''),R(c.pay?c.total:0)]);tr(['Balance',R(c.pay?0:c.total)]);
el(d,'p','Amount in words: Rupees '+words(c.total)+' Only').className='wd';
var am=el(d,'div','','bx');el(am,'b','AMC: '+day(a.s)+' to '+day(a.e));[0,1,2,3].forEach(function(i){el(am,'div','Service '+(i+1)+': '+day(due(a,i)))});
el(d,'div','Warranty: parts 90 days, repair service 45 days.','bx');el(d,'div','For OMAA Company\\n\\n\\nAuthorized Signatory','sg');el(d,'div','Helpline: 9999251966 · omaacompany.com','ft');
el(d,'button','🖨 PDF / Print','btn np',function(){window.print()});el(d,'button','OK','btn gbtn np',function(){shut();if(after)after()})}
var rem=el(document.getElementById('hm').parentNode,'div');document.getElementById('hm').before(rem);
function remind(){rem.textContent='';list.forEach(function(a){var i=next(a);if(i>3)return;if(Date.now()>=due(a,i)&&a.nf!==i){a.nf=i;save();window.OC&&OC.emit('amc-due',{id:a.s,service:i+1,name:a.n,mobile:a.m})}if(a.rj)el(rem,'button',(a.rj==='new'?'🔔 New re-job from admin: ':'🔧 Accepted re-job: ')+a.n+', service '+(i+1),'rem',function(){open()})})}
window.amcRejob=function(id){var a=list.filter(function(o){return o.s===id})[0];if(!a||a.rj||next(a)>3)return false;a.rj='new';save();if(navigator.vibrate)navigator.vibrate([300,100,300]);if(A.hidden)remind();else draw();return true};
function add(k){var d=pop('💧 '+P[k],k),R=(window.RATES&&window.RATES.RO)||[],F=k==='f'?R.filter(function(f){return /filter|cartridge/i.test(f[0])}):R.slice(),disc=0,mode='',on=[];
var j0=pre.name&&[].filter.call(document.getElementById('hl').children,function(j){return j.dataset.s==='acc'&&j.querySelector('b').textContent.indexOf('RO ')===0&&j.innerHTML.indexOf(pre.name)>-1&&!j.dataset.amc})[0];
if(j0&&j0.dataset.items)j0.dataset.items.split('\\n').forEach(function(t){var q=t.match(/^(.*): ₹([0-9]+)$/);if(!q||q[1]==='Total'||q[1]==='Service charge')return;var f=F.filter(function(x){return x[0]===q[1]})[0];if(!f){f=[q[1],+q[2]];F.push(f)}on.push(f)});
function step(t){el(d,'p',t,'sub')}
function chips(items,sel,fn){var g=el(d,'div','','ch');items.forEach(function(it){var b=el(g,'button',it[0],it[1]===sel?'on':'',function(){[].forEach.call(g.children,function(c){c.className=c===b?'on':''});fn(it[1])})})}
step('1. Customer');var n=field(d,'Customer name','text',pre.name),m=field(d,'Mobile number (10 digits)','tel');
step('2. Parts changed (rate card)');var boxes=F.map(function(f){var l=el(d,'label','','fl'),c=el(l,'input');c.type='checkbox';c.checked=on.indexOf(f)>-1;el(l,'span',f[0]);el(l,'b','₹'+f[1]);c.onchange=sum;return c});
step('3. Discount on parts');chips([0,10,20,30,40,50].map(function(v){return[v+'%',v]}),0,function(v){disc=v;sum()});
step('4. AMC charge');var r=field(d,'AMC charge ₹','number'),tot=el(d,'p','','tot');r.oninput=sum;
function calc(){var parts=F.filter(function(f,i){return boxes[i].checked}),t=parts.reduce(function(x,f){return x+f[1]},0),dis=Math.round(t*disc/100),am=Math.max(0,Math.round(+r.value||0));return{pct:disc,parts:parts,sub:t,dis:dis,am:am,total:t-dis+am}}
function sum(){var c=calc();tot.textContent='Parts: ₹'+c.sub+'\\nDiscount: − ₹'+c.dis+'\\nAMC charge: + ₹'+c.am+'\\nCustomer pays: ₹'+c.total}
sum();step('5. Full payment by');chips([['💵 Cash','Cash'],['📱 Online','Online']],'',function(v){mode=v});
var er=el(d,'p','','red');
el(d,'button','Payment received, start AMC','btn gbtn',function(){var name=n.value.trim();if(!name||!/^[6-9][0-9]{9}$/.test(m.value)||!(+r.value>0)){er.textContent='Enter name, correct mobile number and AMC charge.';return}
if(list.filter(function(o){return o.m===m.value&&next(o)<4}).length>=3){er.textContent='This number already has 3 running AMCs.';return}
if(!mode){er.textContent='Select Cash or Online.';return}
var t=Date.now(),e=new Date(t),c=calc();e.setFullYear(e.getFullYear()+1);c.name=P[k];c.addr=j0?j0.dataset.a:'';c.pay=mode;list.unshift({n:name,m:m.value,p:k,r:c.am,c:c,s:t,e:+e,v:[]});
if(j0){j0.dataset.amc=JSON.stringify(c);j0.dataset.est=c.total;j0.dataset.items='RO repair\\n'+lines(c).join('\\n');if(j0.dataset.go)j0.dataset.ok=1;j0.parentNode.insertBefore(j0,j0.nextSibling)}
list[0].solo=!j0;save();if(!(j0&&!j0.dataset.go)){var cm=Math.round(c.total*.15);window.cr-=cm;if(window.cr<0){window.due=(window.due||0)-window.cr;window.cr=0}window.used.push([day(t)+', 15% commission (AMC)',cm]);if(j0)j0.dataset.pay=mode}
window.OC&&OC.emit('amc-started',{id:t,name:name,mobile:m.value,plan:P[k],total:c.total});pre={};save();shut();draw();bill(list[0],j0&&j0.dataset.go&&function(){A.hidden=true;window.finish(j0,function(){j0.parentNode.insertBefore(j0,j0.nextSibling)})})});
el(d,'button','Cancel','btn grey',shut)}
function visit(a,i){var v=a.v[i];if(v){var d=pop('✓ Service '+(i+1)+' done',a.p);el(d,'p',a.n+' · '+P[a.p],'chip');el(d,'p',day(v.d));el(d,'p','Customer rating: '+'★'.repeat(v.star)+(v.fb?' “'+v.fb+'”':''));el(d,'button','Close','btn',shut);return}
var d=pop('🔧 Free service '+(i+1)+' of 4',a.p);el(d,'p',a.n+' · '+a.m+' · due '+day(due(a,i)),'chip');el(d,'p','Ask the customer for the OTP.');var o=field(d,'4-digit OTP','text'),n=0;o.className='otp';o.inputMode='numeric';o.maxLength=4;el(d,'p','Customer rating');var st=el(d,'div','','stars');[1,2,3,4,5].forEach(function(j){var b=el(st,'button','★','',function(){n=j;[].forEach.call(st.children,function(c,x){c.className=x<j?'on':''})});b.setAttribute('aria-label',j+' stars')});var fb=field(d,'Comment (optional)','text'),er=el(d,'p','','red');
el(d,'button','Mark visit complete','btn gbtn',function(){if(o.value!=='1234'){er.textContent='Wrong OTP.';return}if(!n){er.textContent='Customer rating is needed.';return}a.v[i]={d:Date.now(),star:n,fb:fb.value.trim()};delete a.rj;save();window.OC&&OC.emit('amc-service-done',{id:a.s,service:i+1,completed:next(a)>3});shut();draw();after(a,i)});el(d,'button','Cancel','btn grey',shut)}
function after(a,i){var n=next(a),end=n>3,d=pop(end?'🎉 AMC completed':'✅ Service '+(i+1)+' completed',a.p);el(d,'p','✓','big');el(d,'p',a.n+' · '+P[a.p],'chip');el(d,'p',end?'All services of this AMC are over. It is now in Job History, under Completed and AMC.':'Next free service: '+day(due(a,n))+'. Admin will send the re-job.');
if(end)el(d,'button','See completed jobs','btn',function(){shut();A.hidden=true;document.getElementById('hist').hidden=false;document.querySelector('[data-v=jh]').click();document.querySelector('button[data-f=done]').click()});el(d,'button','OK','btn gbtn',shut)}
var hh=document.getElementById('hh'),seg=document.querySelector('#jh .seg'),tab=el(seg,'button','AMC');tab.type='button';tab.setAttribute('data-f','amc');tab.setAttribute('aria-pressed','false');
function hist(){var on=seg.querySelector('[aria-pressed=true]'),f=on&&on.getAttribute('data-f');if(hh.querySelector('.amh')||(f!=='amc'&&f!=='done'))return;var L=list.filter(function(a){return f==='amc'||next(a)>3});if(!L.length&&f!=='amc')return;
[].slice.call(hh.children).forEach(function(c){if(c.textContent==='No jobs here.')c.remove()});if(!L.length){el(hh,'p','No AMC yet.','amh');return}
L.forEach(function(a){var c=el(hh,'div','','amh amx '+a.p),end=next(a)>3;el(c,'b',a.n+' · '+a.m);el(c,'div','💧 '+P[a.p]+' · ₹'+a.r);el(c,'small',day(a.s)+' to '+day(a.e));el(c,'div',(end?'✓ Completed':'● Active')+' · '+cnt(a,'done')+' of 4 services done').className='sub';el(c,'button','🧾 View bill','btn',function(){bill(a)})})}
[].forEach.call(seg.querySelectorAll('button'),function(b){b.addEventListener('click',function(){if(b===tab){[].forEach.call(seg.children,function(x){x.setAttribute('aria-pressed',x===b)})}setTimeout(function(){[].forEach.call(hh.querySelectorAll('.amh'),function(x){x.remove()});hist()})})});
new MutationObserver(function(){hist()}).observe(hh,{childList:true});
function draw(){remind();A.textContent='';var h=el(A,'div','','hd');el(h,'h2','💧 RO AMC');el(h,'button','Close','btn',function(){A.hidden=true});
['c','f'].forEach(function(k){var b=el(A,'button','','plan '+k,function(){add(k)});el(b,'b','+ New '+P[k]);el(b,'small',k==='c'?'All rate card parts, 4 free services':'Filters only, 4 free services')});
if(!list.length)el(A,'p','No AMC yet. Tap a plan above to start one.');
list.slice().sort(function(a,b){return (next(a)>3)-(next(b)>3)}).forEach(function(a){var c=el(A,'div','','amx '+a.p),i=next(a);el(c,'b',a.n+' · '+a.m);el(c,'div',P[a.p]+', paid ₹'+(a.c?a.c.total:a.r));
var g=el(c,'div','','dots');[0,1,2,3].forEach(function(j){el(g,'span',(a.v[j]?'✓ ':'')+'Service '+(j+1)+'\\n'+new Date(due(a,j)).toLocaleDateString('en-GB',{day:'numeric',month:'short'}),a.v[j]?'ok':'')});
if(i>3)el(c,'div','✓ AMC completed','sub');
else if(a.rj==='new')el(c,'button','Accept re-job (service '+(i+1)+')','btn gbtn',function(){a.rj='acc';save();window.OC&&OC.emit('amc-rejob-accepted',{id:a.s,service:i+1});draw()});
else if(a.rj==='acc')el(c,'button','Complete service '+(i+1),'btn gbtn',function(){visit(a,i)});
else{el(c,'div','Next service: '+day(due(a,i))+'. Admin will send the re-job.','sub')}
if(a.c)el(c,'button','🧾 View bill','btn',function(){bill(a)})})}
function open(name){pre={name:name};document.getElementById('hist').hidden=true;draw();A.hidden=false}
el(document.getElementById('dl'),'button','💧 RO AMC ›','',function(){open()});
['hm','hh'].forEach(function(id){var u=document.getElementById(id);function tag(){[].forEach.call(u.children,function(li){if(li.dataset.amc&&li.dataset.s==='done'&&!li.querySelector('.dt'))detail(li,JSON.parse(li.dataset.amc),'Parts changed and AMC');var b=li.querySelector('b');if(b&&b.textContent.indexOf('RO ')===0&&!li.querySelector('.ro')){var n=li.querySelector('.nm');el(li,'button','💧 RO AMC','btn ro',function(){open(n?n.textContent:'')})}})}new MutationObserver(tag).observe(u,{childList:true});tag()});
remind();setInterval(remind,3600000);
var hl=document.getElementById('hl');
})();
</script>
<script>
(function(){var T=\`Good Morning Partner|सुप्रभात पार्टनर|Good Morning Partner
Sunny day|धूप वाला दिन|Dhoop wala din
All jobs|सभी काम|Saare kaam
Completed|पूरे हुए|Poore hue
Pending|बाकी|Baaki
Cancelled|रद्द|Cancel hue
Leads left|बची हुई लीड|Bachi hui leads
Subscription plans|सब्सक्रिप्शन प्लान|Subscription plan
Buy|खरीदें|Kharidein
Verify and start|जाँचें और शुरू करें|Verify karke shuru karein
Work completed|काम पूरा हुआ|Kaam poora hua
Cash received|कैश मिल गया|Cash mil gaya
Online received|ऑनलाइन मिल गया|Online mil gaya
Generate estimate|एस्टीमेट बनाएँ|Estimate banayein
Good Afternoon Partner|नमस्ते पार्टनर|Namaste Partner
Good Evening Partner|शुभ संध्या पार्टनर|Good Evening Partner
Today’s jobs|आज के काम|Aaj ke kaam
Rejected jobs (|रिजेक्ट किए काम (|Reject kiye kaam (
Start job|काम शुरू करें|Kaam shuru karein
Complete|पूरा करें|Poora karein
Revisit|दोबारा विज़िट|Dobara visit
Reject|मना करें|Mana karein
Visit charge|विज़िट चार्ज|Visit charge
Warranty revisit: given to you because you did this job.|वारंटी विज़िट: यह काम आपने किया था, इसलिए आपको मिला है।|Warranty visit: ye kaam aapne kiya tha, isliye aapko mila hai.
Home|होम|Home
Leads|लीड्स|Leads
My Jobs|मेरे काम|Mere kaam
Earnings|कमाई|Kamai
Profile|प्रोफ़ाइल|Profile
Menu|मेन्यू|Menu
‹ Back|‹ वापस|‹ Wapas
Back|वापस|Wapas
📋 My Job History|📋 मेरे पुराने काम|📋 Mere purane kaam
💳 My Wallet|💳 मेरा वॉलेट|💳 Mera wallet
📍 Service Zone|📍 सर्विस एरिया|📍 Service area
🪪 KYC Details|🪪 KYC जानकारी|🪪 KYC jankari
Close|बंद करें|Band karein
Cancel|रद्द करें|Cancel karein
+ New Complete RO AMC|+ नया Complete RO AMC|+ Naya Complete RO AMC
+ New All Filter AMC|+ नया All Filter AMC|+ Naya All Filter AMC
All rate card parts, # free services|रेट कार्ड के सारे पार्ट, # फ्री सर्विस|Rate card ke saare part, # free service
Filters only, # free services|सिर्फ़ फ़िल्टर, # फ्री सर्विस|Sirf filter, # free service
No AMC yet. Tap a plan above to start one.|अभी कोई AMC नहीं। ऊपर से प्लान चुनें।|Abhi koi AMC nahi. Upar se plan chunein.
#. Customer|#. ग्राहक|#. Customer
#. Parts changed (rate card)|#. बदले गए पार्ट (रेट कार्ड)|#. Badle gaye part (rate card)
#. Discount on parts|#. पार्ट पर डिस्काउंट|#. Part par discount
#. AMC charge|#. AMC चार्ज|#. AMC charge
#. Full payment by|#. पूरा पेमेंट कैसे मिला|#. Poora payment kaise mila
Parts|पार्ट|Parts
Discount|डिस्काउंट|Discount
AMC charge|AMC चार्ज|AMC charge
Customer pays|ग्राहक देगा|Customer dega
💵 Cash|💵 नकद|💵 Cash
📱 Online|📱 ऑनलाइन|📱 Online
Payment received, start AMC|पैसा मिल गया, AMC शुरू करें|Payment mil gaya, AMC shuru karein
Customer name|ग्राहक का नाम|Customer ka naam
Mobile number (# digits)|मोबाइल नंबर (# अंक)|Mobile number (# digit)
AMC charge ₹|AMC चार्ज ₹|AMC charge ₹
Enter name, correct mobile number and AMC charge.|नाम, सही मोबाइल नंबर और AMC चार्ज भरें।|Naam, sahi mobile number aur AMC charge bharein.
This number already has # running AMCs.|इस नंबर पर पहले से # AMC चल रही हैं।|Is number par pehle se # AMC chal rahi hain.
Select Cash or Online.|नकद या ऑनलाइन चुनें।|Cash ya Online chunein.
Accept re-job (service #)|री-जॉब लें (सर्विस #)|Re-job accept karein (service #)
Complete service #|सर्विस # पूरी करें|Service # poori karein
Service #|सर्विस #|Service #
✓ Service #|✓ सर्विस #|✓ Service #
✓ AMC completed|✓ AMC पूरी हुई|✓ AMC poori hui
Next service|अगली सर्विस|Agli service
Next free service|अगली फ्री सर्विस|Agli free service
. Admin will send the re-job.|। एडमिन री-जॉब भेजेगा।|. Admin re-job bhejega.
Demo: send re-job as admin|डेमो: एडमिन की तरह री-जॉब भेजें|Demo: admin ban kar re-job bhejein
🧾 View bill|🧾 बिल देखें|🧾 Bill dekhein
🔔 New re-job from admin|🔔 एडमिन से नया री-जॉब|🔔 Admin se naya re-job
🔧 Accepted re-job|🔧 लिया हुआ री-जॉब|🔧 Accept kiya re-job
Mark visit complete|विज़िट पूरी करें|Visit poori karein
Customer rating|ग्राहक की रेटिंग|Customer ki rating
Wrong OTP.|गलत OTP।|Galat OTP.
Enter customer OTP|ग्राहक का OTP डालें|Customer ka OTP daalein
Ask the customer for the #-digit OTP sent by OMAA Company. Demo OTP: #|ग्राहक से OMAA Company का # अंक वाला OTP पूछें। डेमो OTP: #|Customer se OMAA Company ka # digit OTP poochein. Demo OTP: #
Verify and start|जाँचें और शुरू करें|Verify karke shuru karein
Make estimate|एस्टीमेट बनाएँ|Estimate banayein
RO rate card|RO रेट कार्ड|RO rate card
Add|जोड़ें|Add karein
Total|कुल|Total
Generate estimate|एस्टीमेट तैयार करें|Estimate tayyar karein
Share estimate on WhatsApp|एस्टीमेट WhatsApp पर भेजें|Estimate WhatsApp par bhejein
Customer approved, start work|ग्राहक ने हाँ कहा, काम शुरू करें|Customer ne haan kaha, kaam shuru karein
Continue job|काम जारी रखें|Kaam jaari rakhein
Work in progress|काम चल रहा है|Kaam chal raha hai
Work completed|काम पूरा हुआ|Kaam poora hua
Change estimate|एस्टीमेट बदलें|Estimate badlein
Work proof|काम का सबूत|Kaam ka proof
Add photos and a short video of the finished work.|पूरे हुए काम की फ़ोटो और छोटा वीडियो जोड़ें।|Poore kaam ki photo aur chhota video jodein.
Upload and continue|अपलोड करके आगे बढ़ें|Upload karke aage badhein
Collect payment|पेमेंट लें|Payment lein
Take ₹# from the customer.|ग्राहक से ₹# लें।|Customer se ₹# lein.
Cash received|नकद मिल गया|Cash mil gaya
Online received|ऑनलाइन मिल गया|Online mil gaya
Close this job?|यह काम बंद करें?|Ye job band karein?
Close job|काम बंद करें|Job band karein
✓ Job closed|✓ काम बंद हुआ|✓ Job band ho gaya
Submit rating|रेटिंग भेजें|Rating bhejein
View invoice|बिल देखें|Invoice dekhein
Thank you!|धन्यवाद!|Thank you!
Back to job|काम पर वापस|Job par wapas
📷 Take photo|📷 फ़ोटो लें|📷 Photo lein
🎥 Record video|🎥 वीडियो बनाएँ|🎥 Video banayein
⏹ Stop (# s)|⏹ रोकें (# से)|⏹ Rokein (# s)
Take photos and a video with the camera. Video can be up to # seconds.|कैमरे से फ़ोटो और वीडियो लें। वीडियो ज़्यादा से ज़्यादा # सेकंड का।|Camera se photo aur video lein. Video zyada se zyada # second ka.
Take at least one photo and one video.|कम से कम एक फ़ोटो और एक वीडियो लें।|Kam se kam ek photo aur ek video lein.
Camera could not open. Allow camera permission and try again.|कैमरा नहीं खुला। कैमरे की अनुमति देकर दोबारा कोशिश करें।|Camera nahi khula. Camera permission dekar dobara try karein.
Open camera again|कैमरा दोबारा खोलें|Camera dobara kholein
New job!|नया काम!|Naya kaam!
Category|कैटेगरी|Category
Issue|समस्या|Problem
Time|समय|Time
Address|पता|Address\`;
var M={},L={en:0,hi:1,hg:2},lang='en';try{lang=localStorage.getItem('oc-lang')||'en'}catch(e){}
T.split('\\n').forEach(function(l){var r=l.split('|');r.forEach(function(v){M[v]=r})});
function one(s){var n=s.match(/\\d+/g)||[],r=M[s]||M[s.replace(/\\d+/g,'#')],i=0;if(r)return M[s]?r[L[lang]]:r[L[lang]].replace(/#/g,function(){return n[i++]});
var m=s.match(/^(.*?)(\\. Admin will send the re-job\\.|। एडमिन री-जॉब भेजेगा।|\\. Admin re-job bhejega\\.)$/);if(m)return one(m[1])+one('. Admin will send the re-job.');
m=s.match(/^([^:]+)(: .*)$/);return m&&M[m[1]]?M[m[1]][L[lang]]+m[2]:s}
function set(o,k){var v=o[k],t=v&&v.trim();if(!t)return;var x=v.replace(t,function(){return t.split('\\n').map(one).join('\\n')});if(x!==v)o[k]=x}
function walk(n){var p=n.nodeType===3?n.parentElement:n;if(!p||p.closest('script,style,option,.inv,#lg')||(p.closest('li[data-s]')&&!p.closest('button')&&n.nodeType===3&&!/^(Visit charge|Warranty revisit)/.test(n.nodeValue.trim())))return;
if(n.nodeType===3)return set(n,'nodeValue');if(n.placeholder)set(n,'placeholder');[].forEach.call(n.childNodes,function(c){if(c.nodeType===1||c.nodeType===3)walk(c)})}
var wrap=document.createElement('span');wrap.style.position='relative';
wrap.innerHTML='<button type="button" class="ic" id="lgb" aria-label="Language / भाषा" aria-expanded="false" style="border:0;border-radius:50%;font:700 15px Mukta,sans-serif">अA</button><div id="lg" hidden style="position:absolute;right:0;top:46px;z-index:30;width:140px;padding:6px;background:#fff;border:2px solid #35379f;border-radius:12px"></div>';
var ib=wrap.firstChild,bar=wrap.lastChild;function shutLg(){bar.hidden=true;ib.setAttribute('aria-expanded','false')}
ib.onclick=function(){bar.hidden=!bar.hidden;ib.setAttribute('aria-expanded',!bar.hidden)};
document.addEventListener('click',function(e){if(!wrap.contains(e.target))shutLg()});
window.ocLang=function(l){lang=l;try{localStorage.setItem('oc-lang',l)}catch(e){}document.documentElement.lang=l==='hi'?'hi':'en';[].forEach.call(bar.children,function(b){var on=b.dataset.l===l;b.setAttribute('aria-pressed',on);b.style.background=on?'#35379f':'#fff';b.style.color=on?'#fff':'#35379f'});walk(document.body)};
[['en','English'],['hi','हिंदी'],['hg','Hinglish']].forEach(function(a){var b=document.createElement('button');b.type='button';b.dataset.l=a[0];b.textContent=a[1];b.style.cssText='display:block;width:100%;min-height:42px;border:0;border-radius:8px;text-align:left;padding:0 12px;font:600 15px Mukta,sans-serif';b.onclick=function(){window.ocLang(a[0]);shutLg()};bar.appendChild(b)});
var st=document.createElement('style');st.textContent='header .ic{width:38px;height:38px}';document.head.appendChild(st);
var bell=document.querySelector('header [data-p=np]');bell.parentNode.insertBefore(wrap,bell);
new MutationObserver(function(q){q.forEach(function(m){if(m.type==='characterData')walk(m.target);else [].forEach.call(m.addedNodes,function(n){if(n.nodeType===1||n.nodeType===3)walk(n)})})}).observe(document.body,{childList:true,subtree:true,characterData:true});
window.ocLang(lang)})();
</script>
<style>#upay>div{max-height:92vh;overflow:auto;text-align:center}#upay img{display:block;width:220px;max-width:100%;margin:8px auto;image-rendering:pixelated}#upay input{width:100%;box-sizing:border-box;font:inherit;padding:11px;border:1px solid #8a8db5;border-radius:8px;margin:6px 0}#upay .btn{display:block;width:100%;box-sizing:border-box;margin-top:8px}#upay .id{font-weight:800;overflow-wrap:anywhere}</style>
<div class="ov" id="upay" hidden><div></div></div>
<script>
(function(){
var cfg={upiId:'omaacompany@upi',name:'OMAA Company',qrImage:''},pass=false;
try{Object.assign(cfg,JSON.parse(localStorage.getItem('oc-pay'))||{})}catch(e){}
window.setPaymentDetails=function(d){Object.assign(cfg,d);try{localStorage.setItem('oc-pay',JSON.stringify(cfg))}catch(e){}};
var o=document.getElementById('upay'),box=o.firstChild;
function add(tag,text,cls){var e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;box.appendChild(e);return e}
function open(what,amt,done){box.textContent='';var x=add('button','✕','xb');x.type='button';x.setAttribute('aria-label','Close');x.onclick=function(){o.hidden=true};
add('h2','Pay ₹'+amt);add('p',what);var link='upi://pay?pa='+encodeURIComponent(cfg.upiId)+'&pn='+encodeURIComponent(cfg.name)+'&am='+amt+'&cu=INR',img=add('img');img.alt='Payment QR code';
if(cfg.qrImage)img.src=cfg.qrImage;else{img.src='https://api.qrserver.com/v1/create-qr-code/?size=220x220&data='+encodeURIComponent(link)}
add('p','UPI ID: '+cfg.upiId,'id');
var c=add('button','Copy UPI ID','btn grey');c.type='button';c.onclick=function(){var ok=function(){c.textContent='✓ Copied'};if(navigator.clipboard)navigator.clipboard.writeText(cfg.upiId).then(ok,function(){})};
var a=add('a','Pay with UPI app','btn');a.href=link;
var u=add('input');u.inputMode='numeric';u.maxLength=12;u.placeholder='12-digit UTR / transaction number';u.setAttribute('aria-label',u.placeholder);var m=add('p');m.setAttribute('role','status');
var b=add('button','Submit payment','btn gbtn');b.type='button';b.onclick=function(){var utr=u.value.trim();if(!/^[0-9]{12}$/.test(utr)){m.textContent='Enter the 12-digit UTR number from your UPI app.';return}if(window.payments&&window.payments.used(utr)){m.textContent='This UTR number is already submitted.';return}o.hidden=true;if(window.payments)window.payments.add({kind:what.indexOf('Subscription')===0?'sub':'wallet',amount:amt,utr:utr});OC.emit('payment-submitted',{type:what,amount:amt,utr:utr});done()};o.hidden=false}
document.addEventListener('click',function(e){var b=e.target.closest('.plb,[data-buy]');if(!b||pass)return;e.preventDefault();e.stopPropagation();
var sub=b.classList.contains('plb'),amt=sub?+b.querySelector('strong').textContent.replace(/[^0-9]/g,''):+b.dataset.buy;
open(sub?'Subscription: '+b.querySelector('span').textContent:'Wallet recharge',amt,function(){pass=true;b.click();if(sub)b.click();pass=false})},true);
})();
window.payments=(function(){var K='oc-payments',L=[];try{L=JSON.parse(localStorage.getItem(K))||[]}catch(e){}
return{list:L,used:function(u){return L.some(function(x){return x.utr===u})},add:function(p){p.t=Date.now();L.unshift(p);try{localStorage.setItem(K,JSON.stringify(L))}catch(e){}}}})();
</script>
<div class="ov" id="low" hidden><div><h2></h2><p>Buy a subscription to keep getting new leads.</p><button type="button" class="btn gbtn" onclick="document.getElementById('low').hidden=true;document.querySelector('#nav [data-n=lead]').click()">Buy subscription</button><button type="button" class="btn grey" onclick="document.getElementById('low').hidden=true">Close</button></div></div>
</body>
</html>`;
