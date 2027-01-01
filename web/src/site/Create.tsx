import Editor from "./Editor";
import { useDraft } from "./draft";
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
        action="Tạo link thiệp"
        onChange={(form, card) => {
          change(form, card);
          if (form.templateId !== draft.form.templateId) history.replaceState(null, "", `/?mau=${form.templateId}`);
        }}
        onDone={finish}
      />
    </>
  );
};

export default CreatePage;
