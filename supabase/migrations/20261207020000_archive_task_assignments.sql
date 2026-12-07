-- Keep historical roles and tasks readable and prevent stale browser tabs creating assignments.
revoke insert,update,delete,truncate on
  moalab.departments,moalab.duty_groups,moalab.duties,moalab.duty_helpers,
  moalab.tasks,moalab.task_templates,moalab.task_template_items,
  moalab.collab_requests,moalab.collab_comments
  from public,anon,authenticated;
