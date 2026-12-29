import Image from "next/image";
import mark from "@/app/icon.svg";
export function BrandMark() {
  return <Image src={mark} width={40} height={40} alt="Núcleo" unoptimized />;
}
export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark />
      {!compact && (
        <strong aria-hidden className="text-xl tracking-[.05em]">
          NÚCLEO
        </strong>
      )}
    </div>
  );
}
