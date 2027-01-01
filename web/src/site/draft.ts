import { managePath } from "./paths";
import { useEffect, useRef, useState } from "react";

import { explain } from "../api";
import { visit } from "../track";
import { Form, filled, newForm } from "./form";
import { publish } from "./publish";
import { CardKey, Draft, clearDraft, loadDraft, rememberCard, saveDraft } from "./store";
import { go } from "./ui";

/**
 * The card being written, kept on this device until it is online. The home page, the quick look and the editor all
 * work on this one. A template only looked at is not a draft: it is kept from the first name, photo or other change.
 */
export const useDraft = (templateId?: string) => {
  const [draft, setDraft] = useState<Draft | null>(null);
  const unsaved = useRef<Draft | null>(null);
  const touched = useRef(false);
  const timer = useRef(0);

  const save = () => {
    window.clearTimeout(timer.current);
    const d = unsaved.current;
    unsaved.current = null;
    return d && saveDraft(d);
  };
  useEffect(() => {
    loadDraft().then((d) => {
      touched.current = !!d;
      // coming from the gallery with a draft in progress: same card, new template
      setDraft(d ? { ...d, form: { ...d.form, templateId: templateId ?? d.form.templateId } } : { form: newForm(templateId ?? "t01") });
    });
    return () => void save();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = (form: Form, card?: CardKey) =>
    setDraft((d) => {
      if (!d) return d; // not read yet
      const next = { form, card: card ?? d.card };
      if (card || Object.keys(form).some((k) => k !== "templateId" && form[k as keyof Form] !== d.form[k as keyof Form])) touched.current = true;
      if (touched.current) {
        unsaved.current = next;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(save, 400);
      }
      return next;
    });

  /** The card is online: the draft has done its work. */
  const finish = async (form: Form, card: CardKey) => {
    window.clearTimeout(timer.current);
    unsaved.current = null;
    const { groom, bride } = filled(form);
    rememberCard({ ...card, names: `${groom} & ${bride}`, mark: "moi" });
    await clearDraft();
    visit(`/tao-xong/${form.templateId}`);
    go(managePath(card), true);
  };
  return { draft, change, save, finish };
};

/** Puts the form online, telling how far it is. */
export const usePublish = (
  form: Form,
  card: CardKey | undefined,
  onChange: (form: Form, card?: CardKey) => void,
  onDone: (form: Form, card: CardKey) => void,
) => {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const submit = async () => {
    setError("");
    setBusy("Đang tạo thiệp…");
    let now = form;
    try {
      const saved = await publish(form, card, (f, c, label) => {
        now = f;
        onChange(f, c);
        setBusy(label);
      });
      onDone(now, saved);
    } catch (e) {
      setError(explain(e));
      setBusy("");
    }
  };
  return { busy, error, setError, submit };
};
