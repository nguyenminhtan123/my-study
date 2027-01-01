// Cloudflare Pages: counts a visit.
import { hit } from "../../api/hit.js";

export const onRequestPost = ({ request, env }) => hit(request, env);
