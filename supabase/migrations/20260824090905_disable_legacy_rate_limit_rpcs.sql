-- The production application uses the service-role-only *_server RPCs.
-- Some older deployments contain the legacy RPCs while a clean migration replay
-- does not. Revoke them only when present so both histories replay safely.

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
