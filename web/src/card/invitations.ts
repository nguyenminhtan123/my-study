// What the templates import as "@/core/invitations" on this site: same form, but the answer goes to the
// free card's own list (see vite.config.ts).
import { RsvpInput } from "../../../my-wed/src/core/invitations";
import { rpc } from "../api";

export { mergeInvitationData } from "../../../my-wed/src/core/invitations";

export const submitRsvp = (code: string, r: RsvpInput) =>
  rpc<boolean>("free_rsvp", {
    p_code: code,
    p_guest_name: r.guestName.trim().slice(0, 80),
    p_attending: r.attending,
    p_party_size: r.partySize,
    p_side: r.side,
    p_message: r.message.trim().slice(0, 1000),
    p_consent: r.consent,
  });
