import Image from "next/image";
export function BrandMark() {
  return <Image src="/icon.svg" width={40} height={40} alt="" aria-hidden="true" unoptimized />;
}
export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "flex items-center" : "flex items-center"}>
      <Image
        src="/nucleo-logo.svg"
        width={compact ? 42 : 154}
        height={compact ? 42 : 44}
        alt="Núcleo"
        priority
        className={compact ? "h-10 w-10 object-contain" : "h-11 w-[154px] object-contain object-left"}
      />
    </div>
  );
}
