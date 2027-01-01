// The visit counter of the wedding site, used as it is (Cloudflare Pages).
import { hit } from "../../../web/api/hit.js";

export const onRequestPost = ({ request, env }) => hit(request, env);
