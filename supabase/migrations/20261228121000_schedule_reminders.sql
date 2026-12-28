-- Calls the reminder function every 5 minutes.
select cron.schedule(
  'send-reminders',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://sqyuifxqrbnzwnsjbpgo.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select cron_secret from private.push_settings)
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  )
  $$
);
