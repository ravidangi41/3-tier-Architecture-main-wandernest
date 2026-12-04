$ErrorActionPreference = "Stop"

$Region = "ap-south-1"
$CanonicalOwner = "099720109477"
$AmiPattern = "ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"

Write-Host "== AWS identity =="
aws sts get-caller-identity --output table
if ($LASTEXITCODE -ne 0) {
    throw "AWS CLI identity check failed. Configure credentials first."
}

Write-Host "`n== Region configured in AWS CLI (informational) =="
aws configure get region

Write-Host "`n== Ubuntu 24.04 LTS AMI count in Mumbai ($Region) =="
$AmiCount = aws ec2 describe-images `
    --owners $CanonicalOwner `
    --filters "Name=name,Values=$AmiPattern" "Name=architecture,Values=x86_64" "Name=virtualization-type,Values=hvm" "Name=root-device-type,Values=ebs" `
    --region $Region `
    --query "length(Images)" `
    --output text

if ($LASTEXITCODE -ne 0) {
    throw "AMI lookup failed. Check AWS credentials and ec2:DescribeImages permission."
}

Write-Host "Matching AMIs: $AmiCount"
if ([int]$AmiCount -lt 1) {
    throw "No matching Canonical Ubuntu 24.04 AMI found in $Region. Do not run terraform apply."
}

Write-Host "`n== Terraform version =="
terraform version
if ($LASTEXITCODE -ne 0) {
    throw "Terraform CLI is not available in PATH."
}

Write-Host "`nPreflight checks passed. This does not verify RDS account-plan eligibility or guarantee deployment."
