# 3-Tier Architecture — Audit and correction report

## Scope

Reviewed the uploaded `3-tier-architecture-main.zip` (25 ZIP entries) and corrected the Terraform source for AWS Mumbai (`ap-south-1`). The original VPC, database, application/Auto Scaling, and ALB tiers are retained.

## Findings in the uploaded archive

1. **Region mismatch:** `terraform.tfvars` selected `us-west-2` (Oregon), while the requested deployment region is Mumbai.
2. **Outdated AMI selector:** the application module searched for Ubuntu 18.04 Bionic. The corrected selector searches Canonical Ubuntu 24.04 LTS Noble x86_64 HVM/EBS images in the provider's configured region.
3. **RDS sizing:** the original database requested 10 GiB and `db.t2.micro`. The corrected configuration uses 20 GiB and a configurable `db.t3.micro` default. Account-plan restrictions can still reject RDS creation.
4. **Provider declaration:** the original root `versions.tf` did not explicitly declare the `random` provider although the database module uses `random_password`. The provider is now declared explicitly.
5. **IAM permissions:** the original EC2 instance profile requested broad `logs:*` and `rds:*` permissions. This was replaced with a native IAM role/profile and a narrower CloudWatch Logs write policy.
6. **Security group behavior:** the original third-party security-group modules obscured their defaults. The uploaded README's old plan showed self-ingress rules. These were replaced with explicit rules: public HTTP to ALB, port 8080 from ALB to app instances, and MySQL 3306 from app instances to RDS. No public SSH ingress is opened.
7. **Cloud-init bootstrap:** the original command piped every GitHub release asset URL to `wget` and then ran the server directly from `runcmd`. The corrected bootstrap selects a ZIP asset, checks the download/extraction, and installs a systemd service.
8. **Documentation hygiene:** the original README was a long historical terminal transcript and included old Oregon resource identifiers/account details. It was replaced with setup, deployment, cost, and cleanup guidance.
9. **Cost exposure:** the original VPC enables a NAT Gateway, and the design creates an ALB, EC2 Auto Scaling capacity, and RDS. These can incur charges even when traffic is low. A single NAT Gateway is retained because private instances need outbound access for bootstrap/package downloads.
10. **Windows provider execution:** the screenshots showed Windows Application Control blocking Terraform provider executables. This is an OS security-policy issue and cannot be repaired by changing HCL. Use a trusted Terraform installation or WSL2 and follow organization/device security policy.

## Changes made

- Set the project region to `ap-south-1` in `terraform.tfvars` and as the variable default.
- Added a validation guard so the package cannot silently be planned for a different region.
- Updated the AMI query to Canonical Ubuntu 24.04 LTS Noble, x86_64, HVM, EBS.
- Added explicit `random` provider requirements.
- Increased RDS allocated storage to 20 GiB and made the DB instance class configurable.
- Marked DB connection output/input as sensitive.
- Replaced broad third-party IAM and security-group modules with explicit native Terraform resources.
- Configured IMDSv2 tokens as required on the EC2 launch template.
- Added ALB target-group health-check settings.
- Changed cloud-init to download a ZIP release asset and manage the app through systemd.
- Added preflight PowerShell script and cleaned documentation.
- Kept the existing provider lock file versions/hashes rather than silently upgrading providers.

## Validation status and limits

- ZIP structure and generated files were checked.
- Cloud-init YAML was parsed locally.
- Terraform CLI is not installed in the build environment, so `terraform fmt`, `terraform init`, `terraform validate`, `terraform plan`, and `terraform apply` could not be executed here.
- No AWS credentials or connected AWS account were available, so AWS API calls, Mumbai AMI availability, account-plan eligibility, quota checks, and actual resource creation were not tested.
- The upstream application repository/release asset was not independently verified. The bootstrap expects a ZIP release asset containing `deployment/server`. Confirm that the upstream release still provides this path before applying.
- The AWS Free Plan `FreeTierRestrictionError` shown in the user's screenshot is an AWS account eligibility restriction. Terraform code cannot bypass it. If the account does not permit the selected RDS instance class/service, RDS creation will still fail until an eligible plan/class is available.

## Required checks on the user's machine

Run in the extracted project directory, with AWS CLI and Terraform installed:

```powershell
aws sts get-caller-identity
aws configure get region
.\scripts\preflight.ps1
terraform fmt -recursive
terraform init
terraform validate
terraform plan
```

Confirm that the plan uses `ap-south-1` and inspect all estimated resources/costs before applying. Do not run `terraform apply` until RDS account eligibility and billing are understood.

## Important operational notes

- Do not share `.tfstate`, plan files, or the generated database password publicly.
- `skip_final_snapshot = true` is retained for this disposable learning setup; destroying the DB deletes its data without a final snapshot.
- The NAT Gateway, ALB, RDS, EC2, EBS, and data transfer may incur charges. Destroy resources when finished if they are no longer needed, after backing up anything important.


## Frontend customization update

- Added a responsive WanderNest travel-agency frontend under `modules/autoscaling/frontend/` (HTML, CSS, vanilla JavaScript).
- Kept the upstream Go backend binary and API routes unchanged. The Go server continues to serve `/deployment/public` and `/pets` on port 8080.
- Added a deployment bootstrap step that downloads the pinned upstream `v0.1.1` deployment archive, then replaces only `/opt/deployment/public/{index.html,styles.css,app.js}` with the packaged frontend.
- The frontend maps the existing API fields to travel-package fields and stores compact package price/description metadata as JSON in the existing `color` string field (kept below the legacy short-string column limit); no DB schema migration or backend source change is included.
- Added API connection status, curated preview cards for an empty/offline API, package search/filter/details, and API-backed create/delete actions.
- Destination photos load from remote Unsplash URLs and therefore require client internet access.
- The upstream GitHub repository was inspected: its Makefile packages a Go server with the React client in `deployment/public`; its server registers static serving at `/` and the `/pets` CRUD endpoints. The new deployment deliberately preserves the server/API and replaces only static public assets.
- Live AWS deployment and end-to-end API/RDS testing remain unperformed; run the documented Terraform validation and plan steps before applying.
