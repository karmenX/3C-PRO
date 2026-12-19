-- ============================================================================
-- 3C-PRO Azure SQL Database Schema (T-SQL)
-- Based on SRS Fig 17 (ERD) and Table 7 constraints.
-- Extensions agreed for prototype/API compatibility:
--   - SURVEY_SAMPLE.mystery (stores the Mystery column from the 3C+ CSV)
--   - MODEL.algorithm (exposes active_model name required by SRS Fig 11)
--   - DEVELOPER.extension_version (matches SRS Fig 8 payload)
-- Safe to re-run (idempotent).
-- ============================================================================

IF OBJECT_ID(N'dbo.SAMPLE', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SAMPLE (
        sample_id         INT          IDENTITY(1,1) NOT NULL,
        loc               INT          NOT NULL,
        nesting_level     INT          NOT NULL,
        if_count          INT          NOT NULL,
        else_count        INT          NOT NULL,
        for_count         INT          NOT NULL,
        while_count       INT          NOT NULL,
        switch_count      INT          NOT NULL,
        and_or_count      INT          NOT NULL,
        ternary_count     INT          NOT NULL,
        break_count       INT          NOT NULL,
        pointer_count     INT          NOT NULL,
        recursive         INT          NOT NULL,
        no_of_parameters  INT          NOT NULL,
        sample_type       VARCHAR(20)  NOT NULL,
        created_at        DATETIME2    NOT NULL CONSTRAINT DF_SAMPLE_created_at DEFAULT SYSUTCDATETIME(),

        CONSTRAINT PK_SAMPLE PRIMARY KEY (sample_id),
        CONSTRAINT CK_SAMPLE_loc              CHECK (loc >= 0),
        CONSTRAINT CK_SAMPLE_nesting_level    CHECK (nesting_level >= 0),
        CONSTRAINT CK_SAMPLE_if_count         CHECK (if_count >= 0),
        CONSTRAINT CK_SAMPLE_else_count       CHECK (else_count >= 0),
        CONSTRAINT CK_SAMPLE_for_count        CHECK (for_count >= 0),
        CONSTRAINT CK_SAMPLE_while_count      CHECK (while_count >= 0),
        CONSTRAINT CK_SAMPLE_switch_count     CHECK (switch_count >= 0),
        CONSTRAINT CK_SAMPLE_and_or_count     CHECK (and_or_count >= 0),
        CONSTRAINT CK_SAMPLE_ternary_count    CHECK (ternary_count >= 0),
        CONSTRAINT CK_SAMPLE_break_count      CHECK (break_count >= 0),
        CONSTRAINT CK_SAMPLE_pointer_count    CHECK (pointer_count >= 0),
        CONSTRAINT CK_SAMPLE_recursive        CHECK (recursive IN (0, 1)),
        CONSTRAINT CK_SAMPLE_no_of_parameters CHECK (no_of_parameters >= 0),
        CONSTRAINT CK_SAMPLE_sample_type      CHECK (sample_type IN ('survey', 'submitted'))
    );
END;

IF OBJECT_ID(N'dbo.SURVEY_SAMPLE', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SURVEY_SAMPLE (
        sample_id    INT           NOT NULL,
        question_no  VARCHAR(20)   NOT NULL,
        mystery      INT           NOT NULL,
        result       DECIMAL(4,2)  NOT NULL,

        CONSTRAINT PK_SURVEY_SAMPLE             PRIMARY KEY (sample_id),
        CONSTRAINT UQ_SURVEY_SAMPLE_question_no UNIQUE (question_no),
        CONSTRAINT FK_SURVEY_SAMPLE_SAMPLE      FOREIGN KEY (sample_id) REFERENCES dbo.SAMPLE (sample_id),
        CONSTRAINT CK_SURVEY_SAMPLE_mystery     CHECK (mystery IN (0, 1)),
        CONSTRAINT CK_SURVEY_SAMPLE_result      CHECK (result >= 1.00 AND result <= 10.00)
    );
END;

IF OBJECT_ID(N'dbo.DEVELOPER', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.DEVELOPER (
        user_id               INT          IDENTITY(1,1) NOT NULL,
        user_expertise_level  VARCHAR(20)  NOT NULL,
        extension_version     VARCHAR(20)  NULL,
        created_at            DATETIME2    NOT NULL CONSTRAINT DF_DEVELOPER_created_at DEFAULT SYSUTCDATETIME(),

        CONSTRAINT PK_DEVELOPER                 PRIMARY KEY (user_id),
        CONSTRAINT CK_DEVELOPER_expertise_level CHECK (user_expertise_level IN ('novice', 'intermediate', 'advanced'))
    );
END;

IF OBJECT_ID(N'dbo.SUBMITTED_SAMPLE', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SUBMITTED_SAMPLE (
        sample_id          INT           NOT NULL,
        user_id            INT           NOT NULL,
        hash               VARCHAR(128)  NOT NULL,
        extension_version  VARCHAR(20)   NOT NULL,

        CONSTRAINT PK_SUBMITTED_SAMPLE           PRIMARY KEY (sample_id),
        CONSTRAINT FK_SUBMITTED_SAMPLE_SAMPLE    FOREIGN KEY (sample_id) REFERENCES dbo.SAMPLE (sample_id),
        CONSTRAINT FK_SUBMITTED_SAMPLE_DEVELOPER FOREIGN KEY (user_id) REFERENCES dbo.DEVELOPER (user_id)
    );
END;

IF OBJECT_ID(N'dbo.MODEL', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.MODEL (
        version_id           INT           IDENTITY(1,1) NOT NULL,
        algorithm            VARCHAR(100)  NOT NULL,
        n_samples            INT           NOT NULL,
        model_path           VARCHAR(500)  NOT NULL,
        snapshot_path        VARCHAR(500)  NOT NULL,
        metadata_path        VARCHAR(500)  NOT NULL,
        is_active            BIT           NOT NULL CONSTRAINT DF_MODEL_is_active DEFAULT 0,
        previous_version_id  INT           NULL,
        created_at           DATETIME2     NOT NULL CONSTRAINT DF_MODEL_created_at DEFAULT SYSUTCDATETIME(),

        CONSTRAINT PK_MODEL                  PRIMARY KEY (version_id),
        CONSTRAINT FK_MODEL_previous_version FOREIGN KEY (previous_version_id) REFERENCES dbo.MODEL (version_id),
        CONSTRAINT CK_MODEL_n_samples        CHECK (n_samples >= 1)
    );
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'UX_MODEL_SINGLE_ACTIVE'
      AND object_id = OBJECT_ID(N'dbo.MODEL')
)
BEGIN
    CREATE UNIQUE INDEX UX_MODEL_SINGLE_ACTIVE
        ON dbo.MODEL (is_active)
        WHERE is_active = 1;
END;

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'UX_MODEL_PREVIOUS_VERSION'
      AND object_id = OBJECT_ID(N'dbo.MODEL')
)
BEGIN
    CREATE UNIQUE INDEX UX_MODEL_PREVIOUS_VERSION
        ON dbo.MODEL (previous_version_id)
        WHERE previous_version_id IS NOT NULL;
END;

IF OBJECT_ID(N'dbo.TRAINED_ON', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TRAINED_ON (
        version_id    INT           NOT NULL,
        sample_id     INT           NOT NULL,
        weight        DECIMAL(5,4)  NOT NULL CONSTRAINT DF_TRAINED_ON_weight DEFAULT 1.0000,
        target_value  DECIMAL(4,2)  NOT NULL,

        CONSTRAINT PK_TRAINED_ON              PRIMARY KEY (version_id, sample_id),
        CONSTRAINT FK_TRAINED_ON_MODEL        FOREIGN KEY (version_id) REFERENCES dbo.MODEL (version_id),
        CONSTRAINT FK_TRAINED_ON_SAMPLE       FOREIGN KEY (sample_id) REFERENCES dbo.SAMPLE (sample_id),
        CONSTRAINT CK_TRAINED_ON_weight       CHECK (weight >= 0.0000 AND weight <= 1.0000),
        CONSTRAINT CK_TRAINED_ON_target_value CHECK (target_value >= 1.00 AND target_value <= 10.00)
    );
END;

-- Schema-ready tables for the post-prototype feedback & retraining pipeline
IF OBJECT_ID(N'dbo.PREDICTION', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.PREDICTION (
        prediction_id    INT           IDENTITY(1,1) NOT NULL,
        sample_id        INT           NOT NULL,
        version_id       INT           NOT NULL,
        predicted_score  DECIMAL(4,2)  NOT NULL,
        created_at       DATETIME2     NOT NULL CONSTRAINT DF_PREDICTION_created_at DEFAULT SYSUTCDATETIME(),

        CONSTRAINT PK_PREDICTION                  PRIMARY KEY (prediction_id),
        CONSTRAINT FK_PREDICTION_SUBMITTED_SAMPLE FOREIGN KEY (sample_id) REFERENCES dbo.SUBMITTED_SAMPLE (sample_id),
        CONSTRAINT FK_PREDICTION_MODEL            FOREIGN KEY (version_id) REFERENCES dbo.MODEL (version_id),
        CONSTRAINT CK_PREDICTION_predicted_score  CHECK (predicted_score >= 1.00 AND predicted_score <= 10.00)
    );
END;

IF OBJECT_ID(N'dbo.FEEDBACK', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.FEEDBACK (
        feedback_id      INT           IDENTITY(1,1) NOT NULL,
        prediction_id    INT           NOT NULL,
        rating           DECIMAL(4,2)  NOT NULL,
        expertise_level  VARCHAR(20)   NOT NULL,
        difference       DECIMAL(4,2)  NOT NULL,
        created_at       DATETIME2     NOT NULL CONSTRAINT DF_FEEDBACK_created_at DEFAULT SYSUTCDATETIME(),

        CONSTRAINT PK_FEEDBACK                  PRIMARY KEY (feedback_id),
        CONSTRAINT UQ_FEEDBACK_prediction_id    UNIQUE (prediction_id),
        CONSTRAINT FK_FEEDBACK_PREDICTION       FOREIGN KEY (prediction_id) REFERENCES dbo.PREDICTION (prediction_id),
        CONSTRAINT CK_FEEDBACK_rating           CHECK (rating >= 1.00 AND rating <= 10.00),
        CONSTRAINT CK_FEEDBACK_expertise_level  CHECK (expertise_level IN ('novice', 'intermediate', 'advanced')),
        CONSTRAINT CK_FEEDBACK_difference       CHECK (difference >= 0.00 AND difference <= 9.00)
    );
END;
