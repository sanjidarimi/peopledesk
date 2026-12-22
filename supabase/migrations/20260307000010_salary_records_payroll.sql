-- ============================================================================
-- Milestone 09 / Issue M9-08 (v2.0 / P3):
--   Salary Records Payroll Ledger, RLS & Atomic mark_payroll_paid RPC
-- ============================================================================

-- 1. Salary Records table
CREATE TABLE public.salary_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  period_month DATE NOT NULL,
  base_salary NUMERIC(12,2) NOT NULL CHECK (base_salary >= 0),
  allowances NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (allowances >= 0),
  deductions NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (deductions >= 0),
  net_salary NUMERIC(12,2) GENERATED ALWAYS AS (base_salary + allowances - deductions) STORED,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'paid')),
  paid_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, period_month)
);

ALTER TABLE public.salary_records ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_salary_records_period ON public.salary_records(period_month DESC);
CREATE INDEX idx_salary_records_employee ON public.salary_records(employee_id);

CREATE TRIGGER update_salary_records_updated_at
  BEFORE UPDATE ON public.salary_records
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Scoped RLS policies on public.salary_records
DROP POLICY IF EXISTS "Admins full access to salary records" ON public.salary_records;
DROP POLICY IF EXISTS "Employees can view own paid payslips" ON public.salary_records;

CREATE POLICY "Admins full access to salary records"
  ON public.salary_records
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Employees can view own paid payslips"
  ON public.salary_records
  FOR SELECT
  TO authenticated
  USING (
    employee_id = public.current_employee_id()
    AND status = 'paid'
  );

-- 3. Atomic mark_payroll_paid RPC (admin-only)
CREATE OR REPLACE FUNCTION public.mark_payroll_paid(p_record_id UUID)
RETURNS public.salary_records
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated public.salary_records;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only administrators can mark payroll records as paid'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.salary_records
  SET
    status = 'paid',
    paid_at = COALESCE(paid_at, now())
  WHERE id = p_record_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payroll record not found'
      USING ERRCODE = 'P0002';
  END IF;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_payroll_paid(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_payroll_paid(UUID) TO authenticated;
