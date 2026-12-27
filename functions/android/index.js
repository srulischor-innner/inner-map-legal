// my-inner-map.com/android (the two "Get it for Android" buttons on the home page).
//
// The same Google Play page as before, sent at once with a 302, as _redirects did. Counting it the same way as
// the short links (make-links.js): after the answer has gone out, the server is told one tap happened, with the name
// "android" and the device type (iphone, android or other, read from the browser's own description of itself) and
// nothing else. No cookie, no IP address, nothing about the person is sent or kept. The server keeps the minute it
// arrived (server: lib/linkClicks.js, table link_clicks). If the count cannot be sent, the person is still sent on.
//
// Only /android and /android/ run this (see _routes.json); every other page of the site is served as before. The two
// /android lines in _redirects stay as they are, as the way it worked before this file.
const GOOGLE = "https://play.google.com/store/apps/details?id=com.srulischor.innermap";
const CLICK_URL = "https://inner-map-production.up.railway.app/api/link-click";

export function deviceOf(ua) {
  const s = String(ua || "");
  if (/iPhone|iPad|iPod/.test(s)) return "iphone";
  if (/Android/i.test(s)) return "android";
  return "other";
}

export async function onRequest(context) {
  try {
    const body = JSON.stringify({ link: "android", device: deviceOf(context.request.headers.get("user-agent")) });
    context.waitUntil(
      fetch(CLICK_URL, { method: "POST", headers: { "content-type": "text/plain" }, body }).catch(() => {})
    );
  } catch (e) {}
  return new Response(null, { status: 302, headers: { Location: GOOGLE, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
