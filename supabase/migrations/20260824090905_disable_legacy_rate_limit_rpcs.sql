-- The production application uses the service-role-only *_server RPCs.
-- Some older deployments had legacy RPCs while clean migration replays do not.
-- Keep this migration safe in both histories: revoke/grant only when the legacy
-- function actually exists. Existing production migration history is unchanged.

DO $migration$
BEGIN
  IF to_regprocedure('public.consume_generation_rate_limit(uuid,uuid,text,integer,integer,boolean)') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.consume_generation_rate_limit(
      uuid, uuid, text, integer, integer, boolean
    ) FROM public, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.consume_generation_rate_limit(
      uuid, uuid, text, integer, integer, boolean
    ) TO service_role;
  END IF;

  IF to_regprocedure('public.release_generation_rate_limit(uuid,uuid,text)') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.release_generation_rate_limit(
      uuid, uuid, text
    ) FROM public, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.release_generation_rate_limit(
      uuid, uuid, text
    ) TO service_role;
  END IF;
END;
$migration$;
