-- =====================================================================
-- TIS — Timiryov Intellectual School · схема базы данных
-- Запускать целиком в Supabase → SQL Editor → New query → Run.
-- Повторный запуск безопасен (создаёт только недостающее).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Профили ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  role text not null default 'student' check (role in ('student','teacher','admin')),
  track text check (track in ('adult','teen','ielts','sat')),
  goal text,
  level text,
  timezone text default 'Asia/Almaty',
  teacher_id uuid references public.profiles(id) on delete set null,
  course_id uuid,
  bio text,
  onboarded boolean not null default false,
  streak int not null default 0,
  last_active date,
  points int not null default 0,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_teacher() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('teacher','admin'));
$$;

-- новый пользователь → профиль
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ученик не может сам себе поменять роль, учителя или баллы
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('tis.trusted', true), '') <> '1' and auth.uid() is not null and not is_admin() then
    new.role := old.role;
    new.teacher_id := case when old.teacher_id is null then new.teacher_id else old.teacher_id end;
    new.points := old.points;
    new.streak := old.streak;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile();

-- ---------- Курсы и контент ----------
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  track text not null,
  level text not null,
  description text,
  sort int not null default 0
);

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  idx int not null,
  title text not null,
  unique (course_id, idx)
);

create table if not exists public.lesson_content (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  idx int not null,
  seq int not null,             -- сквозной номер урока в курсе
  title text not null,
  subtitle text,
  steps jsonb not null default '[]',
  homework jsonb not null default '[]',
  words jsonb not null default '[]',
  unique (unit_id, idx)
);

alter table public.profiles
  drop constraint if exists profiles_course_fk;
alter table public.profiles
  add constraint profiles_course_fk foreign key (course_id) references public.courses(id) on delete set null;

-- ---------- Расписание и уроки ----------
create table if not exists public.slots (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  starts_at timestamptz not null,
  duration int not null default 50,
  is_booked boolean not null default false,
  unique (teacher_id, starts_at)
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  slot_id uuid references public.slots(id) on delete set null,
  content_id uuid references public.lesson_content(id) on delete set null,
  starts_at timestamptz not null,
  duration int not null default 50,
  status text not null default 'scheduled'
    check (status in ('scheduled','done','cancelled','late_cancel','missed')),
  state jsonb not null default '{}',
  points int not null default 0,
  max_points int not null default 0,
  notes text,
  report text,
  rating int check (rating between 1 and 5),
  created_at timestamptz not null default now()
);
create index if not exists lessons_student_idx on public.lessons(student_id, starts_at);
create index if not exists lessons_teacher_idx on public.lessons(teacher_id, starts_at);

-- ---------- Домашка ----------
create table if not exists public.homework (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  title text not null,
  subtitle text,
  steps jsonb not null default '[]',
  state jsonb not null default '{}',
  points int not null default 0,
  max_points int not null default 0,
  status text not null default 'assigned' check (status in ('assigned','done')),
  due_at timestamptz,
  completed_at timestamptz,
  teacher_comment text,
  created_at timestamptz not null default now()
);

-- ---------- Слова ----------
create table if not exists public.words (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  word text not null,
  translation text not null,
  example text,
  stage int not null default 0,
  due_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (student_id, word)
);

-- ---------- Деньги ----------
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  lessons int not null,
  price int not null,
  currency text not null default 'RUB',
  badge text,
  sort int not null default 0,
  active boolean not null default true
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  package_id uuid references public.packages(id),
  lessons int not null,
  amount int not null,
  currency text not null,
  status text not null default 'pending' check (status in ('pending','paid','cancelled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- журнал движения уроков: баланс = сумма delta
create table if not exists public.ledger (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  delta int not null,
  reason text not null,
  lesson_id uuid references public.lessons(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  created_by uuid,
  created_at timestamptz not null default now()
);

-- ---------- Клубы ----------
create table if not exists public.clubs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  level text,
  starts_at timestamptz not null,
  seats int not null default 6,
  host_id uuid references public.profiles(id) on delete set null,
  meeting_room text
);
create table if not exists public.club_members (
  club_id uuid references public.clubs(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (club_id, student_id)
);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.units enable row level security;
alter table public.lesson_content enable row level security;
alter table public.slots enable row level security;
alter table public.lessons enable row level security;
alter table public.homework enable row level security;
alter table public.words enable row level security;
alter table public.packages enable row level security;
alter table public.orders enable row level security;
alter table public.ledger enable row level security;
alter table public.clubs enable row level security;
alter table public.club_members enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- profiles
create policy "profiles read" on public.profiles for select using (
  id = auth.uid() or is_admin()
  or teacher_id = auth.uid()                                   -- учитель видит своих учеников
  or role in ('teacher','admin')                               -- все видят карточки учителей
  or exists (select 1 from lessons l where l.teacher_id = auth.uid() and l.student_id = profiles.id)
);
create policy "profiles update own" on public.profiles for update using (id = auth.uid() or is_admin());

-- контент: читать могут все вошедшие, менять — админ
create policy "courses read" on public.courses for select using (auth.uid() is not null);
create policy "courses admin" on public.courses for all using (is_admin()) with check (is_admin());
create policy "units read" on public.units for select using (auth.uid() is not null);
create policy "units admin" on public.units for all using (is_admin()) with check (is_admin());
create policy "content read" on public.lesson_content for select using (auth.uid() is not null);
create policy "content admin" on public.lesson_content for all using (is_admin()) with check (is_admin());

-- slots
create policy "slots read" on public.slots for select using (auth.uid() is not null);
create policy "slots teacher write" on public.slots for all
  using (teacher_id = auth.uid() or is_admin()) with check (teacher_id = auth.uid() or is_admin());

-- lessons: менять напрямую может только учитель/админ, ученик — через функции
create policy "lessons read" on public.lessons for select
  using (student_id = auth.uid() or teacher_id = auth.uid() or is_admin());
create policy "lessons teacher update" on public.lessons for update
  using (teacher_id = auth.uid() or is_admin());

-- homework
create policy "hw read" on public.homework for select using (
  student_id = auth.uid() or is_admin()
  or exists (select 1 from lessons l where l.id = homework.lesson_id and l.teacher_id = auth.uid())
);
create policy "hw teacher update" on public.homework for update using (
  is_admin() or exists (select 1 from lessons l where l.id = homework.lesson_id and l.teacher_id = auth.uid())
);

-- words
create policy "words own" on public.words for all
  using (student_id = auth.uid()) with check (student_id = auth.uid());

-- packages
create policy "packages read" on public.packages for select using (true);
create policy "packages admin" on public.packages for all using (is_admin()) with check (is_admin());

-- orders
create policy "orders read" on public.orders for select using (student_id = auth.uid() or is_admin());
create policy "orders create" on public.orders for insert with check (student_id = auth.uid() and status = 'pending');
create policy "orders admin" on public.orders for update using (is_admin());

-- ledger
create policy "ledger read" on public.ledger for select using (student_id = auth.uid() or is_admin());

-- clubs
create policy "clubs read" on public.clubs for select using (auth.uid() is not null);
create policy "clubs admin" on public.clubs for all using (is_teacher()) with check (is_teacher());
create policy "members read" on public.club_members for select using (auth.uid() is not null);
create policy "members join" on public.club_members for insert with check (student_id = auth.uid());
create policy "members leave" on public.club_members for delete using (student_id = auth.uid() or is_admin());

-- =====================================================================
-- Функции бизнес-логики (вызываются из приложения через rpc)
-- =====================================================================

-- баланс: оплачено минус списано
create or replace function public.balance_of(uid uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(delta), 0)::int from ledger where student_id = uid;
$$;

-- сколько уроков можно забронировать: баланс минус уже запланированные
create or replace function public.my_wallet() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'balance', balance_of(auth.uid()),
    'scheduled', (select count(*) from lessons where student_id = auth.uid() and status = 'scheduled')
  );
$$;

-- следующий урок курса для ученика
create or replace function public.next_content(uid uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select lc.id from lesson_content lc
  join units u on u.id = lc.unit_id
  join profiles p on p.course_id = u.course_id and p.id = uid
  where lc.seq > coalesce((
    select max(lc2.seq) from lessons l join lesson_content lc2 on lc2.id = l.content_id
    where l.student_id = uid and l.status in ('scheduled','done','late_cancel','missed')
  ), 0)
  order by lc.seq limit 1;
$$;

-- бронирование слота
create or replace function public.book_slot(p_slot uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare s slots; bal int; sched int; lid uuid; me profiles;
begin
  perform set_config('tis.trusted', '1', true);
  select * into me from profiles where id = auth.uid();
  if me.id is null then raise exception 'Нужно войти в аккаунт'; end if;
  select * into s from slots where id = p_slot for update;
  if s.id is null then raise exception 'Слот не найден'; end if;
  if s.is_booked then raise exception 'Это время уже занято'; end if;
  if s.starts_at < now() + interval '1 hour' then raise exception 'Записаться можно не позже чем за час до начала'; end if;
  bal := balance_of(me.id);
  select count(*) into sched from lessons where student_id = me.id and status = 'scheduled';
  if bal - sched <= 0 then raise exception 'На балансе нет свободных уроков. Пополните кошелёк'; end if;

  update slots set is_booked = true where id = s.id;
  insert into lessons (student_id, teacher_id, slot_id, content_id, starts_at, duration)
  values (me.id, s.teacher_id, s.id, next_content(me.id), s.starts_at, s.duration)
  returning id into lid;
  if me.teacher_id is null then
    update profiles set teacher_id = s.teacher_id where id = me.id;
  end if;
  return lid;
end $$;

-- отмена: позже чем за 8 часов — бесплатно, иначе урок списывается
create or replace function public.cancel_lesson(p_lesson uuid) returns text
language plpgsql security definer set search_path = public as $$
declare l lessons;
begin
  select * into l from lessons where id = p_lesson for update;
  if l.id is null or (l.student_id <> auth.uid() and l.teacher_id <> auth.uid() and not is_admin()) then
    raise exception 'Урок не найден';
  end if;
  if l.status <> 'scheduled' then raise exception 'Этот урок уже нельзя отменить'; end if;
  update slots set is_booked = false where id = l.slot_id;
  if l.teacher_id = auth.uid() or is_admin() or l.starts_at - now() >= interval '8 hours' then
    update lessons set status = 'cancelled' where id = l.id;
    return 'cancelled';
  else
    update lessons set status = 'late_cancel' where id = l.id;
    insert into ledger (student_id, delta, reason, lesson_id, created_by)
    values (l.student_id, -1, 'Поздняя отмена урока', l.id, auth.uid());
    return 'late_cancel';
  end if;
end $$;

-- ученик сохраняет ход урока (ответы, баллы, заметки)
create or replace function public.save_lesson_state(p_lesson uuid, p_state jsonb, p_points int, p_max int)
returns void language plpgsql security definer set search_path = public as $$
begin
  update lessons set state = p_state, points = greatest(0, p_points), max_points = greatest(0, p_max)
  where id = p_lesson and (student_id = auth.uid() or teacher_id = auth.uid());
end $$;

-- учитель завершает урок: списание, домашка, слова, баллы
create or replace function public.complete_lesson(p_lesson uuid, p_status text, p_report text, p_rating int)
returns void language plpgsql security definer set search_path = public as $$
declare l lessons; c lesson_content; w jsonb;
begin
  perform set_config('tis.trusted', '1', true);
  select * into l from lessons where id = p_lesson for update;
  if l.id is null or (l.teacher_id <> auth.uid() and not is_admin()) then raise exception 'Нет доступа'; end if;
  if l.status <> 'scheduled' then raise exception 'Урок уже закрыт'; end if;
  if p_status not in ('done','missed') then raise exception 'Неверный статус'; end if;

  update lessons set status = p_status, report = p_report, rating = p_rating where id = l.id;
  insert into ledger (student_id, delta, reason, lesson_id, created_by)
  values (l.student_id, -1, case when p_status = 'done' then 'Урок проведён' else 'Неявка на урок' end, l.id, auth.uid());

  if p_status = 'done' then
    update profiles set points = points + l.points + 10 where id = l.student_id;
    select * into c from lesson_content where id = l.content_id;
    if c.id is not null then
      if jsonb_array_length(c.homework) > 0 then
        insert into homework (student_id, lesson_id, title, subtitle, steps, due_at)
        values (l.student_id, l.id, 'Домашка: ' || c.title, c.subtitle, c.homework, now() + interval '3 days');
      end if;
      for w in select * from jsonb_array_elements(c.words) loop
        insert into words (student_id, word, translation, example)
        values (l.student_id, w->>'word', w->>'translation', w->>'example')
        on conflict (student_id, word) do nothing;
      end loop;
    end if;
  end if;
end $$;

-- ученик сдаёт домашку
create or replace function public.submit_homework(p_hw uuid, p_state jsonb, p_points int, p_max int, p_done boolean)
returns void language plpgsql security definer set search_path = public as $$
declare h homework;
begin
  perform set_config('tis.trusted', '1', true);
  select * into h from homework where id = p_hw and student_id = auth.uid() for update;
  if h.id is null then raise exception 'Домашка не найдена'; end if;
  update homework set state = p_state, points = p_points, max_points = p_max,
    status = case when p_done then 'done' else status end,
    completed_at = case when p_done and h.status <> 'done' then now() else completed_at end
  where id = h.id;
  if p_done and h.status <> 'done' then
    update profiles set points = points + p_points where id = auth.uid();
  end if;
end $$;

-- отметка активности → серия дней
create or replace function public.touch_activity() returns int
language plpgsql security definer set search_path = public as $$
declare p profiles; today date := (now() at time zone coalesce((select timezone from profiles where id = auth.uid()), 'UTC'))::date;
begin
  perform set_config('tis.trusted', '1', true);
  select * into p from profiles where id = auth.uid() for update;
  if p.id is null then return 0; end if;
  if p.last_active = today then return p.streak; end if;
  update profiles set
    streak = case when p.last_active = today - 1 then p.streak + 1 else 1 end,
    last_active = today
  where id = p.id;
  return case when p.last_active = today - 1 then p.streak + 1 else 1 end;
end $$;

-- админ: подтвердить оплату заказа
create or replace function public.mark_order_paid(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  if not is_admin() then raise exception 'Только для администратора'; end if;
  select * into o from orders where id = p_order for update;
  if o.status = 'paid' then return; end if;
  update orders set status = 'paid', paid_at = now() where id = o.id;
  insert into ledger (student_id, delta, reason, order_id, created_by)
  values (o.student_id, o.lessons, 'Оплата пакета: ' || o.lessons || ' уроков', o.id, auth.uid());
end $$;

-- админ: ручное начисление/списание
create or replace function public.adjust_balance(p_student uuid, p_delta int, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Только для администратора'; end if;
  insert into ledger (student_id, delta, reason, created_by) values (p_student, p_delta, p_reason, auth.uid());
end $$;

-- Realtime для синхронизации класса
do $$ begin
  begin execute 'alter publication supabase_realtime add table public.lessons'; exception when others then null; end;
end $$;

-- =====================================================================
-- ВЕРСИЯ 2 · чат, уведомления, office hours, родители, промокоды,
-- рефералы, пробный урок, профили B1+, оценки, Telegram
-- (весь файл можно запускать повторно)
-- =====================================================================

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('student','teacher','admin','parent'));
alter table public.profiles add column if not exists specialization text;
alter table public.profiles add column if not exists video_url text;
alter table public.profiles add column if not exists profile_course_id uuid references public.courses(id) on delete set null;
alter table public.profiles add column if not exists streak_freezes int not null default 2;
alter table public.profiles add column if not exists referral_code text unique default lower(substr(md5(gen_random_uuid()::text), 1, 8));
alter table public.profiles add column if not exists referred_by uuid references public.profiles(id) on delete set null;
alter table public.profiles add column if not exists invite_code text unique default upper(substr(md5(gen_random_uuid()::text), 1, 6));
alter table public.profiles add column if not exists telegram_chat_id bigint;
alter table public.profiles add column if not exists telegram_code text unique default lower(substr(md5(gen_random_uuid()::text), 1, 10));
alter table public.profiles add column if not exists trial_granted boolean not null default false;
update public.profiles set referral_code = lower(substr(md5(gen_random_uuid()::text), 1, 8)) where referral_code is null;
update public.profiles set invite_code = upper(substr(md5(gen_random_uuid()::text), 1, 6)) where invite_code is null;
update public.profiles set telegram_code = lower(substr(md5(gen_random_uuid()::text), 1, 10)) where telegram_code is null;

alter table public.courses add column if not exists kind text not null default 'main';
alter table public.courses add column if not exists min_level text;

alter table public.lessons add column if not exists kind text not null default 'main';
alter table public.lessons add column if not exists mistakes jsonb not null default '[]';
alter table public.lessons add column if not exists student_rating int;
alter table public.lessons add column if not exists student_comment text;
alter table public.lessons add column if not exists reminded_24 boolean not null default false;
alter table public.lessons add column if not exists reminded_1 boolean not null default false;

alter table public.homework add column if not exists grade text;           -- оценка учителя (A+..F), перекрывает автооценку
alter table public.homework add column if not exists reviewed boolean not null default false;

alter table public.orders add column if not exists promo_code text;
alter table public.orders add column if not exists discount int not null default 0;

-- новый пользователь: профиль + реферальная ссылка (?ref=код)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare ref uuid;
begin
  select id into ref from profiles where referral_code = nullif(new.raw_user_meta_data->>'ref', '');
  insert into profiles (id, full_name, email, referred_by, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email, ref,
          case when new.raw_user_meta_data->>'account' = 'parent' then 'parent' else 'student' end)
  on conflict (id) do nothing;
  return new;
end $$;

-- ---------- Чат ----------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(body) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists messages_pair_idx on public.messages(sender_id, recipient_id, created_at);
create index if not exists messages_recipient_idx on public.messages(recipient_id, read_at);

-- ---------- Уведомления ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  sent_tg boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

create or replace function public.notify(uid uuid, k text, t text, b text, l text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, kind, title, body, link) values (uid, k, t, b, l);
$$;

-- ---------- Office hours ----------
create table if not exists public.office_hours (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Office hours',
  note text,
  starts_at timestamptz not null,
  duration int not null default 60 check (duration between 15 and 240),
  slot_minutes int not null default 15 check (slot_minutes in (10, 15, 20, 30)),
  created_at timestamptz not null default now()
);
create table if not exists public.office_hour_bookings (
  id uuid primary key default gen_random_uuid(),
  office_hour_id uuid not null references public.office_hours(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  starts_at timestamptz not null,
  topic text,
  created_at timestamptz not null default now(),
  unique (office_hour_id, starts_at)
);

-- ---------- Родители ----------
create table if not exists public.parent_links (
  parent_id uuid references public.profiles(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent_id, student_id)
);
create or replace function public.is_parent_of(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from parent_links where parent_id = auth.uid() and student_id = uid);
$$;

-- ---------- Промокоды ----------
create table if not exists public.promo_codes (
  code text primary key,
  percent int not null check (percent between 1 and 100),
  active boolean not null default true,
  max_uses int,
  used int not null default 0,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- RLS v2 ----------
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.office_hours enable row level security;
alter table public.office_hour_bookings enable row level security;
alter table public.parent_links enable row level security;
alter table public.promo_codes enable row level security;

drop policy if exists "msg read" on public.messages;
drop policy if exists "msg send" on public.messages;
drop policy if exists "msg mark read" on public.messages;
create policy "msg read" on public.messages for select using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy "msg send" on public.messages for insert with check (
  sender_id = auth.uid() and (
    is_teacher()                                                     -- учитель/админ пишет кому угодно из своих
    or exists (select 1 from profiles p where p.id = recipient_id and p.role in ('teacher','admin'))
  )
);
create policy "msg mark read" on public.messages for update using (recipient_id = auth.uid());

drop policy if exists "notif own" on public.notifications;
create policy "notif own" on public.notifications for select using (user_id = auth.uid());
drop policy if exists "notif read mark" on public.notifications;
create policy "notif read mark" on public.notifications for update using (user_id = auth.uid());

drop policy if exists "oh read" on public.office_hours;
drop policy if exists "oh write" on public.office_hours;
create policy "oh read" on public.office_hours for select using (auth.uid() is not null);
create policy "oh write" on public.office_hours for all using (host_id = auth.uid() or is_admin()) with check ((host_id = auth.uid() and is_teacher()) or is_admin());

drop policy if exists "ohb read" on public.office_hour_bookings;
drop policy if exists "ohb cancel" on public.office_hour_bookings;
create policy "ohb read" on public.office_hour_bookings for select using (
  student_id = auth.uid() or is_admin()
  or exists (select 1 from office_hours o where o.id = office_hour_id and o.host_id = auth.uid())
  or auth.uid() is not null    -- занятость слотов видна всем (без имён — имена берутся из profiles по RLS)
);
create policy "ohb cancel" on public.office_hour_bookings for delete using (student_id = auth.uid() or is_admin());

drop policy if exists "pl read" on public.parent_links;
create policy "pl read" on public.parent_links for select using (parent_id = auth.uid() or student_id = auth.uid() or is_admin());

drop policy if exists "promo admin" on public.promo_codes;
create policy "promo admin" on public.promo_codes for all using (is_admin()) with check (is_admin());

-- родитель видит данные своего ребёнка
drop policy if exists "profiles parent read" on public.profiles;
create policy "profiles parent read" on public.profiles for select using (is_parent_of(id) or exists (select 1 from parent_links pl where pl.student_id = auth.uid() and pl.parent_id = profiles.id));
drop policy if exists "profiles oh host read" on public.profiles;
create policy "profiles oh host read" on public.profiles for select using (exists (select 1 from office_hour_bookings b join office_hours o on o.id = b.office_hour_id where b.student_id = profiles.id and o.host_id = auth.uid()));
drop policy if exists "profiles chat read" on public.profiles;
create policy "profiles chat read" on public.profiles for select using (exists (select 1 from messages m where (m.sender_id = profiles.id and m.recipient_id = auth.uid()) or (m.recipient_id = profiles.id and m.sender_id = auth.uid())));
drop policy if exists "lessons parent read" on public.lessons;
create policy "lessons parent read" on public.lessons for select using (is_parent_of(student_id));
drop policy if exists "hw parent read" on public.homework;
create policy "hw parent read" on public.homework for select using (is_parent_of(student_id));
drop policy if exists "ledger parent read" on public.ledger;
create policy "ledger parent read" on public.ledger for select using (is_parent_of(student_id));
drop policy if exists "orders parent read" on public.orders;
create policy "orders parent read" on public.orders for select using (is_parent_of(student_id));
drop policy if exists "orders parent create" on public.orders;
create policy "orders parent create" on public.orders for insert with check (is_parent_of(student_id) and status = 'pending');
-- родитель и ученик видят карточки учеников, с которыми есть общие клубы? нет — только учителей (уже есть)

-- ---------- Функции v2 ----------

-- пробный урок: один раз после анкеты
create or replace function public.grant_trial() returns boolean
language plpgsql security definer set search_path = public as $$
declare p profiles;
begin
  perform set_config('tis.trusted', '1', true);
  select * into p from profiles where id = auth.uid() for update;
  if p.id is null or p.role <> 'student' or p.trial_granted then return false; end if;
  update profiles set trial_granted = true where id = p.id;
  insert into ledger (student_id, delta, reason, created_by) values (p.id, 1, 'Пробный урок в подарок', p.id);
  perform notify(p.id, 'trial', 'Пробный урок в подарок', 'Выберите время и познакомьтесь с преподавателем', '/schedule');
  return true;
end $$;

-- следующий урок курса (основной или профильный)
drop function if exists public.next_content(uuid);
create or replace function public.next_content(uid uuid, p_kind text default 'main') returns uuid
language sql stable security definer set search_path = public as $$
  with c as (select case when p_kind = 'profile' then profile_course_id else course_id end as cid from profiles where id = uid)
  select lc.id from lesson_content lc join units u on u.id = lc.unit_id join c on u.course_id = c.cid
  where lc.seq > coalesce((
    select max(lc2.seq) from lessons l join lesson_content lc2 on lc2.id = l.content_id join units u2 on u2.id = lc2.unit_id
    where l.student_id = uid and u2.course_id = (select cid from c) and l.status in ('scheduled','done','late_cancel','missed')
  ), 0)
  order by lc.seq limit 1;
$$;

-- запись: можно сразу на несколько недель вперёд (то же время у того же учителя)
drop function if exists public.book_slot(uuid);
create or replace function public.book_slot(p_slot uuid, p_kind text default 'main', p_weeks int default 1) returns int
language plpgsql security definer set search_path = public as $$
declare s slots; s2 slots; me profiles; bal int; sched int; booked int := 0; w int; lid uuid;
begin
  perform set_config('tis.trusted', '1', true);
  select * into me from profiles where id = auth.uid();
  if me.id is null or me.role <> 'student' then raise exception 'Записаться может только ученик'; end if;
  if p_kind not in ('main','profile') then p_kind := 'main'; end if;
  if p_kind = 'profile' and me.profile_course_id is null then raise exception 'Сначала выберите профиль в настройках'; end if;
  select * into s from slots where id = p_slot for update;
  if s.id is null then raise exception 'Слот не найден'; end if;
  if s.is_booked then raise exception 'Это время уже занято'; end if;
  if s.starts_at < now() + interval '1 hour' then raise exception 'Записаться можно не позже чем за час до начала'; end if;
  for w in 0 .. greatest(1, least(p_weeks, 12)) - 1 loop
    if w = 0 then s2 := s;
    else
      select * into s2 from slots where teacher_id = s.teacher_id and starts_at = s.starts_at + (w || ' weeks')::interval and not is_booked for update;
      if s2.id is null then continue; end if;
    end if;
    bal := balance_of(me.id);
    select count(*) into sched from lessons where student_id = me.id and status = 'scheduled';
    if bal - sched <= 0 then
      if booked = 0 then raise exception 'На балансе нет свободных уроков. Пополните кошелёк'; end if;
      exit;
    end if;
    update slots set is_booked = true where id = s2.id;
    insert into lessons (student_id, teacher_id, slot_id, content_id, starts_at, duration, kind)
    values (me.id, s2.teacher_id, s2.id, next_content(me.id, p_kind), s2.starts_at, s2.duration, p_kind)
    returning id into lid;
    booked := booked + 1;
  end loop;
  if me.teacher_id is null then update profiles set teacher_id = s.teacher_id where id = me.id; end if;
  perform notify(s.teacher_id, 'booking', 'Новая запись: ' || me.full_name,
    booked || ' урок(а), первый — ' || to_char(s.starts_at at time zone 'UTC', 'DD.MM HH24:MI') || ' UTC', '/teacher');
  return booked;
end $$;

-- перенос урока на другой слот (правило 8 часов)
create or replace function public.reschedule_lesson(p_lesson uuid, p_slot uuid) returns void
language plpgsql security definer set search_path = public as $$
declare l lessons; s slots;
begin
  select * into l from lessons where id = p_lesson and student_id = auth.uid() for update;
  if l.id is null or l.status <> 'scheduled' then raise exception 'Урок нельзя перенести'; end if;
  if l.starts_at - now() < interval '8 hours' then raise exception 'Перенести можно не позже чем за 8 часов до начала'; end if;
  select * into s from slots where id = p_slot for update;
  if s.id is null or s.is_booked or s.starts_at < now() + interval '1 hour' then raise exception 'Это время недоступно'; end if;
  update slots set is_booked = false where id = l.slot_id;
  update slots set is_booked = true where id = s.id;
  update lessons set slot_id = s.id, starts_at = s.starts_at, duration = s.duration, teacher_id = s.teacher_id, reminded_24 = false, reminded_1 = false where id = l.id;
  perform notify(s.teacher_id, 'reschedule', 'Урок перенесён', 'Новое время: ' || to_char(s.starts_at at time zone 'UTC', 'DD.MM HH24:MI') || ' UTC', '/teacher');
end $$;

-- выбор или смена преподавателя
create or replace function public.choose_teacher(p_teacher uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('tis.trusted', '1', true);
  if not exists (select 1 from profiles where id = p_teacher and role in ('teacher','admin')) then raise exception 'Преподаватель не найден'; end if;
  update profiles set teacher_id = p_teacher where id = auth.uid() and role = 'student';
end $$;

-- выбор профиля (с уровня B1)
create or replace function public.choose_profile(p_course uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me profiles; c courses;
begin
  select * into me from profiles where id = auth.uid();
  select * into c from courses where id = p_course and kind = 'profile';
  if c.id is null then raise exception 'Профиль не найден'; end if;
  if coalesce(me.level, 'A1') < coalesce(c.min_level, 'A1') then raise exception 'Этот профиль открывается с уровня %', c.min_level; end if;
  update profiles set profile_course_id = c.id where id = me.id;
end $$;

-- ученик оценивает урок
create or replace function public.rate_lesson(p_lesson uuid, p_rating int, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_rating not between 1 and 5 then raise exception 'Оценка от 1 до 5'; end if;
  update lessons set student_rating = p_rating, student_comment = left(p_comment, 1000)
  where id = p_lesson and student_id = auth.uid() and status = 'done';
end $$;

-- завершение урока v2: + ошибки урока, уведомления
drop function if exists public.complete_lesson(uuid, text, text, int);
create or replace function public.complete_lesson(p_lesson uuid, p_status text, p_report text, p_rating int, p_mistakes jsonb default '[]')
returns void language plpgsql security definer set search_path = public as $$
declare l lessons; c lesson_content; w jsonb;
begin
  perform set_config('tis.trusted', '1', true);
  select * into l from lessons where id = p_lesson for update;
  if l.id is null or (l.teacher_id <> auth.uid() and not is_admin()) then raise exception 'Нет доступа'; end if;
  if l.status <> 'scheduled' then raise exception 'Урок уже закрыт'; end if;
  if p_status not in ('done','missed') then raise exception 'Неверный статус'; end if;
  update lessons set status = p_status, report = p_report, rating = p_rating, mistakes = coalesce(p_mistakes, '[]') where id = l.id;
  insert into ledger (student_id, delta, reason, lesson_id, created_by)
  values (l.student_id, -1, case when p_status = 'done' then 'Урок проведён' else 'Неявка на урок' end, l.id, auth.uid());
  if p_status = 'done' then
    update profiles set points = points + l.points + 10 where id = l.student_id;
    select * into c from lesson_content where id = l.content_id;
    if c.id is not null then
      if jsonb_array_length(c.homework) > 0 then
        insert into homework (student_id, lesson_id, title, subtitle, steps, due_at)
        values (l.student_id, l.id, 'Домашка: ' || c.title, c.subtitle, c.homework, now() + interval '3 days');
      end if;
      for w in select * from jsonb_array_elements(c.words) loop
        insert into words (student_id, word, translation, example) values (l.student_id, w->>'word', w->>'translation', w->>'example')
        on conflict (student_id, word) do nothing;
      end loop;
    end if;
    perform notify(l.student_id, 'report', 'Отчёт об уроке готов', 'Посмотрите ошибки урока и новую домашку', '/lessons/' || l.id);
  else
    perform notify(l.student_id, 'missed', 'Урок отмечен как пропущенный', 'Урок списан с баланса', '/schedule');
  end if;
end $$;

-- серия дней с заморозкой: пропуск одного дня тратит заморозку
create or replace function public.touch_activity() returns int
language plpgsql security definer set search_path = public as $$
declare p profiles; today date; s int;
begin
  perform set_config('tis.trusted', '1', true);
  select * into p from profiles where id = auth.uid() for update;
  if p.id is null then return 0; end if;
  today := (now() at time zone coalesce(p.timezone, 'UTC'))::date;
  if p.last_active = today then return p.streak; end if;
  if p.last_active = today - 1 then s := p.streak + 1;
  elsif p.last_active = today - 2 and p.streak_freezes > 0 then
    s := p.streak + 1;
    update profiles set streak_freezes = streak_freezes - 1 where id = p.id;
  else s := 1;
  end if;
  update profiles set streak = s, last_active = today,
    streak_freezes = case when extract(day from today) = 1 then 2 else streak_freezes end
  where id = p.id;
  return s;
end $$;

-- запись в office hours: не больше 2 встреч в неделю на ученика
create or replace function public.book_office_hour(p_oh uuid, p_start timestamptz, p_topic text) returns uuid
language plpgsql security definer set search_path = public as $$
declare o office_hours; me profiles; bid uuid; n int;
begin
  select * into me from profiles where id = auth.uid();
  if me.id is null then raise exception 'Нужно войти'; end if;
  select * into o from office_hours where office_hours.id = p_oh;
  if o.id is null then raise exception 'Окно не найдено'; end if;
  if p_start < o.starts_at or p_start + (o.slot_minutes || ' minutes')::interval > o.starts_at + (o.duration || ' minutes')::interval
     or extract(epoch from (p_start - o.starts_at))::int % (o.slot_minutes * 60) <> 0 then raise exception 'Неверное время'; end if;
  if p_start < now() then raise exception 'Это время уже прошло'; end if;
  select count(*) into n from office_hour_bookings where student_id = me.id and created_at > now() - interval '7 days';
  if n >= 2 then raise exception 'Можно записаться не больше 2 раз в неделю'; end if;
  insert into office_hour_bookings (office_hour_id, student_id, starts_at, topic) values (o.id, me.id, p_start, left(p_topic, 300))
  returning office_hour_bookings.id into bid;
  perform notify(o.host_id, 'office', 'Запись на office hours: ' || me.full_name, coalesce(p_topic, ''), '/teacher/office-hours');
  return bid;
exception when unique_violation then raise exception 'Это время уже занято';
end $$;

-- родитель привязывает ребёнка по коду из профиля ученика
create or replace function public.link_child(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare me profiles; ch profiles;
begin
  select * into me from profiles where id = auth.uid();
  if me.role <> 'parent' then raise exception 'Только для аккаунта родителя'; end if;
  select * into ch from profiles where invite_code = upper(trim(p_code)) and role = 'student';
  if ch.id is null then raise exception 'Код не найден. Проверьте код в профиле ученика'; end if;
  insert into parent_links (parent_id, student_id) values (me.id, ch.id) on conflict do nothing;
  perform notify(ch.id, 'parent', 'Родитель подключён', me.full_name || ' теперь видит ваше расписание и оценки', '/profile');
  return ch.full_name;
end $$;

-- проверка промокода (скидка в процентах)
create or replace function public.check_promo(p_code text) returns int
language sql stable security definer set search_path = public as $$
  select percent from promo_codes where code = upper(trim(p_code)) and active
    and (max_uses is null or used < max_uses) and (expires_at is null or expires_at > now());
$$;

-- создание заказа с промокодом (ученик или родитель за ребёнка)
create or replace function public.create_order(p_package uuid, p_promo text default null, p_student uuid default null) returns json
language plpgsql security definer set search_path = public as $$
declare pk packages; pct int; sid uuid; amt int; oid uuid; me profiles;
begin
  select * into me from profiles where id = auth.uid();
  sid := coalesce(p_student, auth.uid());
  if sid <> auth.uid() and not is_parent_of(sid) then raise exception 'Нет доступа'; end if;
  select * into pk from packages where id = p_package and active;
  if pk.id is null then raise exception 'Пакет не найден'; end if;
  pct := coalesce(check_promo(p_promo), 0);
  if p_promo is not null and length(trim(p_promo)) > 0 and pct = 0 then raise exception 'Промокод недействителен'; end if;
  amt := round(pk.price * (100 - pct) / 100.0);
  insert into orders (student_id, package_id, lessons, amount, currency, promo_code, discount)
  values (sid, pk.id, pk.lessons, amt, pk.currency, nullif(upper(trim(p_promo)), ''), pk.price - amt) returning id into oid;
  if pct > 0 then update promo_codes set used = used + 1 where code = upper(trim(p_promo)); end if;
  insert into notifications (user_id, kind, title, body, link)
  select id, 'order', 'Новая заявка на оплату', (select full_name from profiles where id = sid) || ': ' || pk.lessons || ' уроков, ' || amt || ' ' || pk.currency, '/admin/orders'
  from profiles where role = 'admin';
  return json_build_object('id', oid, 'amount', amt, 'currency', pk.currency, 'lessons', pk.lessons, 'title', pk.title);
end $$;

-- оплата: уведомление ученику + реферальный бонус (по 1 уроку обоим после первой оплаты приглашённого)
create or replace function public.on_order_paid() returns trigger
language plpgsql security definer set search_path = public as $$
declare st profiles;
begin
  if new.status = 'paid' and old.status <> 'paid' then
    perform notify(new.student_id, 'paid', 'Оплата получена', new.lessons || ' уроков уже на балансе', '/schedule');
    select * into st from profiles where id = new.student_id;
    if st.referred_by is not null and not exists (select 1 from orders where student_id = new.student_id and status = 'paid' and id <> new.id) then
      insert into ledger (student_id, delta, reason, order_id) values (new.student_id, 1, 'Бонус за регистрацию по приглашению', new.id);
      insert into ledger (student_id, delta, reason, order_id) values (st.referred_by, 1, 'Бонус: друг оплатил обучение', new.id);
      perform notify(st.referred_by, 'referral', 'Вам +1 урок', st.full_name || ' оплатил обучение по вашему приглашению', '/wallet');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists orders_paid on public.orders;
create trigger orders_paid after update on public.orders for each row execute function public.on_order_paid();

-- уведомления о новых сообщениях и домашке
create or replace function public.on_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, kind, title, body, link)
  select new.recipient_id, 'message', 'Сообщение от ' || full_name, left(new.body, 140), '/chat?with=' || new.sender_id from profiles where id = new.sender_id;
  return new;
end $$;
drop trigger if exists messages_notify on public.messages;
create trigger messages_notify after insert on public.messages for each row execute function public.on_message();

create or replace function public.on_homework() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform notify(new.student_id, 'homework', 'Новая домашка', new.title, '/homework/' || new.id);
  return new;
end $$;
drop trigger if exists homework_notify on public.homework;
create trigger homework_notify after insert on public.homework for each row execute function public.on_homework();

-- учитель оценивает домашку (буквенная оценка + комментарий)
create or replace function public.grade_homework(p_hw uuid, p_grade text, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
declare h homework;
begin
  select * into h from homework where id = p_hw;
  if h.id is null or not (is_admin() or exists (select 1 from lessons l where l.id = h.lesson_id and l.teacher_id = auth.uid())) then raise exception 'Нет доступа'; end if;
  if p_grade is not null and p_grade not in ('A+','A','A-','B+','B','B-','C+','C','C-','D+','D','D-','F') then raise exception 'Неверная оценка'; end if;
  update homework set grade = p_grade, teacher_comment = left(p_comment, 1000), reviewed = true where id = h.id;
  perform notify(h.student_id, 'grade', 'Домашка проверена' || coalesce(': ' || p_grade, ''), coalesce(p_comment, ''), '/homework/' || h.id);
end $$;

-- голосовые ответы: приватное хранилище (папка = id ученика)
do $$ begin
  insert into storage.buckets (id, name, public) values ('answers', 'answers', false) on conflict (id) do nothing;
  execute 'drop policy if exists "answers own upload" on storage.objects';
  execute 'drop policy if exists "answers read" on storage.objects';
  execute $p$create policy "answers own upload" on storage.objects for insert to authenticated with check (bucket_id = 'answers' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
  execute $p$create policy "answers read" on storage.objects for select to authenticated using (bucket_id = 'answers' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_teacher()))$p$;
exception when others then raise notice 'storage недоступен: %', sqlerrm;
end $$;

do $$ begin
  begin execute 'alter publication supabase_realtime add table public.messages'; exception when others then null; end;
  begin execute 'alter publication supabase_realtime add table public.notifications'; exception when others then null; end;
end $$;

-- =====================================================================
-- V3: конструктор уроков (библиотека преподавателя) и назначение материалов
-- =====================================================================
alter table public.lesson_content alter column unit_id drop not null;
alter table public.lesson_content alter column seq set default 0;
alter table public.lesson_content alter column idx set default 0;
alter table public.lesson_content add column if not exists owner_id uuid references public.profiles(id) on delete cascade;
alter table public.lesson_content add column if not exists level text;
alter table public.lesson_content add column if not exists tags text[] not null default '{}';
alter table public.lesson_content add column if not exists cover text not null default 'violet';
alter table public.lesson_content add column if not exists ai_generated boolean not null default false;
alter table public.lesson_content add column if not exists updated_at timestamptz not null default now();
alter table public.lesson_content add column if not exists created_at timestamptz not null default now();
create index if not exists lesson_content_owner on public.lesson_content(owner_id);

alter table public.homework add column if not exists teacher_id uuid references public.profiles(id) on delete set null;
alter table public.homework add column if not exists content_id uuid references public.lesson_content(id) on delete set null;

-- преподаватель управляет только своими уроками из библиотеки; курсы школы — админ
drop policy if exists "content owner insert" on public.lesson_content;
create policy "content owner insert" on public.lesson_content for insert
  with check (is_teacher() and owner_id = auth.uid() and unit_id is null);
drop policy if exists "content owner update" on public.lesson_content;
create policy "content owner update" on public.lesson_content for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid() and unit_id is null);
drop policy if exists "content owner delete" on public.lesson_content;
create policy "content owner delete" on public.lesson_content for delete using (owner_id = auth.uid());

create or replace function public.touch_content() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists lesson_content_touch on public.lesson_content;
create trigger lesson_content_touch before update on public.lesson_content for each row execute function public.touch_content();

drop policy if exists "hw assigned teacher read" on public.homework;
create policy "hw assigned teacher read" on public.homework for select using (teacher_id = auth.uid());
drop policy if exists "hw assigned teacher update" on public.homework;
create policy "hw assigned teacher update" on public.homework for update using (teacher_id = auth.uid());

-- поставить материал из библиотеки на запланированный урок
create or replace function public.set_lesson_content(p_lesson uuid, p_content uuid) returns void
language plpgsql security definer set search_path = public as $$
declare l lessons; c lesson_content;
begin
  select * into l from lessons where id = p_lesson;
  if l.id is null or not (is_admin() or l.teacher_id = auth.uid()) then raise exception 'Нет доступа'; end if;
  if l.status <> 'scheduled' then raise exception 'Материал можно сменить только у запланированного урока'; end if;
  select * into c from lesson_content where id = p_content;
  if c.id is null or not (c.unit_id is not null or c.owner_id = auth.uid() or is_admin()) then raise exception 'Урок не найден'; end if;
  update lessons set content_id = c.id, state = '{}'::jsonb where id = l.id;
  perform notify(l.student_id, 'lesson', 'Материал урока обновлён', c.title, '/class/' || l.id);
end $$;

-- задать урок из библиотеки как домашку своему ученику
create or replace function public.assign_homework(p_student uuid, p_content uuid, p_days int default 3) returns uuid
language plpgsql security definer set search_path = public as $$
declare c lesson_content; hid uuid; st jsonb;
begin
  if not (is_admin() or exists (select 1 from profiles where id = p_student and teacher_id = auth.uid())
          or exists (select 1 from lessons where student_id = p_student and teacher_id = auth.uid())) then
    raise exception 'Это не ваш ученик';
  end if;
  select * into c from lesson_content where id = p_content;
  if c.id is null or not (c.unit_id is not null or c.owner_id = auth.uid() or is_admin()) then raise exception 'Урок не найден'; end if;
  st := case when jsonb_array_length(c.homework) > 0 then c.homework else c.steps end;
  if jsonb_array_length(st) = 0 then raise exception 'В уроке нет заданий'; end if;
  insert into homework (student_id, teacher_id, content_id, title, subtitle, steps, due_at)
  values (p_student, auth.uid(), c.id, c.title, c.subtitle, st, now() + make_interval(days => greatest(1, least(coalesce(p_days, 3), 30))))
  returning id into hid;
  return hid;
end $$;

-- оценивать может и учитель, задавший домашку напрямую
create or replace function public.grade_homework(p_hw uuid, p_grade text, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
declare h homework;
begin
  select * into h from homework where id = p_hw;
  if h.id is null or not (is_admin() or h.teacher_id = auth.uid() or exists (select 1 from lessons l where l.id = h.lesson_id and l.teacher_id = auth.uid())) then raise exception 'Нет доступа'; end if;
  if p_grade is not null and p_grade not in ('A+','A','A-','B+','B','B-','C+','C','C-','D+','D','D-','F') then raise exception 'Неверная оценка'; end if;
  update homework set grade = p_grade, teacher_comment = left(p_comment, 1000), reviewed = true where id = h.id;
  perform notify(h.student_id, 'grade', 'Домашка проверена' || coalesce(': ' || p_grade, ''), coalesce(p_comment, ''), '/homework/' || h.id);
end $$;

grant execute on function public.set_lesson_content(uuid, uuid) to authenticated;
grant execute on function public.assign_homework(uuid, uuid, int) to authenticated;
