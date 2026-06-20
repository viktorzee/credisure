-- CrediSure Database Schema
-- MySQL 8.0+

CREATE DATABASE IF NOT EXISTS credisure CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE credisure;

-- ============================================================
-- Users
-- ============================================================
CREATE TABLE users (
    id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    email           VARCHAR(255)    NOT NULL UNIQUE,
    full_name       VARCHAR(255)    NOT NULL,
    hashed_password VARCHAR(255)    NOT NULL,
    phone_number    VARCHAR(20),
    role            ENUM('individual','business','admin') NOT NULL DEFAULT 'individual',
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    is_verified     BOOLEAN         NOT NULL DEFAULT FALSE,
    kyc_status      ENUM('pending','verified','rejected') NOT NULL DEFAULT 'pending',
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       NULL ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email      (email),
    INDEX idx_kyc_status (kyc_status)
);

-- ============================================================
-- KYC Records
-- ============================================================
CREATE TABLE kyc_records (
    id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    user_id         INT UNSIGNED    NOT NULL,
    id_type         VARCHAR(50)     NOT NULL COMMENT 'NIN, BVN, Passport, Drivers License',
    id_number       VARCHAR(100)    NOT NULL,
    id_document_url VARCHAR(500),
    address         TEXT,
    date_of_birth   DATE,
    verified_at     TIMESTAMP       NULL,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
);

-- ============================================================
-- Businesses
-- ============================================================
CREATE TABLE businesses (
    id                  INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    user_id             INT UNSIGNED    NOT NULL,
    business_name       VARCHAR(255)    NOT NULL,
    registration_number VARCHAR(100),
    industry            VARCHAR(100),
    annual_revenue      DECIMAL(15,2),
    years_in_operation  TINYINT UNSIGNED,
    address             TEXT,
    website             VARCHAR(255),
    created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
);

-- ============================================================
-- Credit Assessments
-- ============================================================
CREATE TABLE credit_assessments (
    id                   INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    user_id              INT UNSIGNED    NOT NULL,
    monthly_income       DECIMAL(15,2)   NOT NULL,
    monthly_expense      DECIMAL(15,2)   NOT NULL,
    existing_loans       DECIMAL(15,2)   NOT NULL DEFAULT 0,
    credit_score         SMALLINT UNSIGNED NOT NULL COMMENT '300–850',
    rating               ENUM('Exceptional','Very Good','Good','Fair','Poor') NOT NULL,
    risk_level           ENUM('Low Risk','Medium Risk','High Risk','Very High Risk') NOT NULL,
    funding_readiness    ENUM('Ready','Conditionally Ready','Not Ready') NOT NULL,
    debt_to_income_ratio DECIMAL(6,4)    NOT NULL,
    savings_rate         DECIMAL(6,4)    NOT NULL,
    notes                TEXT,
    created_at           TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id     (user_id),
    INDEX idx_score       (credit_score),
    INDEX idx_created_at  (created_at)
);

-- ============================================================
-- Uploaded Documents
-- ============================================================
CREATE TABLE uploaded_documents (
    id                INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    user_id           INT UNSIGNED    NOT NULL,
    filename          VARCHAR(255)    NOT NULL COMMENT 'UUID-prefixed storage name',
    original_filename VARCHAR(255)    NOT NULL,
    file_size         INT UNSIGNED    NOT NULL COMMENT 'bytes',
    file_type         VARCHAR(100)    NOT NULL DEFAULT 'application/pdf',
    storage_path      VARCHAR(500)    NOT NULL,
    s3_key            VARCHAR(500)    COMMENT 'Populated when stored in S3',
    document_type     VARCHAR(50)     NOT NULL DEFAULT 'bank_statement',
    processing_status ENUM('pending','uploaded','processing','processed','failed') NOT NULL DEFAULT 'uploaded',
    created_at        TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id           (user_id),
    INDEX idx_processing_status (processing_status)
);

-- ============================================================
-- Loan Applications
-- ============================================================
CREATE TABLE loan_applications (
    id                 INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    user_id            INT UNSIGNED    NOT NULL,
    assessment_id      INT UNSIGNED,
    loan_amount        DECIMAL(15,2)   NOT NULL,
    loan_purpose       VARCHAR(255)    NOT NULL,
    loan_tenure_months TINYINT UNSIGNED NOT NULL,
    status             ENUM('pending','under_review','approved','rejected','disbursed','closed') NOT NULL DEFAULT 'pending',
    interest_rate      DECIMAL(5,2)    COMMENT 'Annual percentage rate',
    approved_amount    DECIMAL(15,2),
    notes              TEXT,
    created_at         TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP       NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)      REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assessment_id) REFERENCES credit_assessments(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_status  (status)
);
