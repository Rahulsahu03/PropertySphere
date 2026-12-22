# Assessment 11 – Property CI/CD
- **Objective**: Automate lint, typecheck, Node & Python tests, dependency audit, Docker builds, staging deploy, and manually approved production release.
- **Implementation**: `.github/workflows/ci.yml`, `.github/workflows/cd.yml`.
- **Limitations**: GitHub Actions runs on GitHub-hosted runners once pushed; requires `STAGING_*` and `PROD_*` secrets in GitHub Environments.
