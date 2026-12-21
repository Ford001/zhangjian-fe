-- ============================================================
-- 个人技术站演示库：PortfolioDemo
-- 可在 SSMS / 查询编辑器中直接执行；库与表不存在时创建，可重复执行
-- ============================================================

IF DB_ID(N'PortfolioDemo') IS NULL
    CREATE DATABASE [PortfolioDemo];
GO
USE [PortfolioDemo];
GO

IF OBJECT_ID('dbo.Employee') IS NULL
CREATE TABLE dbo.Employee (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(50) NOT NULL,
    Role NVARCHAR(50) NULL,
    City NVARCHAR(50) NULL,
    [Status] NVARCHAR(10) NULL,
    UpdatedAt DATETIME2 CONSTRAINT DF_Employee_UpdatedAt DEFAULT GETDATE()
);

IF OBJECT_ID('dbo.EmployeeModule') IS NULL
CREATE TABLE dbo.EmployeeModule (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    [Name] NVARCHAR(50) NOT NULL,
    Progress INT NOT NULL DEFAULT 0,
    CONSTRAINT FK_Module_Employee FOREIGN KEY (EmployeeId) REFERENCES dbo.Employee(Id) ON DELETE CASCADE
);

IF OBJECT_ID('dbo.Submission') IS NULL
CREATE TABLE dbo.Submission (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(50) NOT NULL,
    Gender NVARCHAR(10) NULL,
    Role NVARCHAR(30) NULL,
    City NVARCHAR(30) NULL,
    Skills NVARCHAR(200) NULL,
    Remote BIT NOT NULL DEFAULT 0,
    EntryDate DATE NULL,
    Remark NVARCHAR(500) NULL,
    CreatedAt DATETIME2 CONSTRAINT DF_Submission_CreatedAt DEFAULT GETDATE()
);

IF OBJECT_ID('dbo.Tag') IS NULL
CREATE TABLE dbo.Tag (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    [Name] NVARCHAR(50) NOT NULL UNIQUE,
    CreatedAt DATETIME2 CONSTRAINT DF_Tag_CreatedAt DEFAULT GETDATE()
);

IF OBJECT_ID('dbo.StatDaily') IS NULL
CREATE TABLE dbo.StatDaily (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    CategoryType NVARCHAR(10) NOT NULL,
    CategoryName NVARCHAR(50) NOT NULL,
    Value INT NOT NULL DEFAULT 0
);
GO
