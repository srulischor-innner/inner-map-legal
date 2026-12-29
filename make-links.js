// TRACKING LINKS (the founder, 15 Dec 2026): my-inner-map.com/yt, /ig, /tt, /ad, /wa, /mag, ...
//
// Each short link works like /app (app.html, which this script never touches): an iPhone or iPad goes to the App Store,
// an Android phone to Google Play, anything else stays on the page and sees both. The difference is the tag:
//   - the App Store link carries Apple's campaign tag (pt = our provider token, ct = the link's name, mt=8), so
//     App Store Connect > Analytics > Campaigns counts page views and downloads per link (Apple shows a campaign once
//     at least 5 Apple Accounts have installed through it);
//   - the Google Play link carries a referrer with utm_source and utm_campaign, so Play Console's acquisition reports
//     count installs per link;
//   - before leaving, the page tells our server one click happened: the link's name and the device type (iphone,
//     android, other), sent with navigator.sendBeacon as text/plain. No cookie, no id, nothing about the person. The
//     server keeps the minute it arrived (server: lib/linkClicks.js, table link_clicks).
//
// TO ADD A LINK: add one line to links.json (name: lowercase letters, digits or "-", up to 20; source: the word Google
// Play should show), then run `node make-links.js` and commit. It writes <name>.html for every link and the noindex
// block in _headers between its two marker lines. Nothing else in the site changes.
"use strict";
const fs = require("fs");
const path = require("path");

const APPLE_ID = "6766533934";
const APPLE_PROVIDER_TOKEN = "128834800";   // App Store Connect > Analytics > Campaigns > Generate a Campaign Link
const ANDROID_PACKAGE = "com.srulischor.innermap";
const CLICK_URL = "https://inner-map-production.up.railway.app/api/link-click";

const LINKS = JSON.parse(fs.readFileSync(path.join(__dirname, "links.json"), "utf8"));
const NAME_RE = /^[a-z0-9-]{1,20}$/;
const SOURCE_RE = /^[a-z0-9_-]{1,30}$/;
const RESERVED = new Set(["app", "android", "code", "demo", "about", "support", "m", "auth", "fonts", "index", "privacy-policy", "terms-of-service", "delete-account", "quiz"]);

const appleUrl = (l) => `https://apps.apple.com/app/apple-store/id${APPLE_ID}?pt=${APPLE_PROVIDER_TOKEN}&ct=${encodeURIComponent(l.name)}&mt=8`;
const googleUrl = (l) => `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}&referrer=${encodeURIComponent(`utm_source=${l.source}&utm_campaign=${l.name}`)}`;

function page(l) {
  const A = appleUrl(l), G = googleUrl(l);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Inner Map</title>
<meta property="og:image" content="https://my-inner-map.com/share.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://my-inner-map.com/share.png">
<script>
  // my-inner-map.com/${l.name} (${l.what}). Made by make-links.js from links.json: edit those, not this file.
  // Like /app: an iPhone or iPad goes to the App Store, an Android phone to Google Play, anything else stays here and
  // sees both. The store links carry this link's tag. One click is counted first: the link's name and the device type
  // only, with no cookie and nothing about the person.
  (function () {
    var LINK = ${JSON.stringify(l.name)};
    var APPLE = ${JSON.stringify(A)};
    var GOOGLE = ${JSON.stringify(G)};
    var ua = navigator.userAgent || "";
    var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var android = /Android/i.test(ua);
    var device = ios ? "iphone" : android ? "android" : "other";
    try {
      var body = JSON.stringify({ link: LINK, device: device });
      var sent = navigator.sendBeacon && navigator.sendBeacon(${JSON.stringify(CLICK_URL)}, new Blob([body], { type: "text/plain" }));
      if (!sent && window.fetch) fetch(${JSON.stringify(CLICK_URL)}, { method: "POST", mode: "no-cors", keepalive: true, credentials: "omit", headers: { "content-type": "text/plain" }, body: body });
    } catch (e) {}
    if (ios) window.location.replace(APPLE);
    else if (android) window.location.replace(GOOGLE);
  })();
</script>
<style>
  :root { color-scheme: light; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    max-width: 480px;
    margin: 0 auto;
    padding: 64px 24px 96px;
    line-height: 1.6;
    color: #1a1a1a;
    background: #ffffff;
    font-size: 17px;
    -webkit-text-size-adjust: 100%;
  }
  h1 { font-size: 2em; line-height: 1.3; color: #111111; margin: 0 0 1em; }
  ul { list-style: none; padding: 0; margin: 0; }
  a {
    display: block;
    font-size: 1.1em;
    color: #1a5490;
    text-decoration: none;
    padding: 18px 20px;
    margin: 12px 0;
    border: 1px solid #d8d8d8;
    border-radius: 8px;
  }
</style>
</head>
<body>
<h1>Inner Map</h1>
<ul>
  <li><a href="${A.replace(/&/g, "&amp;")}">App Store</a></li>
  <li><a href="${G.replace(/&/g, "&amp;")}">Google Play</a></li>
</ul>
</body>
</html>
`;
}

const seen = new Set();
for (const l of LINKS) {
  if (!NAME_RE.test(l.name)) throw new Error(`bad link name: ${l.name}`);
  if (!SOURCE_RE.test(l.source)) throw new Error(`bad source for ${l.name}: ${l.source}`);
  if (RESERVED.has(l.name) || seen.has(l.name)) throw new Error(`link name taken: ${l.name}`);
  seen.add(l.name);
  fs.writeFileSync(path.join(__dirname, `${l.name}.html`), page(l));
}
// noindex for every link, between the markers in _headers
const H = path.join(__dirname, "_headers");
const START = "# >>> tracking links (made by make-links.js; do not edit by hand)";
const END = "# <<< tracking links";
const raw = fs.readFileSync(H, "utf8");
const crlf = /\r\n/.test(raw);
let h = raw.replace(/\r\n/g, "\n");
const block = [START, "# The short links people are sent to (links.json). Search engines are told not to list them.",
  ...LINKS.flatMap((l) => [`/${l.name}`, "  X-Robots-Tag: noindex", `/${l.name}.html`, "  X-Robots-Tag: noindex"]),
  "/links.json", "  X-Robots-Tag: noindex", "/make-links.js", "  X-Robots-Tag: noindex", END].join("\n");
const a = h.indexOf(START), b = h.indexOf(END);
h = a >= 0 && b > a ? h.slice(0, a) + block + h.slice(b + END.length) : h.replace(/\n*$/, "\n\n") + block + "\n";
fs.writeFileSync(H, crlf ? h.replace(/\n/g, "\r\n") : h);
console.log(`made ${LINKS.length} links: ${LINKS.map((l) => "/" + l.name).join(" ")}`);
for (const l of LINKS) console.log(`  /${l.name}\n    App Store: ${appleUrl(l)}\n    Google Play: ${googleUrl(l)}`);
