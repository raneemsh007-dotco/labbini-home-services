create type public.app_role as enum ('admin','user');
create type public.booking_status as enum ('pending','confirmed','completed','cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text not null default '',
  icon text not null default 'home',
  sort_order int not null default 0
);
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  description text not null default '',
  phone text not null default '',
  email text not null default '',
  city text not null default '',
  address text not null default '',
  rating numeric(2,1) not null default 4.5,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.services (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete cascade not null,
  name text not null,
  description text not null default '',
  price numeric(10,0) not null default 0,
  duration text not null default ''
);
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  company_id uuid references public.companies(id) on delete cascade not null,
  service_id uuid references public.services(id) on delete cascade not null,
  booking_date date not null,
  booking_time text not null,
  address text not null,
  notes text not null default '',
  status booking_status not null default 'pending',
  created_at timestamptz not null default now()
);

grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
grant select on public.categories, public.companies, public.services to anon;
grant select, insert, update, delete on public.categories, public.companies, public.services to authenticated;
grant all on public.categories, public.companies, public.services to service_role;
grant select, insert, update, delete on public.bookings to authenticated;
grant all on public.bookings to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.companies enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "own profile read" on public.profiles for select to authenticated using (auth.uid() = id or public.has_role(auth.uid(),'admin'));
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id);
create policy "own roles read" on public.user_roles for select to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(),'admin'));

create policy "public read categories" on public.categories for select to anon, authenticated using (true);
create policy "public read companies" on public.companies for select to anon, authenticated using (true);
create policy "public read services" on public.services for select to anon, authenticated using (true);
create policy "admin write categories" on public.categories for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin write companies" on public.companies for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin write services" on public.services for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create policy "bookings read" on public.bookings for select to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(),'admin'));
create policy "bookings insert own" on public.bookings for insert to authenticated with check (auth.uid() = user_id and status = 'pending');
create policy "bookings update" on public.bookings for update to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(),'admin'));
create policy "bookings delete admin" on public.bookings for delete to authenticated using (public.has_role(auth.uid(),'admin'));

-- customers may only cancel their own bookings
create or replace function public.guard_booking_update() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(),'admin') then
    if new.status <> 'cancelled' or new.user_id <> old.user_id or new.service_id <> old.service_id then
      raise exception 'not allowed';
    end if;
  end if;
  return new;
end $$;
create trigger bookings_guard before update on public.bookings for each row execute function public.guard_booking_update();

-- profile + role on signup. Phone 0900000000 becomes the demo admin.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare ph text := coalesce(new.raw_user_meta_data->>'phone','');
begin
  insert into public.profiles (id, full_name, phone) values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), ph);
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  if ph = '0900000000' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

insert into public.categories (slug,name,description,icon,sort_order) values
('cleaning','التنظيف','تنظيف شامل للمنازل والسجاد والواجهات','sparkles',1),
('electric','الكهرباء','تمديدات وإصلاح أعطال وتركيب إنارة','zap',2),
('maintenance','الصيانة العامة','سباكة ونجارة ودهان وإصلاحات منزلية','wrench',3),
('ac','التكييف والتبريد','تركيب وصيانة وتعبئة غاز المكيفات','snowflake',4);

insert into public.companies (category_id,name,description,phone,email,city,address,rating,featured)
select id,'لمسة نقاء','شركة متخصصة في تنظيف المنازل والمكاتب بأحدث المعدات ومواد تنظيف آمنة على العائلة.','0933 112 233','info@lamsa.sy','دمشق','المزة، شارع الجلاء',4.9,true from public.categories where slug='cleaning';
insert into public.companies (category_id,name,description,phone,email,city,address,rating,featured)
select id,'بريق البيت','فريق نسائي ورجالي لتنظيف الشقق والسجاد والكنب بالبخار.','0944 223 344','hello/bareeq.sy','حلب','الفرقان، جانب الحديقة',4.6,false from public.categories where slug='cleaning';
insert into public.companies (category_id,name,description,phone,email,city,address,rating,featured)
select id,'نور للكهرباء','فنيون معتمدون لإصلاح الأعطال الكهربائية وتركيب أنظمة الطاقة الشمسية والإنارة.','0955 334 455','contact@noor-elec.sy','دمشق','كفرسوسة، بناء النخيل',4.8,true from public.categories where slug='electric';
insert into public.companies (category_id,name,description,phone,email,city,address,rating,featured)
select id,'الأمان الكهربائي','خدمة طوارئ سريعة وتمديدات كاملة للشقق الجديدة.','0966 445 566','info@aman.sy','حمص','الإنشاءات، الشارع الرئيسي',4.5,false from public.categories where slug='electric';
insert into public.companies (category_id,name,description,phone,email,city,address,rating,featured)
select id,'بيتك بأمان','صيانة منزلية شاملة: سباكة، نجارة، دهان وإصلاح أبواب ونوافذ.','0977 556 677','care@baytak.sy','دمشق','باب توما، حارة الياسمين',4.7,true from public.categories where slug='maintenance';
insert into public.companies (category_id,name,description,phone,email,city,address,rating,featured)
select id,'نسمة للتكييف','تركيب وصيانة جميع أنواع المكيفات مع كفالة على العمل.','0988 667 788','service@nasma.sy','اللاذقية','الزراعة، مقابل الجامعة',4.8,true from public.categories where slug='ac';
insert into public.companies (category_id,name,description,phone,email,city,address,rating,featured)
select id,'برودة الشام','خبرة 15 عاماً في التبريد والتكييف المركزي والمنزلي.','0999 778 899','info@baroda.sy','دمشق','المالكي، شارع عبد المنعم رياض',4.6,false from public.categories where slug='ac';
update public.companies set email='hello@bareeq.sy' where name='بريق البيت';

insert into public.services (company_id,name,description,price,duration)
select c.id, s.n, s.d, s.p, s.t from public.companies c join (values
('لمسة نقاء','تنظيف شقة كامل','تنظيف جميع الغرف والمطبخ والحمامات',150000,'5 ساعات'),
('لمسة نقاء','تنظيف بعد الإكساء','إزالة الغبار وبقايا الدهان',250000,'يوم كامل'),
('لمسة نقاء','تنظيف زجاج وواجهات','تلميع النوافذ والواجهات الزجاجية',80000,'ساعتان'),
('بريق البيت','غسيل سجاد بالبخار','للمتر المربع الواحد',8000,'حسب المساحة'),
('بريق البيت','تنظيف كنب وفرش','تنظيف عميق وتعقيم',60000,'3 ساعات'),
('نور للكهرباء','إصلاح عطل كهربائي','كشف وإصلاح الأعطال المنزلية',40000,'ساعة'),
('نور للكهرباء','تركيب إنارة','تركيب ثريات وإنارة مخفية',70000,'ساعتان'),
('نور للكهرباء','تركيب منظومة طاقة شمسية','تركيب كامل مع الضبط',900000,'يومان'),
('الأمان الكهربائي','تمديدات شقة جديدة','تمديد كامل حسب المخطط',1200000,'4 أيام'),
('الأمان الكهربائي','خدمة طوارئ','زيارة عاجلة خلال ساعة',60000,'ساعة'),
('بيتك بأمان','إصلاح تسريب مياه','كشف وإصلاح التسريبات',50000,'ساعة ونصف'),
('بيتك بأمان','دهان غرفة','دهان غرفة بمساحة متوسطة',200000,'يوم'),
('بيتك بأمان','صيانة أبواب ونوافذ','ضبط وتبديل أقفال ومفصلات',35000,'ساعة'),
('نسمة للتكييف','تركيب مكيف سبليت','تركيب مع التمديدات',120000,'3 ساعات'),
('نسمة للتكييف','صيانة وتنظيف مكيف','تنظيف الفلاتر والوحدة الخارجية',45000,'ساعة'),
('نسمة للتكييف','تعبئة غاز','تعبئة وفحص التسريب',75000,'ساعة'),
('برودة الشام','صيانة تكييف مركزي','فحص دوري شامل',300000,'يوم'),
('برودة الشام','نقل مكيف','فك وإعادة تركيب',100000,'4 ساعات')
) as s(cn,n,d,p,t) on c.name = s.cn;