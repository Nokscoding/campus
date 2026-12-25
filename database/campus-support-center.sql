-- CAMPUS : centre d'assistance (discussion étudiant <-> équipe).
-- À exécuter une fois dans Supabase > SQL Editor. Peut être relancé sans risque.
begin;
create schema if not exists campus_private;

create table if not exists public.campus_support_threads(
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null unique references auth.users(id) on delete cascade,
 agent_id uuid references auth.users(id) on delete set null,
 status text not null default 'open' check (status in ('open','resolved')),
 last_body text not null default '',
 last_role text check (last_role in ('student','staff')),
 last_message_at timestamptz,
 student_unread integer not null default 0,
 staff_unread integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.campus_support_messages(
 id uuid primary key default gen_random_uuid(),
 thread_id uuid not null references public.campus_support_threads(id) on delete cascade,
 sender_id uuid references auth.users(id) on delete set null,
 sender_role text not null check (sender_role in ('student','staff')),
 body text not null default '' check (char_length(body)<=2000),
 attachments jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default clock_timestamp()
);
create table if not exists public.campus_support_presence(
 user_id uuid primary key references auth.users(id) on delete cascade,
 available boolean not null default true,
 last_seen timestamptz not null default now()
);
create index if not exists campus_support_messages_thread_idx on public.campus_support_messages(thread_id,created_at desc);
create index if not exists campus_support_threads_recent_idx on public.campus_support_threads(last_message_at desc);

-- Qui peut répondre : administrateur, opérations et agent, si le compte est actif.
create or replace function public.campus_support_is_staff() returns boolean
language sql stable security definer set search_path to '' as $$
 select exists(select 1 from public.campus_staff s where s.user_id=auth.uid() and s.active and s.role::text in ('admin','operations','agent'));
$$;
create or replace function public.campus_support_can_access(p_thread text) returns boolean
language sql stable security definer set search_path to '' as $$
 select auth.uid() is not null and exists(select 1 from public.campus_support_threads t
  where t.id::text=p_thread and (t.student_id=auth.uid() or public.campus_support_is_staff()));
$$;

alter table public.campus_support_threads enable row level security;
alter table public.campus_support_messages enable row level security;
alter table public.campus_support_presence enable row level security;
revoke all on public.campus_support_threads,public.campus_support_messages,public.campus_support_presence from public,anon,authenticated;
grant select on public.campus_support_threads,public.campus_support_messages to authenticated;
-- Lecture seulement : tous les envois passent par les fonctions contrôlées ci-dessous.
drop policy if exists campus_support_threads_read on public.campus_support_threads;
create policy campus_support_threads_read on public.campus_support_threads for select to authenticated
 using (student_id=(select auth.uid()) or (select public.campus_support_is_staff()));
drop policy if exists campus_support_messages_read on public.campus_support_messages;
create policy campus_support_messages_read on public.campus_support_messages for select to authenticated
 using ((select public.campus_support_is_staff()) or exists(select 1 from public.campus_support_threads t where t.id=thread_id and t.student_id=(select auth.uid())));

-- Une alerte qui échoue ne doit jamais empêcher un message de partir.
create or replace function campus_private.support_notify(p_user uuid,p_kind text,p_title text,p_body text) returns void
language plpgsql security definer set search_path to '' as $$
begin
 insert into public.campus_notifications(user_id,kind,title,body) values(p_user,p_kind,p_title,left(p_body,300));
exception when others then raise warning 'campus support notification: %',sqlerrm;
end$$;

create or replace function public.campus_support_open() returns uuid
language plpgsql security definer set search_path to '' as $$
declare v_id uuid;
begin
 if auth.uid() is null then raise exception 'Connecte-toi pour écrire à CAMPUS.'; end if;
 insert into public.campus_support_threads(student_id) values(auth.uid()) on conflict(student_id) do nothing;
 select id into v_id from public.campus_support_threads where student_id=auth.uid();
 return v_id;
end$$;

create or replace function public.campus_support_send(p_thread uuid,p_body text,p_attachments jsonb default '[]'::jsonb,p_as_staff boolean default false) returns uuid
language plpgsql security definer set search_path to '' as $$
declare t public.campus_support_threads%rowtype; v_body text:=trim(coalesce(p_body,'')); v_files jsonb:=coalesce(p_attachments,'[]'::jsonb);
 v_preview text; v_name text; v_id uuid; v_staff uuid;
begin
 if auth.uid() is null then raise exception 'Connecte-toi pour écrire à CAMPUS.'; end if;
 select * into t from public.campus_support_threads where id=p_thread for update;
 if not found then raise exception 'Discussion introuvable.'; end if;
 if p_as_staff then
  if not public.campus_support_is_staff() then raise exception 'Accès réservé à l''équipe CAMPUS.'; end if;
 elsif t.student_id<>auth.uid() then raise exception 'Discussion introuvable.'; end if;
 if char_length(v_body)>2000 then raise exception 'Message trop long (2 000 caractères maximum).'; end if;
 if jsonb_typeof(v_files)<>'array' or jsonb_array_length(v_files)>6 then raise exception '6 fichiers maximum par message.'; end if;
 if v_body='' and jsonb_array_length(v_files)=0 then raise exception 'Écris un message ou ajoute un fichier.'; end if;
 if exists(select 1 from jsonb_array_elements(v_files) f where jsonb_typeof(f)<>'object'
   or coalesce(f->>'path','') !~ ('^'||t.id::text||'/[0-9a-f-]{36}\.[a-z0-9]{2,4}$')
   or char_length(coalesce(f->>'name',''))>160 or char_length(coalesce(f->>'type',''))>80) then raise exception 'Fichier non valide.'; end if;
 if not p_as_staff and (select count(*) from public.campus_support_messages m where m.thread_id=t.id and m.sender_id=auth.uid() and m.created_at>now()-interval '1 minute')>=20 then
  raise exception 'Tu envoies beaucoup de messages. Patiente une minute.'; end if;

 insert into public.campus_support_messages(thread_id,sender_id,sender_role,body,attachments)
 values(t.id,auth.uid(),case when p_as_staff then 'staff' else 'student' end,v_body,
  (select coalesce(jsonb_agg(jsonb_build_object('path',f->>'path','name',f->>'name','type',f->>'type')),'[]'::jsonb) from jsonb_array_elements(v_files) f))
 returning id into v_id;
 v_preview:=case when v_body<>'' then left(v_body,140) else 'Fichier envoyé' end;
 select nullif(trim(display_name),'') into v_name from public.campus_profiles where user_id=auth.uid();

 if p_as_staff then
  update public.campus_support_threads set last_body=v_preview,last_role='staff',last_message_at=clock_timestamp(),status='open',
   agent_id=coalesce(agent_id,auth.uid()),student_unread=student_unread+1,staff_unread=0 where id=t.id;
  -- Une seule alerte tant que l'étudiant n'a pas ouvert la discussion.
  if t.student_unread=0 then perform campus_private.support_notify(t.student_id,'support_reply',coalesce(v_name,'CAMPUS')||' t''a répondu',v_preview); end if;
 else
  update public.campus_support_threads set last_body=v_preview,last_role='student',last_message_at=clock_timestamp(),status='open',
   staff_unread=staff_unread+1,student_unread=0 where id=t.id;
  if t.staff_unread=0 then
   for v_staff in select s.user_id from public.campus_staff s where s.active and s.role::text in ('admin','operations','agent') and s.user_id<>auth.uid()
     and (t.agent_id is null or t.status='resolved' or s.user_id=t.agent_id
      or not exists(select 1 from public.campus_staff a where a.user_id=t.agent_id and a.active and a.role::text in ('admin','operations','agent')))
   loop perform campus_private.support_notify(v_staff,'support_message','Assistance : '||coalesce(v_name,'un étudiant'),v_preview); end loop;
  end if;
 end if;
 return v_id;
end$$;

create or replace function public.campus_support_read(p_thread uuid,p_as_staff boolean default false) returns void
language plpgsql security definer set search_path to '' as $$
begin
 if p_as_staff then
  if not public.campus_support_is_staff() then raise exception 'Accès réservé à l''équipe CAMPUS.'; end if;
  update public.campus_support_threads set staff_unread=0 where id=p_thread and staff_unread>0;
 else
  update public.campus_support_threads set student_unread=0 where id=p_thread and student_id=auth.uid() and student_unread>0;
 end if;
end$$;

create or replace function public.campus_support_update(p_thread uuid,p_status text default null,p_take boolean default false) returns void
language plpgsql security definer set search_path to '' as $$
begin
 if not public.campus_support_is_staff() then raise exception 'Accès réservé à l''équipe CAMPUS.'; end if;
 if p_status is not null and p_status not in ('open','resolved') then raise exception 'Statut non valide.'; end if;
 update public.campus_support_threads set status=coalesce(p_status,status),
  staff_unread=case when p_status='resolved' then 0 else staff_unread end,
  agent_id=case when p_take then auth.uid() else agent_id end where id=p_thread;
 if not found then raise exception 'Discussion introuvable.'; end if;
end$$;

create or replace function public.campus_support_heartbeat(p_available boolean) returns void
language plpgsql security definer set search_path to '' as $$
begin
 if not public.campus_support_is_staff() then raise exception 'Accès réservé à l''équipe CAMPUS.'; end if;
 insert into public.campus_support_presence(user_id,available,last_seen) values(auth.uid(),p_available,now())
 on conflict(user_id) do update set available=excluded.available,last_seen=excluded.last_seen;
end$$;

-- Le public voit seulement si l'équipe est en ligne ; un étudiant connecté voit aussi qui répond.
create or replace function public.campus_support_status() returns jsonb
language sql stable security definer set search_path to '' as $$
 with live as (
  select p.user_id,pr.display_name,pr.avatar_choice,pr.avatar_path,pr.avatar_updated_at
  from public.campus_support_presence p
  join public.campus_staff s on s.user_id=p.user_id and s.active and s.role::text in ('admin','operations','agent')
  left join public.campus_profiles pr on pr.user_id=p.user_id
  where p.available and p.last_seen>now()-interval '150 seconds' order by p.last_seen desc limit 3)
 select jsonb_build_object('online',exists(select 1 from live),
  'agents',case when auth.uid() is null then '[]'::jsonb else coalesce((select jsonb_agg(to_jsonb(live)) from live),'[]'::jsonb) end);
$$;
create or replace function public.campus_support_people(p_thread uuid)
returns table(user_id uuid,display_name text,avatar_choice text,avatar_path text,avatar_updated_at timestamptz)
language sql stable security definer set search_path to '' as $$
 select p.user_id,p.display_name::text,p.avatar_choice::text,p.avatar_path::text,p.avatar_updated_at::timestamptz from public.campus_profiles p
 where public.campus_support_can_access(p_thread::text) and p.user_id in (
  select m.sender_id from public.campus_support_messages m where m.thread_id=p_thread and m.sender_role='staff'
  union select t.agent_id from public.campus_support_threads t where t.id=p_thread);
$$;

do $$
declare f text;
begin
 foreach f in array array['campus_support_is_staff()','campus_support_can_access(text)','campus_support_open()','campus_support_send(uuid,text,jsonb,boolean)','campus_support_read(uuid,boolean)','campus_support_update(uuid,text,boolean)','campus_support_heartbeat(boolean)','campus_support_status()','campus_support_people(uuid)'] loop
  execute 'revoke all on function public.'||f||' from public,anon';
  execute 'grant execute on function public.'||f||' to authenticated';
 end loop;
end$$;
grant execute on function public.campus_support_status() to anon;
revoke all on function campus_private.support_notify(uuid,text,text,text) from public,anon,authenticated;

-- Autorise les deux nouveaux types d'alerte si la table limite les types acceptés.
do $$
declare c record; v_expr text;
begin
 for c in select conname,pg_get_expr(conbin,conrelid) as expr from pg_constraint
  where conrelid='public.campus_notifications'::regclass and contype='c' and pg_get_expr(conbin,conrelid) ~* '\ykind\y' loop
  if c.expr like '%support_reply%' or c.expr not like '%listing_%' then continue; end if;
  v_expr:='('||c.expr||') or kind::text in (''support_message'',''support_reply'')';
  execute format('alter table public.campus_notifications drop constraint %I',c.conname);
  execute format('alter table public.campus_notifications add constraint %I check (%s)',c.conname,v_expr);
 end loop;
end$$;

-- Fichiers privés : visibles uniquement par l'étudiant concerné et l'équipe.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('campus-support-media','campus-support-media',false,26214400,array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime','video/3gpp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists campus_support_media_read on storage.objects;
create policy campus_support_media_read on storage.objects for select to authenticated
 using (bucket_id='campus-support-media' and public.campus_support_can_access(split_part(name,'/',1)));
drop policy if exists campus_support_media_add on storage.objects;
create policy campus_support_media_add on storage.objects for insert to authenticated
 with check (bucket_id='campus-support-media' and public.campus_support_can_access(split_part(name,'/',1)));

-- Arrivée des messages en direct.
do $$
declare t text;
begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime' and not puballtables) then
  foreach t in array array['campus_support_threads','campus_support_messages'] loop
   if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
    execute 'alter publication supabase_realtime add table public.'||t; end if;
  end loop;
 end if;
end$$;
commit;
notify pgrst,'reload schema';
