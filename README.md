# AWS 3-Tier Architecture with Terraform — Mumbai

This package is a corrected learning deployment of a three-tier AWS architecture:

- **Network tier:** VPC, public/private/database subnets, Internet Gateway, NAT Gateway, route tables and security groups.
- **Application tier:** Application Load Balancer, EC2 Launch Template and Auto Scaling Group.
- **Database tier:** Private Amazon RDS for MySQL.

The package is configured for **Mumbai (`ap-south-1`)** and Canonical **Ubuntu 24.04 LTS (Noble)**.

## Important before deployment

This is a learning project, not a guaranteed one-click deployment. AWS account-plan restrictions, quotas, regional capacity, the upstream application release, and local Windows security policy can still prevent deployment.

The original uploaded README contained a historical Oregon (`us-west-2`) apply transcript. It has been removed from this cleaned package; it was not evidence that the corrected Mumbai configuration had been deployed.

### Cost warning

The architecture creates chargeable resources, especially:

- A NAT Gateway and its Elastic IP/data processing.
- An Application Load Balancer.
- An RDS MySQL database and storage.
- EC2 instances, EBS volumes, and data transfer.

A single NAT Gateway is retained so private EC2 instances can download packages and the application release. Check current AWS pricing and your account's Free Plan/Free Tier eligibility before applying.

The user previously encountered `FreeTierRestrictionError` for RDS. **Terraform cannot bypass AWS account-plan restrictions.** The default `db.t3.micro` class may still be rejected by a Free Plan account. If AWS rejects RDS creation, stop and check the account's RDS eligibility and allowed instance classes; do not keep changing Terraform filters to try to bypass the restriction.

## Prerequisites

1. An AWS account that is eligible to create the resources in this architecture.
2. AWS CLI v2 installed and configured with credentials for the intended account.
3. Terraform CLI 1.3 or newer.
4. A Windows PowerShell terminal, or a Linux/WSL2 shell.
5. Permission to create VPC, subnet, route, NAT Gateway, Elastic IP, security group, IAM role/profile, EC2, Auto Scaling, ELB and RDS resources.
6. The device's application-control policy must allow the trusted Terraform provider executables to run. If Windows blocks a provider with an “Application Control policy has blocked this file” message, use an approved Terraform installation or WSL2 according to the device administrator's policy. Do not disable security controls indiscriminately.

## Region and configuration

The root `terraform.tfvars` sets:

```hcl
namespace = "my-3-tier-architecture"
region    = "ap-south-1"
```

The `region` variable has a validation guard for Mumbai. The AWS provider uses `var.region`; the AMI data source therefore searches in Mumbai automatically.

The optional `ssh_keypair` variable defaults to `null`. No public SSH ingress is opened by this package. If you need administrative access, design a controlled access path (for example, Systems Manager Session Manager) rather than opening SSH to the internet.

The RDS class is configurable:

```hcl
db_instance_class = "db.t3.micro"
```

Set it in `terraform.tfvars` only to a class supported by the account and Mumbai region. Changing the class does not override AWS Free Plan restrictions.

## Preflight and deployment

Open PowerShell in the extracted project root:

```powershell
aws sts get-caller-identity
.\scripts\preflight.ps1
terraform fmt -recursive
terraform init
terraform validate
terraform plan
```

Review the entire plan carefully. Confirm that:

- The provider is using `ap-south-1`.
- The AMI is Canonical Ubuntu 24.04 LTS, x86_64.
- No unexpected destroy or replacement actions are present.
- The RDS class is allowed by your account plan.
- You understand the NAT Gateway, ALB, EC2 and RDS charges.

Only after those checks and cost approval should you run:

```powershell
terraform apply
```

Terraform will ask for confirmation. Do not approve if the plan contains unexpected resources or replacements.

## Outputs

After a successful apply:

```powershell
terraform output
terraform output -raw load_balancer_dns_name
terraform output -raw database_endpoint
```

Open the load balancer DNS name in a browser using `http://`. The application must finish bootstrapping and register healthy in the ALB target group before it will serve traffic.

The database password is a sensitive output:

```powershell
terraform output -raw database_password
```

Do not paste this password, Terraform state, or plan files into public chats or repositories.


## WanderNest travel-agency frontend

The original Go application backend and its API routes are intentionally retained. The deployment bootstrap replaces only the static files in `/deployment/public` with the WanderNest travel-agency interface. The same Go server continues to serve the website and the existing API on port `8080`; the ALB target group and backend port are unchanged.

Frontend files are in `modules/autoscaling/frontend/`:

- `index.html` — travel agency landing page, navigation, destination sections and dialogs.
- `styles.css` — responsive desktop/mobile design.
- `app.js` — package search, filters, details, create and delete actions.

### How the unchanged backend is used

The original Go API exposes `GET /pets`, `POST /pets`, `GET /pets/:id`, and `DELETE /pets/:id`. The new frontend adapts the existing record fields to tour packages without changing Go code, routes, or the MySQL schema:

| Existing API field | Travel package meaning |
|---|---|
| `name` | Tour package title |
| `species` | Destination |
| `sex` | Duration |
| `breed` | Travel style/category |
| `imageURL` | Cover image URL |
| `color` | compact JSON string containing price, rating, a short description and inclusions |

The `color` field is a compatibility container because the existing database schema has no dedicated travel-package columns. The frontend keeps this compact JSON below the legacy string-column size limit; long itineraries are preview content rather than persisted backend fields. Existing pet records are displayed with safe fallback labels; new tour records use the compact JSON metadata format. This is a frontend adaptation, not a database migration.

When the API is empty or unavailable, the page shows clearly marked curated preview cards. Preview cards are not database records. Adding a tour requires the API to be online and saves through the existing `POST /pets` endpoint. Removing a saved tour uses the existing `DELETE /pets/:id` endpoint.

Destination photography uses remote Unsplash image URLs, so visitor browsers need internet access to load those images. The site itself and its CSS/JavaScript are packaged in the deployment user data and do not depend on a separate frontend hosting service.

The deployment downloads the original upstream `deployment.zip` release (Go backend plus its original static client), then replaces only the files under `/opt/deployment/public/` with the packaged WanderNest frontend. The backend binary is not modified.

## Application bootstrap dependency

Cloud-init downloads the latest ZIP asset from:

`https://api.github.com/repos/scottwinkler/vanilla-webserver-src/releases/latest`

The downloaded ZIP is expected to contain `deployment/server`. The bootstrap installs it under `/opt/deployment` and manages it using `vanilla-webserver.service`.

This upstream release asset was not independently verified as part of the offline ZIP audit. If the repository has no published ZIP asset or the archive layout changes, the EC2 bootstrap will fail. Check the upstream release before applying.

On an instance, inspect bootstrap/service logs with:

```bash
sudo cloud-init status --long
sudo journalctl -u vanilla-webserver.service -n 100 --no-pager
sudo tail -n 100 /var/log/cloud-init-output.log
```

## Troubleshooting

### No AMI results

Run the included `scripts/preflight.ps1`. It checks Canonical owner ID `099720109477` and the Ubuntu 24.04 Noble image pattern in `ap-south-1`. If no image is found, verify the AWS CLI identity, region, and `ec2:DescribeImages` permission.

### RDS `FreeTierRestrictionError`

This is an AWS account eligibility/plan restriction, not an AMI or HCL syntax error. Confirm that RDS is enabled for the account plan and that `db.t3.micro` is an allowed class in Mumbai. Do not run repeated applies.

### Provider executable blocked by Windows

This is a Windows Application Control/device policy issue, not a Terraform resource configuration issue. Use a trusted signed Terraform/provider installation or WSL2 under your organization's policy. Do not disable security protections globally.

### ALB returns 503

Check that the Auto Scaling Group has an InService instance, that the target group health check is healthy, and that `vanilla-webserver.service` is running and listening on port 8080. Check cloud-init logs as shown above.

## Cleanup

If this was only a lab and you no longer need it, first back up any required database data. Then review the destroy plan:

```powershell
terraform plan -destroy
```

Only after reviewing it:

```powershell
terraform destroy
```

**Warning:** The database uses `skip_final_snapshot = true` for this disposable lab. Destroying it deletes the database without creating a final snapshot. The NAT Gateway, ALB, EC2, EBS, RDS and data transfer can incur charges while they exist.

## Validation status for this ZIP

The source files were statically reviewed and the cloud-init YAML was parsed during package creation. The build environment did not contain Terraform or AWS CLI, so `terraform fmt`, `terraform init`, `terraform validate`, `terraform plan`, `terraform apply`, live Mumbai AMI lookup, account eligibility, and real AWS deployment were not run here. Run the commands above in your own configured environment before applying.
