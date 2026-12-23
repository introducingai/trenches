import { notFound } from "next/navigation";
import PreviewEditor from "./preview-editor";

export default function CollectionPreview() {
  if (process.env.PRESS05_EDITOR !== "1") notFound();
  return <PreviewEditor />;
}
