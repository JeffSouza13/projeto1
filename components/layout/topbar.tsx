export function Topbar({ userName }: { userName: string }) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-[#e7eaf0] bg-white px-5 sm:px-8 lg:px-10">
      <div className="flex items-center gap-3 text-sm text-[#728092]"><span className="text-[#a0aab8]">Workspace</span><span>/</span><span className="font-medium text-[#17202a]">Visão geral</span></div>
      <div className="flex items-center gap-3"><a href="/profile" className="hidden text-xs font-medium text-[#536174] sm:block">{userName}</a><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dcefeb] text-xs font-semibold text-[#22766c]">{userName.slice(0, 2).toUpperCase()}</div></div>
    </header>
  );
}
