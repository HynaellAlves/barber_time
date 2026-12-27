import { Bricolage_Grotesque } from "next/font/google";
import AgendarForm from "./AgendarForm";
import PublicPageBackground, {
  PUBLIC_PAGE_GRADIENT_CLASS,
} from "@/app/components/PublicPageBackground";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "600", "800"],
});

export default function AgendarPage() {
  return (
    <div
      className={`${bricolage.className} relative flex flex-1 items-center justify-center overflow-hidden px-6 py-10 ${PUBLIC_PAGE_GRADIENT_CLASS}`}
    >
      <PublicPageBackground densidade="esparsa" className="sm:hidden" />
      <PublicPageBackground densidade="normal" className="hidden sm:block" />

      <AgendarForm />
    </div>
  );
}
