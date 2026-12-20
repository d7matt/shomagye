-- Fix post_payroll_run_paid reference to non-existent v_run.month_label
-- and revoke PUBLIC/anon EXECUTE privileges on finance/payroll RPCs.

CREATE OR REPLACE FUNCTION public.post_payroll_run_paid(
  p_run_id uuid,
  p_wallet_id uuid,
  p_payment_method text
)
RETURNS uuid
LANGUAGE plpgsql
AS $function$
declare
  v_uid uuid := auth.uid();
  v_school_id uuid;
  v_role text;
  v_run record;
  v_wallet_balance numeric;
  v_total_outflow numeric;
  v_period_label text;
begin
  select p.school_id, p.role::text
    into v_school_id, v_role
  from public.profiles p
  where p.id = v_uid;

  if v_role not in ('director', 'super_admin') then
    raise exception 'Requires Director sign-off';
  end if;

  select *
    into v_run
  from public.payroll_runs
  where id = p_run_id
    and (v_role = 'super_admin' or school_id = v_school_id)
  for update;

  if not found then
    raise exception 'Payroll run not found';
  end if;

  if v_run.status = 'paid' then
    raise exception 'Payroll run is already paid';
  end if;

  v_period_label := coalesce(
    nullif(to_jsonb(v_run)->>'month_label', ''),
    nullif(to_jsonb(v_run)->>'month_year', ''),
    nullif(v_run.term::text, ''),
    'Payroll'
  );

  v_total_outflow := coalesce(v_run.total_gross, 0) + coalesce(v_run.total_nssf_employer, 0);

  select balance
    into v_wallet_balance
  from public.finance_wallets
  where id = p_wallet_id
    and school_id = v_run.school_id
  for update;

  if not found then
    raise exception 'Wallet not found';
  end if;

  if v_wallet_balance < v_total_outflow then
    raise exception 'Insufficient funds in selected wallet';
  end if;

  update public.finance_wallets
     set balance = v_wallet_balance - v_total_outflow
   where id = p_wallet_id;

  insert into public.school_expenses (
    school_id,
    wallet_id,
    amount,
    category,
    payment_method,
    term,
    description,
    recorded_by,
    is_reversed
  )
  values
    (
      v_run.school_id,
      p_wallet_id,
      v_run.total_gross,
      'Salaries & Allowances',
      p_payment_method,
      v_run.term,
      'Total Gross Salaries — ' || v_period_label,
      v_uid,
      false
    ),
    (
      v_run.school_id,
      p_wallet_id,
      v_run.total_nssf_employer,
      'Salaries & Allowances',
      p_payment_method,
      v_run.term,
      'Employer 10% NSSF Contribution — ' || v_period_label,
      v_uid,
      false
    );

  update public.payroll_runs
     set status = 'paid',
         wallet_id = p_wallet_id,
         payment_method = p_payment_method,
         paid_by = v_uid,
         paid_at = now()
   where id = v_run.id;

  return v_run.id;
end;
$function$;

REVOKE EXECUTE ON FUNCTION public.adjust_finance_wallet_balance(uuid, numeric, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.post_payroll_run_paid(uuid, uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.settle_procurement_lpo(uuid, uuid, text, text, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.adjust_finance_wallet_balance(uuid, numeric, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.post_payroll_run_paid(uuid, uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.settle_procurement_lpo(uuid, uuid, text, text, text) TO authenticated, service_role;