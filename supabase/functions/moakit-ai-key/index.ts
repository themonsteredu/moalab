// Retired at the owner's request. Do not read or share moalab secrets.
Deno.serve(() => new Response(JSON.stringify({error:'integration_removed'}), {
  status:410,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},
}));
