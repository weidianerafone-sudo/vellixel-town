import { notFound } from "next/navigation";
import SpriteSheetLoader from "../../../ui/SpriteSheetLoader";

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <SpriteSheetLoader />;
}
