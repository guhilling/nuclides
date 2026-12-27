// CloudFront Function on every request to the site (cloudfront.tf): campaign links.
//
// `/k/<name>` leads to the page that campaigns.json names; cloudfront.tf puts that list in front of this
// file as CAMPAIGNS. The access logs record the path but no query string, so such a link can be counted
// where `/?area=gold` cannot (#45). Anything else passes through, an unknown name too: it becomes a 404.
//
// 302 and no-store, so that a browser asks again and every opening counts. The list is only looked up
// by its own names: `/k/constructor` is none of them.
function handler(event) {
  var match = /^\/k\/([a-z0-9-]+)\/?$/.exec(event.request.uri);
  if (!match || !Object.prototype.hasOwnProperty.call(CAMPAIGNS, match[1])) return event.request;
  return {
    statusCode: 302,
    statusDescription: 'Found',
    headers: {
      location: { value: CAMPAIGNS[match[1]] },
      'cache-control': { value: 'no-store' },
      // viewer-response.js does not run on an answer made here.
      'strict-transport-security': { value: 'max-age=63072000' },
      'x-content-type-options': { value: 'nosniff' }
    }
  };
}
