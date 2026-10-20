-- ==============================================================================
-- FinTrack Database Objects Migration: Views, Stored Procedure, and Trigger
-- Designed for Database Systems & BCSE307L Faculty Requirements (Section C)
-- ==============================================================================

-- 1. Ensure user role column exists (Section E: RBAC)
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user';
UPDATE users SET role = 'admin' WHERE id = 1 OR email = 'ajitesh@example.com';

-- 2. Database View: Category Monthly Spending Analytics (Section C: Views)
-- Purpose: Pre-aggregates spending by user and category with transaction counts,
-- average ticket size, and total outflows for high-performance dashboard charts.
CREATE OR REPLACE VIEW v_category_monthly_summary AS
SELECT 
  u.id AS user_id,
  u.name AS user_name,
  c.name AS category_name,
  c.icon AS category_icon,
  c.color AS category_color,
  COUNT(t.id) AS transaction_count,
  COALESCE(SUM(t.amount), 0) AS total_spent,
  ROUND(COALESCE(AVG(t.amount), 0), 2) AS avg_transaction_amount,
  MAX(t.transaction_date) AS last_transaction_date
FROM users u
JOIN accounts a ON a.user_id = u.id
JOIN transactions t ON t.account_id = a.id
JOIN categories c ON t.category_id = c.id
WHERE t.source = 'expense'
GROUP BY u.id, u.name, c.name, c.icon, c.color;

-- 3. Stored Procedure: Account Balance Reconciler (Section C: Stored Procedure)
-- Purpose: Re-calculates and reconciles the true balance of an account by 
-- aggregating all historical credit (income) and debit (expense) transactions.
CREATE OR REPLACE PROCEDURE sp_reconcile_account_balance(p_account_id INT)
LANGUAGE plpgsql
AS $$
DECLARE
  v_total_income NUMERIC(12, 2) := 0;
  v_total_expense NUMERIC(12, 2) := 0;
  v_computed_balance NUMERIC(12, 2) := 0;
BEGIN
  -- Sum all inflows (income)
  SELECT COALESCE(SUM(amount), 0) INTO v_total_income
  FROM transactions 
  WHERE account_id = p_account_id AND source = 'income';

  -- Sum all outflows (expense)
  SELECT COALESCE(SUM(amount), 0) INTO v_total_expense
  FROM transactions 
  WHERE account_id = p_account_id AND source = 'expense';

  -- Calculate true net balance
  v_computed_balance := v_total_income - v_total_expense;

  -- Persist reconciled balance
  UPDATE accounts 
  SET balance = v_computed_balance 
  WHERE id = p_account_id;

  RAISE NOTICE 'Account ID % successfully reconciled. New Balance: %', p_account_id, v_computed_balance;
END;
$$;

-- 4. Database Trigger: Real-Time Account Balance Synchronizer (Section C: Trigger)
-- Purpose: Automatically updates the parent account balance whenever a transaction
-- is inserted or deleted, ensuring strict double-entry ledger consistency.
CREATE OR REPLACE FUNCTION fn_trg_sync_account_balance()
RETURNS TRIGGER 
LANGUAGE plpgsql 
AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    IF (NEW.source = 'income') THEN
      UPDATE accounts SET balance = balance + NEW.amount WHERE id = NEW.account_id;
    ELSE
      UPDATE accounts SET balance = balance - NEW.amount WHERE id = NEW.account_id;
    END IF;
    RETURN NEW;

  ELSIF (TG_OP = 'DELETE') THEN
    IF (OLD.source = 'income') THEN
      UPDATE accounts SET balance = balance - OLD.amount WHERE id = OLD.account_id;
    ELSE
      UPDATE accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
    END IF;
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_account_balance ON transactions;
CREATE TRIGGER trg_sync_account_balance
AFTER INSERT OR DELETE ON transactions
FOR EACH ROW 
EXECUTE FUNCTION fn_trg_sync_account_balance();
