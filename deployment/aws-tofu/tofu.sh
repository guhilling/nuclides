#!/usr/bin/env bash
#
# Run OpenTofu on one of the two roots with the right AWS profile:
#
#   ./tofu.sh bootstrap plan      the Admin root, with hilling-it-admin
#   ./tofu.sh site plan           the routine root, with nuclides-maintainer
#   ./tofu.sh site apply          (Gunnar only)
#
# Both profiles assume a role that needs 2FA, which OpenTofu cannot ask for itself: a profile
# with mfa_serial fails in OpenTofu with "AssumeRoleTokenProvider session option not set". So the
# AWS CLI resolves the profile first -- asking for the code once, then caching the session for as
# long as the role allows (12 hours for the maintainer) -- and OpenTofu gets the credentials.
#
# NUCLIDES_ADMIN_PROFILE and NUCLIDES_MAINTAINER_PROFILE override the profile names.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly HERE

case "${1:-}" in
    bootstrap) profile="${NUCLIDES_ADMIN_PROFILE:-hilling-it-admin}" ;;
    site) profile="${NUCLIDES_MAINTAINER_PROFILE:-nuclides-maintainer}" ;;
    *)
        sed -n '3,15p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
        exit 1
        ;;
esac
root="$1"
shift

# Exports AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_SESSION_TOKEN for this shell only.
credentials="$(aws configure export-credentials --profile "$profile" --format env)"
eval "$credentials"
export AWS_REGION=eu-central-1
unset AWS_PROFILE

exec tofu -chdir="$HERE/$root" "$@"
