import Editor from "./Editor";
import { useDraft } from "./draft";
import { createPath } from "./paths";
import { Header } from "./ui";

/** A new card, all of it. */
const CreatePage = ({ templateId }: { templateId: string }) => {
  const { draft, change, finish } = useDraft(templateId);
  if (!draft) return <Header />;
  return (
    <>
      <Header>
        <span className="note">Tự lưu nháp</span>
      </Header>
      <Editor
        form={draft.form}
        card={draft.card}
        action="Tạo thiệp"
        onChange={(form, card) => {
          change(form, card);
          if (form.templateId !== draft.form.templateId) history.replaceState(null, "", createPath(form.templateId));
        }}
        onDone={finish}
      />
    </>
  );
};

export default CreatePage;
