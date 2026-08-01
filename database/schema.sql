-- Todo Tracker — MySQL 8.0 schema

CREATE TABLE users (
    id            INT UNSIGNED     AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100)     NOT NULL,
    email         VARCHAR(150)     NOT NULL UNIQUE,
    password_hash VARCHAR(255)     NOT NULL,
    role          ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    is_active     TINYINT(1)       NOT NULL DEFAULT 1,
    created_at    TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE lists (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     INT UNSIGNED NOT NULL,
    name        VARCHAR(100) NOT NULL,
    color       VARCHAR(7)   NOT NULL DEFAULT '#6366f1',
    icon        VARCHAR(8)   NOT NULL DEFAULT '📋',
    sort_order  INT          NOT NULL DEFAULT 0,
    is_archived TINYINT(1)   NOT NULL DEFAULT 0,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_list_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_list_user_name (user_id, name)
);

CREATE TABLE recurrence_rules (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         INT UNSIGNED NOT NULL,
    list_id         INT UNSIGNED NULL,
    title           VARCHAR(255) NOT NULL,
    notes           TEXT,
    priority        ENUM('low', 'normal', 'high') NOT NULL DEFAULT 'normal',
    frequency       ENUM('daily', 'weekly', 'monthly', 'yearly') NOT NULL,
    interval_value  INT UNSIGNED NOT NULL DEFAULT 1,
    days_of_week    JSON NULL COMMENT 'Weekly: [1=Mon..7=Sun]',
    day_of_month    TINYINT UNSIGNED NULL,
    month_of_year   TINYINT UNSIGNED NULL,
    next_due_date   DATE NOT NULL,
    end_date        DATE NULL,
    is_active       TINYINT(1) NOT NULL DEFAULT 1,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_rr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_rr_list FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE SET NULL
);

CREATE TABLE tasks (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         INT UNSIGNED NOT NULL,
    list_id         INT UNSIGNED NULL COMMENT 'NULL = inbox',
    recurrence_id   INT UNSIGNED NULL,
    title           VARCHAR(255) NOT NULL,
    notes           TEXT,
    due_date        DATE NULL,
    due_time        TIME NULL,
    priority        ENUM('low', 'normal', 'high') NOT NULL DEFAULT 'normal',
    pinned_to_today TINYINT(1) NOT NULL DEFAULT 0,
    is_done         TINYINT(1) NOT NULL DEFAULT 0,
    completed_at    TIMESTAMP NULL,
    sort_order      INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_task_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_task_list FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE SET NULL,
    CONSTRAINT fk_task_recurrence FOREIGN KEY (recurrence_id) REFERENCES recurrence_rules(id) ON DELETE SET NULL,
    INDEX idx_task_user_due (user_id, due_date, is_done),
    INDEX idx_task_user_list (user_id, list_id, is_done)
);

CREATE TABLE subtasks (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    task_id    INT UNSIGNED NOT NULL,
    title      VARCHAR(255) NOT NULL,
    is_done    TINYINT(1) NOT NULL DEFAULT 0,
    sort_order INT NOT NULL DEFAULT 0,

    CONSTRAINT fk_subtask_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);

DELIMITER $$

CREATE PROCEDURE seed_default_lists(IN p_user_id INT UNSIGNED)
BEGIN
    INSERT INTO lists (user_id, name, color, icon, sort_order) VALUES
        (p_user_id, 'Personal',  '#6366f1', '🏠', 1),
        (p_user_id, 'Trabajo',   '#0ea5e9', '💼', 2),
        (p_user_id, 'Compras',   '#f59e0b', '🛒', 3);
END$$

DELIMITER ;
