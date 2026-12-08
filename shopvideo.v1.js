<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>شاهين ستور</title>
<meta name="theme-color" content="#0A0A0B">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="شاهين ستور">
<link rel="manifest" href="manifest-shop.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@400;500;700&family=Playfair+Display:ital,wght@0,600;1,600&family=Aref+Ruqaa:wght@400;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.v8.css">
<style>
/* زر الرجوع */
.backbtn{position:fixed;top:calc(58px + env(safe-area-inset-top));inset-inline-end:12px;z-index:35;
  display:inline-flex;align-items:center;gap:7px;padding:9px 14px;border-radius:999px;
  background:rgba(16,16,18,.95);border:1px solid #8A7233;color:#F0D68C;
  font-family:"Noto Kufi Arabic",system-ui,sans-serif;font-size:12.5px;font-weight:700;line-height:1;
  box-shadow:0 6px 22px rgba(0,0,0,.55);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.backbtn .ar{font-size:17px;line-height:.8;color:#D8B45A;margin-top:-1px}
.backbtn .lbl{white-space:nowrap}
.backbtn:active{transform:scale(.96)}
.backbtn[hidden]{display:none!important}
body.hasback .wrap{padding-top:60px}
body.public .backbtn{top:calc(12px + env(safe-area-inset-top));z-index:70;background:rgba(10,10,11,.96);border-color:#D8B45A}
/* توقيع البراند */
.login{flex-direction:column}
.credit{display:flex;flex-direction:column;align-items:center;gap:5px;padding:18px 12px 6px;text-align:center;opacity:1;font-style:normal}
.credit .wm{font-family:"Aref Ruqaa","Noto Kufi Arabic",serif;font-size:20px;font-weight:700;line-height:1.6;
  background:linear-gradient(180deg,#F7E7B0 0%,#D8B45A 45%,#A8873A 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;
  filter:drop-shadow(0 2px 9px rgba(216,180,90,.28))}
.credit .orn{display:flex;align-items:center;gap:8px;color:#8A7233;font-size:9px;font-style:normal}
.credit .orn:before,.credit .orn:after{content:"";width:34px;height:1px;background:linear-gradient(90deg,transparent,#8A7233)}
.credit .orn:after{background:linear-gradient(270deg,transparent,#8A7233)}
/* حالة الطلب */
.steps{display:flex;align-items:center;gap:6px;margin:12px 0 8px}
.steps .stp{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:10.5px;color:#9C968A}
.steps .stp i{width:100%;height:4px;border-radius:99px;background:#2A2A30}
.steps .stp.on{color:#F0D68C}
.steps .stp.on i{background:linear-gradient(90deg,#D8B45A,#F0D68C)}
.stline{font-size:12px;margin:0;line-height:1.7}
.stline b{color:#F0D68C;font-size:13px}
</style>
</head>
<body>
<div id="app"><div class="boot"><div class="mark">S</div><div class="nm">SHAHIN</div><div class="ld">بيتحمّل…</div></div></div>
<script type="module" src="app.v14.js"></script>
<script type="module" src="back.v9.js"></script>
<script type="module" src="brand.v9.js"></script>
<script type="module" src="shopinstall.v1.js"></script>
<script type="module" src="entryfix.v1.js"></script>
<script type="module" src="installchip.v2.js"></script>
<script type="module" src="shopvideo.v1.js"></script>
</body>
</html>
