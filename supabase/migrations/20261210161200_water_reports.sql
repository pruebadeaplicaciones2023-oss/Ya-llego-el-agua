create schema water_private;
create table water_private.reports (
 sector text not null check(sector in ('tarqui','esteros','manta','eloyalfaro','sanmateo','demo')),
 device uuid not null, has_water boolean not null, recorded_at timestamptz not null default now(),
 primary key(sector,device)
);
alter table water_private.reports enable row level security;
create index reports_recency on water_private.reports(sector,recorded_at desc);
create function water_private.report(p_sector text,p_device uuid,p_has_water boolean) returns boolean language sql security definer set search_path='' as $$
  with written as (
    insert into water_private.reports(sector,device,has_water) values (p_sector,p_device,p_has_water)
    on conflict(sector,device) do update set has_water=excluded.has_water,recorded_at=now()
    where water_private.reports.recorded_at < now()-interval '20 seconds'
    returning 1
  ) select exists(select 1 from written);
$$;
create function water_private.status(p_sector text) returns jsonb language sql security definer stable set search_path='' as $$
 select jsonb_build_object(
 'with_water',count(*) filter(where has_water),
 'without_water',count(*) filter(where not has_water),
 'updated_at',max(recorded_at),
 'timeline',coalesce((select jsonb_agg(jsonb_build_object('water',t.has_water,'at',t.recorded_at) order by t.recorded_at desc) from (select has_water,recorded_at from water_private.reports where sector=p_sector and recorded_at>now()-interval '2 hours' order by recorded_at desc limit 6) t),'[]'::jsonb))
 from water_private.reports where sector=p_sector and recorded_at>now()-interval '2 hours';
$$;
create function public.water_report(p_sector text,p_device uuid,p_has_water boolean) returns boolean language sql security invoker set search_path='' as $$select water_private.report(p_sector,p_device,p_has_water)$$;
create function public.water_status(p_sector text) returns jsonb language sql stable security invoker set search_path='' as $$select water_private.status(p_sector)$$;
revoke all on all functions in schema water_private from public;
revoke all on function public.water_report(text,uuid,boolean), public.water_status(text) from public;
grant usage on schema water_private to anon, authenticated;
grant execute on function water_private.report(text,uuid,boolean),water_private.status(text),public.water_report(text,uuid,boolean),public.water_status(text) to anon,authenticated;
