# Deployment

Every push to `main` builds the site (`npm run build`, Vite, into `dist/`).
`.github/workflows/deploy.yml` then runs the tests and copies `dist/` into the site bucket with
`scripts/publish-site.sh`, if the repository variables `AWS_DEPLOY_ROLE_ARN` and `SITE_BUCKET` are
set; without them, a push only builds. The infrastructure is
[deployment/aws-tofu](../deployment/aws-tofu/README.md), modelled on hilling-it-website's.

## What gets created

| Where | What |
| --- | --- |
| `bootstrap/` (Admin role) | S3 bucket `nuclides-tofu-state` for the state (adopted, versioned, encrypted, private); IAM roles `nuclides-maintainer` (assumed by the IAM user `gunnar` with 2FA, 12-hour sessions, least privilege) and `nuclides-deploy` (assumed by GitHub Actions through OIDC, repository `guhilling/nuclides`, branch `main` only, may read, write and delete objects in the site bucket and nothing else); CloudFront origin access control `nuclides-site`. GitHub's OIDC provider and the `hilling.it` zone are looked up, not created. |
| `site/` (maintainer role) | Private S3 bucket `nuclides-site` (all public access blocked, TLS only, encrypted, readable only by this CloudFront distribution); CloudFront distribution (HTTP/2 and 3, IPv6, price class 100, TLS 1.2+, HTTP redirects to HTTPS); two CloudFront functions, for campaign links and for the security headers; S3 bucket `nuclides-logs` with the access logs of the last 30 days, and their delivery; ACM certificate for `nuclides.hilling.it` in us-east-1, validated by one CNAME in the `hilling.it` zone; A and AAAA alias records `nuclides.hilling.it`. |

Caching: files in `dist/assets/` (hashed names) are uploaded with `public, max-age=31536000,
immutable`; everything else with `no-cache`, so a deploy is visible at once and needs no
invalidation (the deploy role has no right to make one). Old hashed assets stay in the bucket, so
a page loaded before a deploy still finds its files; they are a few kilobytes each.

Security headers: `Content-Security-Policy` with `'self'` only for scripts, styles, fonts, images
(plus `data:` images) and connections, `'unsafe-inline'` for styles only (for style attributes), no
inline scripts, no framing; HSTS for two years; `nosniff`; strict referrer policy;
`Cross-Origin-Opener-Policy: same-origin`. They are in `deployment/aws-tofu/site/functions/viewer-response.js`;
`npm run preview` and the browser tests send the same headers, so a page they would break fails in CI.
A missing file shows the chart's own `index.html` with status 404 (without the headers: CloudFront
functions do not run on error responses).

## Setting it up, once

Prerequisites: the AWS CLI and OpenTofu 1.13 installed, the `hilling-it-admin` profile from
hilling-it-website working, and the zone `hilling.it` answering (hilling-it-website's cutover is
done). All commands run from the repository root.

1. **Create the state bucket** (the backend needs it before the first apply):

   ```sh
   aws s3api create-bucket --profile hilling-it-admin --region eu-central-1 \
     --bucket nuclides-tofu-state \
     --create-bucket-configuration LocationConstraint=eu-central-1
   ```

2. **Apply `bootstrap/`** and read the plan first: it creates two roles, one origin access
   control, and adopts the bucket. With the Admin role's credentials
   ([how to get them](../deployment/aws-tofu/README.md#running-it); the later steps that read `bootstrap/` need them too):

   ```sh
   tofu -chdir=deployment/aws-tofu/bootstrap init
   tofu -chdir=deployment/aws-tofu/bootstrap apply
   ```

3. **Add the maintainer profile** to `~/.aws/config`; everything but the role is the same as in
   hilling-it-website's profile:

   ```sh
   aws configure set role_arn "$(tofu -chdir=deployment/aws-tofu/bootstrap output -raw maintainer_role_arn)" --profile nuclides-maintainer
   for key in source_profile mfa_serial duration_seconds region; do
     aws configure set $key "$(aws configure get $key --profile hilling-it-maintainer)" --profile nuclides-maintainer
   done
   ```

4. **Apply `site/`**, with the maintainer role's:

   ```sh
   tofu -chdir=deployment/aws-tofu/site init
   tofu -chdir=deployment/aws-tofu/site apply
   ```

   The apply waits for the certificate (usually a few minutes) and the distribution (up to about
   15 minutes). If the Route 53 step is refused with an access error, see *Open points* below.

5. **Let `main` deploy**:

   ```sh
   gh variable set AWS_DEPLOY_ROLE_ARN \
     --body "$(tofu -chdir=deployment/aws-tofu/bootstrap output -raw deploy_role_arn)"
   gh variable set SITE_BUCKET \
     --body "$(tofu -chdir=deployment/aws-tofu/bootstrap output -raw site_bucket)"
   ```

   The next push to `main` deploys; to deploy without one, re-run the latest *Deploy* run on
   `main` in the Actions tab.

6. **Check**: `curl -sI https://nuclides.hilling.it/` shows `200` and the
   `content-security-policy` header.

## Visits and campaigns

CloudFront writes one line for each request to `nuclides-logs`, without the visitor's address, cookies or query
string, and S3 deletes it after 30 days (`site/access-logs.tf`). The monitoring server fetches the lines as the IAM
user `hilling-it-logs-reader`, which the bucket's policy lets in, and Perses shows them (guhilling/monitoring, its
page on access logs). `datenschutz.html` names the fields and the 30 days: **change it before the fields**.

What the lines say: how often the site is visited, from which sites and countries. Not which nuclide, area or tour
somebody chose, which is after the `#` or in the query. The pictures of the elements are files with names, so their
requests hint at which elements were looked at; browsers keep them, so each counts once per visitor at most.

**A campaign** gets an address of its own, `https://nuclides.hilling.it/k/<name>`:

1. Add `<name>` and where it leads to `deployment/aws-tofu/site/campaigns.json`; small letters, digits and hyphens. A
   test checks that the target exists.
2. Apply `site/`, and try the link with `curl -sI`: 302, with the target as `location`. `curl` counts as a bot.
3. Add a `[[marker]]` with `project = "nuclides"` to `markers.toml` in guhilling/monitoring, with the time of the
   posting. The dashboard counts the link by itself.

Use one name for each place it is posted: many apps send no referrer. `linkedin` and `facebook` lead to the front page.
The picture and the text beside a link come from the `og:` tags in `index.html` and from `public/card.jpg`.

### Switching it on, once

1. Merge the change of `datenschutz.html` and check that it is online.
2. Apply `bootstrap/`: the maintainer role may then manage the bucket and the
   log delivery, nothing else changes.
3. In `site/`, `init`, which fetches the shared modules, then `plan`: it moves the five resources of
   `nuclides-site` into a module and adds the logs and a function. **It must not destroy or replace anything.** Then
   `apply`.
4. In guhilling/monitoring, add `nuclides=nuclides-logs` to `LOGS_BUCKETS` in `compose.yaml`. The nightly deployment
   takes it.

## Releases

A release is a tag `vX.Y.Z` on `main`, the same as `version` in `package.json`, with the built site
as a ZIP file for any web server. Deploying does not depend on it.

## Rolling back

Revert the commit on `main` through a pull request; its merge deploys the result. Within 30 days,
re-running the *Deploy* run of the commit to go back to is quicker.

## Open points

- The maintainer role may change only `nuclides.hilling.it` and `_*.nuclides.hilling.it` in the
  `hilling.it` zone, by Route 53's condition keys. If AWS compares the names differently than
  assumed (for example with a trailing dot), the first `site` apply fails at a record; widen the
  values in `bootstrap/maintainer.tf` (statement `ZoneRecords`) and apply `bootstrap/` again.
- The legal notice and privacy page links (issue 17, done-when) are site content, not part of
  this infrastructure.

## What it costs

Estimate, AWS prices of 2026, region eu-central-1, with the account's existing
hilling-it-website setup:

| Item | Monthly |
| --- | --- |
| Route 53 hosted zone | $0.00: the zone `hilling.it` exists already and is shared |
| Route 53 queries for the new name (a few thousand; $0.40 per million) | < $0.01 |
| CloudFront: 1 TB transfer, 10 million requests and 2 million function runs a month are free, and the allowance is per account | $0.00 |
| S3: the site (about 11 MB, most of it pictures) and the state | < $0.01 |
| ACM certificate | $0.00 |
| IAM roles, origin access control, CloudFront function | $0.00 |
| **Total** | **under $0.05, in practice about $0.01, so about €0.01-0.05 a month** |

Reasoning: everything here is either free of charge or billed per use, and a nuclide chart for
schools and curious people is a few thousand visits a month at most. Even 10,000 visits of 5 MB
each are 50 GB, far inside the free terabyte. The one fixed cost a site usually has, the hosted
zone ($0.50), is already paid by hilling.it. What would change it: AWS WAF (from about $5 a month,
not planned), traffic beyond the free tier (hundreds of thousands of visits with large data
files), or moving the data to a separate paid service. Not included: the domain, registered
elsewhere.
