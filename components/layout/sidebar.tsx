const navigation = [
  ["Visão geral", "⌂"],
  ["Clientes", "◇"],
  ["Financeiro", "▣"],
  ["Agendamentos", "□"],
];

export function Sidebar({ isAdmin = false }: { isAdmin?: boolean }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-[#e7eaf0] bg-white lg:block">
      <div className="flex h-full flex-col px-5 py-6">
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22766c] text-sm font-bold text-white">N</div>
          <span className="text-lg font-semibold tracking-tight text-[#17202a]">Núcleo</span>
        </div>
        <div className="mt-12 flex-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#a0aab8]">Workspace</p>
          <nav className="mt-4 space-y-1" aria-label="Navegação principal">
            {navigation.map(([label, icon], index) => (
              <a key={label} href="#" className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${index === 0 ? "bg-[#eef5f4] text-[#22766c]" : "text-[#728092] hover:bg-[#f7f8fa]"}`}>
                <span className="w-5 text-center text-base">{icon}</span>{label}
              </a>
            ))}
            {isAdmin ? <a href="/admin/users" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#536174] hover:bg-[#f7f8fa]"><span className="w-5 text-center text-base">⚿</span>Administração</a> : null}
            {isAdmin ? <><a href="/admin/clients" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#536174] hover:bg-[#f7f8fa]">Clientes</a><a href="/admin/systems" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#536174] hover:bg-[#f7f8fa]">Sistemas</a><a href="/admin/staff" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#536174] hover:bg-[#f7f8fa]">Funcionários</a></> : null}
          </nav>
        </div>
        <div className="rounded-xl bg-[#f7f8fa] p-4 text-xs leading-5 text-[#728092]">Estrutura inicial<br /><span className="font-medium text-[#22766c]">Pronta para expansão</span></div>
      </div>
    </aside>
  );
}
