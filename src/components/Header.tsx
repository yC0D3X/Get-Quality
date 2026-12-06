import { useEffect, useRef, useState } from "react";
import { LOGO } from "@/lib/logo";
import { Menu } from "@/components/animate-ui/icons/menu";
import { CirclePlus } from "@/components/animate-ui/icons/hugeicons/circle-plus";
import { Cog } from "@/components/animate-ui/icons/cog";
import { CloudDownload } from "@/components/animate-ui/icons/cloud-download";
import { LogOut } from "@/components/animate-ui/icons/log-out";
import { Sun } from "@/components/animate-ui/icons/sun";
import { Moon } from "@/components/animate-ui/icons/moon";

interface HeaderProps {
  superadmin: boolean;
  claro: boolean;
  onNovaOS: () => void;
  onToggleTema: () => void;
  onConfig: () => void;
  onBackup: () => void;
  onSair: () => void;
}

export default function Header(props: HeaderProps) {
  const [aberto, setAberto] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);

  const fechar = (fn: () => void) => () => { setAberto(false); fn(); };

  return (
    <header className="app">
      <img className="logo" src={LOGO} alt="Get Quality" />
      <div className="brand">
        <h1>GET <b>QUALITY</b></h1>
        <p>Gerador de Ordem de Serviço</p>
      </div>

      <button className="nova-os" onClick={props.onNovaOS}>
        <CirclePlus size={18} animateOnHover animateOnTap animation="default" />
        Nova ordem
      </button>

      <div ref={boxRef} style={{ position: "relative" }}>
        <button
          className="nova-os icon-only"
          title="Menu"
          style={{ marginLeft: 8 }}
          onClick={() => setAberto((v) => !v)}
        >
          <Menu size={18} animateOnHover animateOnTap animate={aberto} />
        </button>

        {aberto && (
          <div className="menu">
            <button className="menu-item" onClick={fechar(props.onToggleTema)}>
              {props.claro
                ? <Moon size={18} animateOnHover animateOnTap />
                : <Sun size={18} animateOnHover animateOnTap />}
              {props.claro ? "Modo escuro" : "Modo claro"}
            </button>
            {props.superadmin && (
              <button className="menu-item" onClick={fechar(props.onConfig)}>
                <Cog size={18} animateOnHover animateOnTap animation="path" />
                Configuração
              </button>
            )}
            {props.superadmin && (
              <button className="menu-item" onClick={fechar(props.onBackup)}>
                <CloudDownload size={18} animateOnHover animateOnTap animation="path" />
                Backup
              </button>
            )}
            <button className="menu-item" onClick={fechar(props.onSair)}>
              <LogOut size={18} animateOnHover animateOnTap animation="path" />
              Sair da conta
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
