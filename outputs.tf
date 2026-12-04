output "vpc" {
  description = "VPC module outputs used by the database and application tiers."
  value       = module.vpc
}

output "sg" {
  description = "Security group IDs for the ALB, application, and database tiers."
  value = {
    lb     = aws_security_group.lb.id
    websvr = aws_security_group.websvr.id
    db     = aws_security_group.db.id
  }
}
