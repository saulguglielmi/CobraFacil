import { receive } from "./handler.ts";
Deno.serve((req) => receive(req, (key) => Deno.env.get(key)));
