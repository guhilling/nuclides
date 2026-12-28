# AWS infrastructure

OpenTofu (the binary is `tofu`) for nuclides.hilling.it: a private S3 bucket, CloudFront with an
origin access control, an ACM certificate, two Route 53 records, and the roles that maintain and
deploy it. Modelled on hilling-it-website's `deployment/aws-tofu`, in the same AWS account and
the same `hilling.it` zone. What gets created and what it costs: [doc/deployment.md](../../doc/deployment.md).

## Two roots, two roles

| Root | Applied with | Holds | Changes |
| --- | --- | --- | --- |
| `bootstrap/` | `hilling-it-admin` (the account's Admin role, 2FA) | the state bucket, the maintainer and deploy roles, CloudFront's origin access control | once, then rarely |
| `site/` | `nuclides-maintainer` (this project's role, 2FA, 12-hour sessions) | the site bucket, the access logs, CloudFront and its functions, the certificate, the site's DNS records | whenever needed |

**Gunnar applies every change.** CI never has credentials: it checks formatting, validates both
roots and runs Trivy (`.github/workflows/tofu-ci.yml`).

## Running it

Both roles need a 2FA code, which OpenTofu cannot ask for. So the AWS CLI asks for it, keeps the
session for as long as the role allows, and hands OpenTofu the credentials; the parentheses keep them
out of the rest of the shell:

```sh
(
  eval "$(aws configure export-credentials --profile nuclides-maintainer --format env)"
  unset AWS_PROFILE
  tofu -chdir=deployment/aws-tofu/site init
  tofu -chdir=deployment/aws-tofu/site apply
)
```

`apply` shows the plan, asks, and applies exactly that; `plan` only shows it. `bootstrap/` is the same
with `hilling-it-admin`. Gunnar has a private command for this, `infra nuclides site apply`.

The `hilling.it` zone, the GitHub OIDC provider and the Admin profile belong to the other
projects in the account; this one only looks them up.

## What the maintainer role may do

It may manage this project's resources and nothing else, and it cannot change IAM:

- S3: the buckets `nuclides-site`, `nuclides-logs` and `nuclides-tofu-state`'s `site/` and `bootstrap/` (read) keys.
- CloudFront: distributions only when tagged `project = nuclides`; functions named `nuclides-*`.
- CloudWatch Logs: the delivery of CloudFront's access logs, by the name `nuclides-*`.
- ACM: certificates for `nuclides.hilling.it` only, tagged `project = nuclides`.
- Route 53: in the `hilling.it` zone, only A, AAAA and CNAME records named `nuclides.hilling.it`
  or `_*.nuclides.hilling.it` (the certificate's validation record). hilling-it-website's mail
  and site records in the same zone cannot be changed.

Actions IAM cannot limit to a resource are listed in `bootstrap/maintainer.tf` with the reason.

## Setting it up, once

The steps with their commands are in [doc/deployment.md](../../doc/deployment.md), *Setting it
up*. In short:

1. Create the state bucket by hand (the backend needs it before the first apply).
2. `init` and `apply` in `bootstrap/` (Admin role). It adopts the state bucket.
3. Add the `nuclides-maintainer` profile to `~/.aws/config`.
4. `init` and `apply` in `site/`. It needs no private values.
5. Set the repository variables `AWS_DEPLOY_ROLE_ARN` and `SITE_BUCKET`.

The buckets come from [tofu-modules](https://github.com/guhilling/tofu-modules), which this project shares with
others; each module is pinned to a release, and `init` fetches it.

Whenever `bootstrap/` gains an output or a permission that `site/` uses, apply `bootstrap/`
before planning `site/`.

## Checks without credentials

```sh
tofu -chdir=deployment/aws-tofu/bootstrap init -backend=false && tofu -chdir=deployment/aws-tofu/bootstrap validate
tofu -chdir=deployment/aws-tofu/site init -backend=false && tofu -chdir=deployment/aws-tofu/site validate
tofu -chdir=deployment/aws-tofu fmt -recursive -check
shellcheck scripts/publish-site.sh
```
