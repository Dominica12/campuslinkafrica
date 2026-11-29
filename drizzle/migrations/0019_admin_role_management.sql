CREATE TABLE public.admin_accounts (
  user_id uuid PRIMARY KEY,
  username text NOT NULL,
  email text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','deactivated','deleted')),
  is_super boolean NOT NULL DEFAULT false,
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.admin_accounts TO authenticated;
GRANT ALL ON public.admin_accounts TO service_role;
ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists(select 1 from public.admin_accounts where user_id = _user_id and is_super and status = 'approved')
$$;
REVOKE EXECUTE ON FUNCTION public.is_super_admin(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO authenticated, service_role;

CREATE POLICY "Own or super reads admin accounts" ON public.admin_accounts FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.is_super_admin((select auth.uid()))));

CREATE TABLE public.admin_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  actor_username text NOT NULL,
  actor_email text,
  action text NOT NULL,
  section text NOT NULL,
  record_ref text,
  previous_status text,
  new_status text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.admin_activity_log TO authenticated;
GRANT SELECT, INSERT ON public.admin_activity_log TO service_role;
ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super admin reads activity" ON public.admin_activity_log FOR SELECT TO authenticated
USING ((select public.is_super_admin((select auth.uid()))));
CREATE INDEX admin_activity_log_created_idx ON public.admin_activity_log (created_at desc);
CREATE INDEX admin_activity_log_ref_idx ON public.admin_activity_log (record_ref, created_at desc);
CREATE INDEX admin_activity_log_actor_idx ON public.admin_activity_log (actor_id);

CREATE OR REPLACE FUNCTION public.prevent_activity_log_change() RETURNS trigger LANGUAGE plpgsql AS $$
begin raise exception 'Activity log entries cannot be changed'; end $$;
CREATE TRIGGER activity_log_append_only BEFORE UPDATE OR DELETE ON public.admin_activity_log
FOR EACH ROW EXECUTE FUNCTION public.prevent_activity_log_change();

CREATE OR REPLACE FUNCTION public.log_admin_activity(_actor uuid, _action text, _section text, _ref text, _prev text, _new text, _details jsonb DEFAULT '{}'::jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _name text; _email text;
begin
  select a.username, a.email into _name, _email from public.admin_accounts a where a.user_id = _actor;
  if _name is null then select p.name, p.email into _name, _email from public.profiles p where p.id = _actor; end if;
  insert into public.admin_activity_log(actor_id, actor_username, actor_email, action, section, record_ref, previous_status, new_status, details)
  values (_actor, coalesce(_name, 'Admin'), _email, _action, _section, _ref, _prev, _new, coalesce(_details,'{}'::jsonb));
end $$;
REVOKE EXECUTE ON FUNCTION public.log_admin_activity(uuid,text,text,text,text,text,jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.log_admin_activity(uuid,text,text,text,text,text,jsonb) TO service_role;

-- Generic audit trigger: args = section, status column
CREATE OR REPLACE FUNCTION public.audit_admin_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _uid uuid := auth.uid(); _col text := TG_ARGV[1]; _old jsonb; _new jsonb; _p text; _n text; _action text;
begin
  if _uid is null or not exists(select 1 from public.user_roles where user_id = _uid and role = 'admin') then
    return coalesce(new, old);
  end if;
  _old := to_jsonb(old);
  if TG_OP = 'DELETE' then
    perform public.log_admin_activity(_uid, 'Deleted', TG_ARGV[0], (_old->>'id'), _old->>_col, null, '{}'::jsonb);
    return old;
  end if;
  _new := to_jsonb(new);
  _p := _old->>_col; _n := _new->>_col;
  if _p is distinct from _n then _action := 'Status changed';
  elsif (_old - 'updated_at') is distinct from (_new - 'updated_at') then _action := 'Edited';
  else return new; end if;
  perform public.log_admin_activity(_uid, _action, TG_ARGV[0], (_new->>'id'), _p, _n, '{}'::jsonb);
  return new;
end $$;

CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Listings','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.past_questions FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Past Questions','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.materials FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Materials','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.purchases FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Pending Payments','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.exam_orders FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Exam Prep Orders','payment_status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.listing_refunds FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Refunds','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.purchase_refunds FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Refunds','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.withdrawals FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Payout Requests','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Reports','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Reviews','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Support','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.question_collections FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Question Collections','status');
CREATE TRIGGER zz_admin_audit AFTER UPDATE OR DELETE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change('Users','suspended');

-- Support tracking
ALTER TABLE public.support_tickets
  ADD COLUMN assigned_admin_id uuid, ADD COLUMN assigned_admin_name text,
  ADD COLUMN last_replied_by_name text, ADD COLUMN last_updated_by_name text,
  ADD COLUMN last_activity_at timestamptz;

CREATE OR REPLACE FUNCTION public.track_support_admin() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _uid uuid := auth.uid(); _name text;
begin
  if _uid is null or not exists(select 1 from public.user_roles where user_id = _uid and role = 'admin') then
    new.assigned_admin_id := old.assigned_admin_id; new.assigned_admin_name := old.assigned_admin_name;
    new.last_replied_by_name := old.last_replied_by_name; new.last_updated_by_name := old.last_updated_by_name;
    new.last_activity_at := old.last_activity_at;
    return new;
  end if;
  select coalesce((select username from public.admin_accounts where user_id = _uid),(select name from public.profiles where id = _uid),'Admin') into _name;
  if old.assigned_admin_id is null or new.assigned_admin_id is distinct from old.assigned_admin_id then
    if new.assigned_admin_id is null or new.assigned_admin_id = old.assigned_admin_id then
      new.assigned_admin_id := _uid; new.assigned_admin_name := _name;
    else
      new.assigned_admin_name := coalesce((select username from public.admin_accounts where user_id = new.assigned_admin_id and status='approved'), old.assigned_admin_name);
      if new.assigned_admin_name is null then new.assigned_admin_id := old.assigned_admin_id; end if;
    end if;
  else
    new.assigned_admin_name := old.assigned_admin_name;
  end if;
  if new.admin_reply is distinct from old.admin_reply then new.last_replied_by_name := _name;
  else new.last_replied_by_name := old.last_replied_by_name; end if;
  new.last_updated_by_name := _name;
  new.last_activity_at := now();
  return new;
end $$;
CREATE TRIGGER track_support_admin_trg BEFORE UPDATE ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.track_support_admin();

-- Latest actor per record, for staff pages
CREATE OR REPLACE FUNCTION public.record_last_actions(_refs text[])
RETURNS TABLE(record_ref text, actor_username text, action text, new_status text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
begin
  if not exists(select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    raise exception 'Admin access required';
  end if;
  return query select distinct on (l.record_ref) l.record_ref, l.actor_username, l.action, l.new_status, l.created_at
    from public.admin_activity_log l where l.record_ref = any(_refs)
    order by l.record_ref, l.created_at desc;
end $$;
REVOKE EXECUTE ON FUNCTION public.record_last_actions(text[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.record_last_actions(text[]) TO authenticated;

-- Super admin account status management
CREATE OR REPLACE FUNCTION public.super_set_admin_status(_user_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare _uid uuid := auth.uid(); _acc public.admin_accounts;
begin
  if not public.is_super_admin(_uid) then raise exception 'Super Admin access required'; end if;
  if _status not in ('approved','rejected','deactivated') then raise exception 'Invalid status'; end if;
  select * into _acc from public.admin_accounts where user_id = _user_id for update;
  if _acc.user_id is null or _acc.status = 'deleted' then raise exception 'Admin account not found'; end if;
  if _acc.is_super or _user_id = _uid then raise exception 'The Super Admin account cannot be changed'; end if;
  if _status = 'approved' and _acc.status not in ('pending','deactivated','rejected') then raise exception 'Account is already approved'; end if;
  if _status = 'rejected' and _acc.status <> 'pending' then raise exception 'Only pending accounts can be rejected'; end if;
  if _status = 'deactivated' and _acc.status <> 'approved' then raise exception 'Only approved accounts can be deactivated'; end if;
  update public.admin_accounts set status = _status, decided_by = _uid, decided_at = now() where user_id = _user_id;
  if _status = 'approved' then
    insert into public.user_roles(user_id, role) values (_user_id, 'admin') on conflict do nothing;
  else
    delete from public.user_roles where user_id = _user_id and role = 'admin';
  end if;
  perform public.log_admin_activity(_uid,
    case _status when 'approved' then case when _acc.status='deactivated' then 'Reactivated admin' else 'Approved admin' end
      when 'rejected' then 'Rejected admin' else 'Deactivated admin' end,
    'Admin Accounts', _acc.email, _acc.status, _status, jsonb_build_object('username', _acc.username));
end $$;
REVOKE EXECUTE ON FUNCTION public.super_set_admin_status(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.super_set_admin_status(uuid,text) TO authenticated;

-- Visitor stats: super admin only
DROP POLICY IF EXISTS "Admins read visits" ON public.page_visits;
CREATE POLICY "Super admin reads visits" ON public.page_visits FOR SELECT TO authenticated
USING ((select public.is_super_admin((select auth.uid()))));

-- Signup: pending admin registration (grants no access)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
begin
  insert into public.profiles (id, name, email, phone, school)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)), new.email,
    new.raw_user_meta_data->>'phone', new.raw_user_meta_data->>'school');
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  if coalesce(new.raw_user_meta_data->>'admin_signup','') = 'true' then
    insert into public.admin_accounts(user_id, username, email, status)
    values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'username'),''), split_part(new.email,'@',1)),60), new.email, 'pending')
    on conflict do nothing;
  end if;
  return new;
end;
$function$;

-- Seed super admin
INSERT INTO public.admin_accounts(user_id, username, email, status, is_super, decided_at)
SELECT u.id, coalesce(p.name, 'Super Admin'), u.email, 'approved', true, now()
FROM auth.users u LEFT JOIN public.profiles p ON p.id = u.id
WHERE lower(u.email) = 'campuslinkafri@gmail.com'
ON CONFLICT (user_id) DO UPDATE SET is_super = true, status = 'approved';