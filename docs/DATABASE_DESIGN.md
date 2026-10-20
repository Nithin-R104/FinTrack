# FinTrack — Database Design Specification & Relational Models

**Course**: Database Systems & BCSE307L  
**Institution**: School of Computer Science & Engineering, VIT Vellore  
**Database**: PostgreSQL  
**ORM**: Prisma 7  

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ ACCOUNTS : "owns"
    USERS ||--o{ TRANSACTIONS : "logs"
    USERS ||--o{ BUDGETS : "defines"
    USERS ||--o{ SAVINGS_GOALS : "tracks"
    USERS ||--o{ STATEMENTS : "uploads"
    USERS ||--o{ FINANCIAL_HEALTH_SCORES : "evaluates"
    USERS ||--o{ ADVISOR_CONVERSATIONS : "chats"
    USERS ||--o{ MONTHLY_REPORTS : "receives"
    USERS ||--o{ RECEIPTS : "stores"
    USERS ||--o{ PREDICTIONS : "generates"
    USERS ||--o{ CATEGORIES : "customizes"

    ACCOUNTS ||--o{ TRANSACTIONS : "records"
    ACCOUNTS ||--o{ STATEMENTS : "associates"
    CATEGORIES ||--o{ TRANSACTIONS : "classifies"
    CATEGORIES ||--o{ BUDGETS : "limits"
    CATEGORIES ||--o{ PREDICTIONS : "projects"
    CATEGORIES ||--o{ CATEGORIES : "sub-category of"
    TRANSACTIONS ||--o{ RECEIPTS : "attaches"
```

---

## 2. Relational Schema

* **`users`** (`id` [PK], `name`, `email` [UQ], `password_hash`, `role`, `created_at`)
* **`accounts`** (`id` [PK], `user_id` [FK → users.id], `account_name`, `account_type`, `balance`, `created_at`)
* **`categories`** (`id` [PK], `user_id` [FK → users.id], `name`, `parent_category_id` [FK → categories.id], `icon`, `color`, `created_at`)
* **`transactions`** (`id` [PK], `account_id` [FK → accounts.id], `user_id` [FK → users.id], `category_id` [FK → categories.id], `amount`, `transaction_date`, `merchant_name`, `description`, `is_recurring`, `source`, `anomaly_score`, `is_flagged`, `created_at`)
* **`budgets`** (`id` [PK], `user_id` [FK → users.id], `category_id` [FK → categories.id], `amount_limit`, `period`, `start_date`, `end_date`)
* **`savings_goals`** (`id` [PK], `user_id` [FK → users.id], `goal_name`, `target_amount`, `current_amount`, `target_date`, `created_at`)
* **`statements`** (`id` [PK], `user_id` [FK → users.id], `account_id` [FK → accounts.id], `file_path`, `upload_date`, `parse_status`, `transaction_count`)
* **`financial_health_scores`** (`id` [PK], `user_id` [FK → users.id], `score`, `savings_rate`, `budget_adherence`, `spending_volatility`, `calculated_at`)
* **`advisor_conversations`** (`id` [PK], `user_id` [FK → users.id], `role`, `message`, `created_at`)
* **`monthly_reports`** (`id` [PK], `user_id` [FK → users.id], `month`, `year`, `file_path`, `summary_data`, `created_at`)
* **`predictions`** (`id` [PK], `user_id` [FK → users.id], `category_id` [FK → categories.id], `prediction_type`, `predicted_amount`, `for_month`, `created_at`)
* **`receipts`** (`id` [PK], `user_id` [FK → users.id], `transaction_id` [FK → transactions.id], `file_path`, `ocr_raw_text`, `extracted_merchant`, `extracted_total`, `extracted_date`, `parse_status`, `created_at`)

---

## 3. Data Dictionary (Core Tables)

### Table: `users`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | SERIAL / INT | PRIMARY KEY | Unique user identifier. |
| `name` | VARCHAR(100) | NOT NULL | User's full display name. |
| `email` | VARCHAR(150) | UNIQUE, NOT NULL | Account email used for authentication. |
| `password_hash` | VARCHAR(255) | NOT NULL | Secure salted password hash (scrypt/bcrypt). |
| `role` | VARCHAR(20) | NOT NULL, DEFAULT 'user' | Access control level (`admin` or `user`). |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Account creation timestamp. |

### Table: `transactions`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | SERIAL / INT | PRIMARY KEY | Unique transaction record ID. |
| `account_id` | INT | FOREIGN KEY (accounts.id) | Linked asset/checking account. |
| `user_id` | INT | FOREIGN KEY (users.id) | Owning user ID. |
| `category_id` | INT | FOREIGN KEY (categories.id), NULLABLE | Expense/Income classification. |
| `amount` | NUMERIC(12, 2) | NOT NULL | Decimal precision transaction value. |
| `transaction_date` | DATE | NOT NULL | Date of financial transaction. |
| `merchant_name` | VARCHAR(150) | NULLABLE | Payee or vendor name. |
| `source` | VARCHAR(20) | DEFAULT 'expense' | Flow indicator (`income` or `expense`). |

---

## 4. Normalization Verification (Third Normal Form - 3NF)

1. **First Normal Form (1NF)**:
   - All attributes contain atomic, indivisible values.
   - No repeating groups or arrays stored in multi-valued columns.
   - Every table possesses an explicit Primary Key.

2. **Second Normal Form (2NF)**:
   - Schema satisfies 1NF.
   - All primary keys are single-column identifiers (`id`), eliminating any possibility of Partial Functional Dependencies. Every non-key attribute is fully functionally dependent on the primary key.

3. **Third Normal Form (3NF)**:
   - Schema satisfies 2NF.
   - No Transitive Dependencies exist ($X \to Y$ where $Y \to Z$ and $Z$ is not a superkey). Calculated values (e.g., category totals, net balances) are computed dynamically via aggregate queries, SQL views, and triggers rather than stored transitively.

---

## 5. Performance Indexes

1. `idx_transactions_user_date` on `transactions(user_id, transaction_date)`: Accelerates date-range ledger queries.
2. `idx_transactions_category` on `transactions(category_id)`: Accelerates category spending aggregations.
3. `idx_budgets_user` on `budgets(user_id)`: Optimizes user budget threshold lookups.
4. `idx_health_scores_user` on `financial_health_scores(user_id, calculated_at)`: Optimizes historical financial health analytics.
