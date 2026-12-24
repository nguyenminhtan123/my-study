import { useEffect, useRef, useState } from "react";

import Editor from "./Editor";
import { filled, newForm } from "./form";
import { visit } from "../track";
import { Draft, clearDraft, loadDraft, rememberCard, saveDraft } from "./store";
import { Header, go } from "./ui";

/** A new card. Everything typed is kept on this device until the card is online. */
const CreatePage = ({ templateId }: { templateId: string }) => {
  const [draft, setDraft] = useState<Draft | null>(null);
  const done = useRef(false);

  useEffect(() => {
    loadDraft().then((d) =>
      // coming from the gallery with a draft in progress: same card, new template
      setDraft(d ? { ...d, form: { ...d.form, templateId } } : { form: newForm(templateId) }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!draft || done.current) return undefined;
    const t = window.setTimeout(() => saveDraft(draft), 400);
    return () => window.clearTimeout(t);
  }, [draft]);

  if (!draft) return <Header />;
  return (
    <>
      <Header>
        <span className="note">Tự lưu nháp</span>
      </Header>
      <Editor
        form={draft.form}
        card={draft.card}
        action="Tạo link thiệp"
        onChange={(form, card) => {
          setDraft((d) => ({ form, card: card ?? d?.card }));
          if (form.templateId !== draft.form.templateId) history.replaceState(null, "", `/?mau=${form.templateId}`);
        }}
        onDone={async (form, card) => {
          done.current = true;
          const { groom, bride } = filled(form);
          rememberCard({ ...card, names: `${groom} & ${bride}` });
          await clearDraft();
          visit(`/tao-xong/${form.templateId}`);
          go(`/?sua=${card.code}#${card.key}`, true);
        }}
      />
    </>
  );
};

export default CreatePage;
