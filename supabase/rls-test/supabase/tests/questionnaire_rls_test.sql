begin;
select plan(19);

insert into public.trips (id, owner_id, co_organizer_id, star_user_id)
values (
 '10000000-0000-0000-0000-000000000001',
 '20000000-0000-0000-0000-000000000001',
 '20000000-0000-0000-0000-000000000002',
 '20000000-0000-0000-0000-000000000005'
);
insert into public.trip_participants (id, trip_id, user_id, email, status) values
 ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000003','participant-a@example.test','accepte'),
 ('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000004','participant-b@example.test','accepte'),
 ('30000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000005','star@example.test','accepte');
insert into public.trip_participant_preferences (trip_id,user_id,free_text) values
 ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000003','answer-a'),
 ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000004','answer-b'),
 ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000005','answer-star');
insert into public.trip_star_preferences (id,trip_id,user_id,filled_by) values
 ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000001');

set local role anon;
select is((select count(*)::int from public.trip_participant_preferences),0,'anon cannot read participant questionnaire answers');
select is((select count(*)::int from public.trip_star_preferences),0,'anon cannot read Star questionnaire answers');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-000000000003","email":"participant-a@example.test","role":"authenticated"}',true);
select is((select count(*)::int from public.trip_participant_preferences),1,'participant sees exactly their own answer');
select is((select count(*)::int from public.trip_participant_preferences where user_id='20000000-0000-0000-0000-000000000004'),0,'participant cannot read another participant answer');
select is((select count(*)::int from public.trip_star_preferences),0,'ordinary participant cannot read Star questionnaire');
select lives_ok($$update public.trip_participant_preferences set free_text='answer-a-updated' where user_id='20000000-0000-0000-0000-000000000003'$$,'participant can update their own answer');
select lives_ok($$update public.trip_participant_preferences set free_text='tampered' where user_id='20000000-0000-0000-0000-000000000004'$$,'update of another participant answer is filtered');
select lives_ok($$delete from public.trip_participant_preferences where user_id='20000000-0000-0000-0000-000000000004'$$,'delete of another participant answer is filtered');
select throws_ok($$insert into public.trip_participant_preferences (trip_id,user_id,free_text) values ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000006','forged')$$,'42501',null,'participant cannot insert an answer for another user');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-000000000001","email":"owner@example.test","role":"authenticated"}',true);
select is((select count(*)::int from public.trip_participant_preferences),3,'owner can read all participant answers');
select is((select count(*)::int from public.trip_star_preferences),1,'owner can read Star questionnaire');
select is((select free_text from public.trip_participant_preferences where user_id='20000000-0000-0000-0000-000000000004'),'answer-b','participant could not alter another answer');
select is((select count(*)::int from public.trip_participant_preferences where user_id='20000000-0000-0000-0000-000000000004'),1,'participant could not delete another answer');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-000000000002","email":"coorganizer@example.test","role":"authenticated"}',true);
select is((select count(*)::int from public.trip_participant_preferences),3,'co-organizer can read all participant answers');
select is((select count(*)::int from public.trip_star_preferences),1,'co-organizer can read Star questionnaire');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000005',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-000000000005","email":"star@example.test","role":"authenticated"}',true);
select is((select count(*)::int from public.trip_participant_preferences),1,'Star can read only their own participant answer');
select is((select count(*)::int from public.trip_star_preferences),1,'designated Star can read their Star questionnaire');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-000000000006","email":"outsider@example.test","role":"authenticated"}',true);
select is((select count(*)::int from public.trip_participant_preferences),0,'non-member cannot read participant answers');
select is((select count(*)::int from public.trip_star_preferences),0,'non-member cannot read Star questionnaire');

select * from finish();
rollback;
