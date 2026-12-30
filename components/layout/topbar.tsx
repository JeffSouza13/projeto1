"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Bell, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { Sidebar, navigation } from "./sidebar";
import type { TenantNavigationModule } from "@/lib/tenant-modules";
function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}
export function Workspace({
  children,
  hiddenLinks = [],
  name,
  admin = false,
  base = "",
  title = "Núcleo",
  logo,
  tenantModules = [],
  showTenantSettings = true,
  showEnvironmentSwitcher = false,
}: {
  children: ReactNode;
  hiddenLinks?: string[];
  name: string;
  admin?: boolean;
  base?: string;
  title?: string;
  logo?: string;
  tenantModules?: TenantNavigationModule[];
  showTenantSettings?: boolean;
  showEnvironmentSwitcher?: boolean;
}) {
  const path = usePathname();
  const searchParams = useSearchParams();
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => null,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState("Menu");
  const [query, setQuery] = useState("");
  const items = navigation(admin, base, tenantModules, showTenantSettings, showEnvironmentSwitcher).filter(
    (x) => !hiddenLinks.includes(x.href),
  );
  const current =
    items.find((x) => {
      const link = new URL(x.href, "https://nucleo.local");
      return link.pathname === path && (link.searchParams.get("module") || null) === searchParams.get("module");
    }) ??
    items.find((x) => path.startsWith(x.href + "/"));
  const close = () => dialog.current?.close();
  const open = (s: string) => {
    setPanel(s);
    setQuery("");
    dialog.current?.showModal();
  };
  const nav = (
    <Sidebar items={items} path={current?.href ?? path} close={close} />
  );
  return (
    <div className="workspace min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r bg-surface lg:block">
        {nav}
      </aside>
      <header className="flex h-18 items-center gap-2 border-b bg-surface px-4 sm:px-8 text-sm">
        <button
          className="icon lg:hidden"
          aria-label="Menu"
          onClick={() => open("Menu")}
        >
          <Menu />
        </button>
        {logo && (
          <span
            className="size-9 shrink-0 bg-contain bg-center bg-no-repeat"
            style={{ backgroundImage: "url(" + JSON.stringify(logo) + ")" }}
          />
        )}
        <div className="mr-auto truncate">
          <Link className="hidden sm:inline text-muted" href={items[0].href}>
            {title}　/　
          </Link>
          <strong>{current?.label}</strong>
          {path.endsWith("/modules")
            ? " / Módulos"
            : path.startsWith("/admin/") && path.endsWith("/settings")
              ? " / Identidade"
              : ""}
        </div>
        <button
          className="icon md:w-48 md:justify-start md:bg-background md:border"
          aria-label="Pesquisar páginas"
          onClick={() => open("Pesquisar páginas")}
        >
          <Search />
          <span className="hidden md:inline">Pesquisar páginas</span>
        </button>
        <button
          className="icon"
          aria-label="Notificações"
          onClick={() => open("Notificações")}
        >
          <Bell />
        </button>
        <span
          className={
            online ? "hidden xl:block text-teal" : "hidden xl:block text-danger"
          }
        >
          {online === null ? "" : online ? "Online" : "Offline"}
        </span>
        <Link
          href="/profile"
          aria-label="Meu perfil"
          className="flex items-center gap-3 border-l pl-3"
        >
          <span className="hidden lg:block max-w-36 truncate">{name}</span>
          <b className="grid size-9 place-items-center rounded-full bg-brand-soft text-brand">
            {name
              .trim()
              .split(/ +/)
              .slice(0, 2)
              .map((x) => x[0])
              .join("")
              .toUpperCase()}
          </b>
        </Link>
      </header>
      <dialog ref={dialog} aria-label={panel} className="modal">
        <button
          className="icon float-right"
          aria-label="Fechar"
          onClick={close}
        >
          <X />
        </button>
        {panel === "Menu" ? (
          nav
        ) : (
          <>
            <h2 className="mb-5">{panel}</h2>
            {panel === "Notificações" ? (
              <p role="status">
                {online
                  ? "Nenhum aviso de conexão."
                  : "Sem conexão. Verifique a rede antes de salvar."}
              </p>
            ) : (
              <>
                <input
                  aria-label="Buscar"
                  placeholder="Nome da página"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {items
                  .filter((x) =>
                    x.label.toLowerCase().includes(query.trim().toLowerCase()),
                  )
                  .map((x) => (
                    <Link
                      className="navlink"
                      key={x.href}
                      href={x.href}
                      onClick={close}
                    >
                      {x.label}
                    </Link>
                  ))}
                {!items.some((x) =>
                  x.label.toLowerCase().includes(query.trim().toLowerCase()),
                ) && <p>Nenhuma página encontrada.</p>}
              </>
            )}
          </>
        )}
      </dialog>
      {children}
    </div>
  );
}
