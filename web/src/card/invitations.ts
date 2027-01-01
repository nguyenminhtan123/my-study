// What the templates import as "@/core/invitations" on this site: same form, but the answer goes to
// whichever list the card belongs to (see vite.config.ts).
import { RsvpInput } from "../../../my-wed/src/core/invitations";
import { rpc } from "../api";

export { mergeInvitationData } from "../../../my-wed/src/core/invitations";

export const submitRsvp = async (code: string, r: RsvpInput) => {
  const answer = {
    p_code: code,
    p_guest_name: r.guestName.trim().slice(0, 80),
    p_attending: r.attending,
    p_party_size: r.partySize,
    p_side: r.side,
    p_message: r.message.trim().slice(0, 1000),
    p_consent: r.consent,
  };
  // false: not a free card; the shop's cards keep their answers in a list of their own
  return (await rpc<boolean>("free_rsvp", answer)) || rpc<boolean>("submit_rsvp", answer);
};
