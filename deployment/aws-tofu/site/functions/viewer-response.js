// CloudFront Function on every response from the site (cloudfront.tf): the security headers.
//
// They are set here rather than by a response-headers policy because a policy cannot be limited
// to this project in IAM, and this function can: the maintainer role may change functions named
// nuclides-*, and nothing of the other projects in the same account.
//
// The Content-Security-Policy allows the site's own origin only: scripts, fonts, images (and
// data: images) and data files all come from it. No inline scripts. Style attributes are used,
// hence 'unsafe-inline' for styles only. A page that needs more says so in a pull request that
// changes this file.
var HEADERS = {
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
    "font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; " +
    "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
  // Two years. Without includeSubDomains: other names under hilling.it are not this site's to
  // decide.
  'strict-transport-security': 'max-age=63072000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'cross-origin-opener-policy': 'same-origin'
};

function handler(event) {
  var headers = event.response.headers;
  for (var name in HEADERS) {
    headers[name] = { value: HEADERS[name] };
  }
  return event.response;
}
