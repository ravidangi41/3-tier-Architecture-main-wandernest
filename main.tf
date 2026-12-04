data "aws_availability_zones" "available" {
  state = "available"
}

module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "2.64.0"

  name = "${var.namespace}-vpc"
  cidr = "10.0.0.0/16"

  # Mumbai normally provides three standard AZs. The subnet lists below
  # are intentionally aligned with the first three available AZs.
  azs              = slice(data.aws_availability_zones.available.names, 0, 3)
  private_subnets  = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  public_subnets   = ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"]
  database_subnets = ["10.0.21.0/24", "10.0.22.0/24", "10.0.23.0/24"]

  create_database_subnet_group = true
  enable_nat_gateway           = true
  single_nat_gateway           = true

  enable_dns_support   = true
  enable_dns_hostnames = true
}

# Public HTTP traffic is accepted only by the ALB.
resource "aws_security_group" "lb" {
  name        = "${var.namespace}-alb-sg"
  description = "Allow public HTTP traffic to the Application Load Balancer."
  vpc_id      = module.vpc.vpc_id

  ingress {
    description = "HTTP from the internet"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Allow outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.namespace}-alb-sg"
  }
}

# App instances are private and accept traffic only from the ALB.
resource "aws_security_group" "websvr" {
  name        = "${var.namespace}-web-sg"
  description = "Allow application traffic only from the ALB security group."
  vpc_id      = module.vpc.vpc_id

  ingress {
    description     = "Application HTTP from ALB"
    from_port       = 8080
    to_port         = 8080
    protocol        = "tcp"
    security_groups = [aws_security_group.lb.id]
  }

  egress {
    description = "Allow outbound traffic for updates and application bootstrap through NAT."
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.namespace}-web-sg"
  }
}

# MySQL is private and accepts connections only from app instances.
resource "aws_security_group" "db" {
  name        = "${var.namespace}-db-sg"
  description = "Allow MySQL only from the application tier."
  vpc_id      = module.vpc.vpc_id

  ingress {
    description     = "MySQL from application instances"
    from_port       = 3306
    to_port         = 3306
    protocol        = "tcp"
    security_groups = [aws_security_group.websvr.id]
  }

  egress {
    description = "Allow outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.namespace}-db-sg"
  }
}
