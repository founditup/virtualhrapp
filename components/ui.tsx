"use client";
import { useEffect, useRef, useContext, createContext, useState } from "react";
import { X, LoaderCircle } from "lucide-react";
import {readApiResponse,ApiResponseError} from '@/lib/api-response';
import {Person} from '@/lib/types';
const AvatarContext=createContext<Person[]>([]);
export function AvatarProvider({people,children}:{people:Person[];children:React.ReactNode}){return <AvatarContext.Provider value={people}>{children}</AvatarContext.Provider>}
export function Avatar({name="HR",dark=false,person}:{name?:string;dark?:boolean;person?:Person}){
 const [failedSource,setFailedSource]=useState<string|null>(null);
 const people=useContext(AvatarContext);const matches=people.filter(p=>p.name===name);const member=person??(matches.length===1?matches[0]:undefined);
 const source=member?.has_avatar?'/api/profile/'+member.id+'/avatar?v='+member.avatar_version:null;
 const initials=name.trim().split(/\s+/).filter(Boolean).map(s=>Array.from(s)[0]).slice(0,2).join('')||'HR';
 return <span className={'avatar '+(dark?'dark':'')} role="img" aria-label={name}>{source&&source!==failedSource?<img src={source} alt="" loading="lazy" onError={()=>setFailedSource(source)}/>:initials}</span>;
}
export function Badge({ children }: { children: React.ReactNode }) {
  const t = String(children);
  return (
    <span
      className={
        "badge " +
        (/reply|Waiting|Automated/.test(t)
          ? "amber"
          : /risk|breach/.test(t)
            ? "red"
            : /Resolved|Done|Paid/.test(t)
              ? "green"
              : "")
      }
    >
      {children}
    </span>
  );
}
export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={"panel " + className}>
      {title && (
        <div className="panel-heading">
          <h3>{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const focusable = () =>
      Array.from(
        el?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),a[href],input,select,textarea,[tabindex="0"]',
        ) ?? [],
      );
    focusable()[0]?.focus();
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab") {
        const nodes = focusable(),
          first = nodes[0],
          last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, []);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel-heading">
          <h2>{title}</h2>
          <button
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading">
      <LoaderCircle className="spin" />
      <span>Opening your HR workspace…</span>
    </div>
  );
}
export async function api(path: string, method = "GET", body?: unknown): Promise<any> {
  // Retry reads once; writes require an explicit user retry to avoid duplicate actions.
  for(let attempt=0;attempt<2;attempt++){
    try{
      const response=await fetch('/api/'+path,{method,headers:body?{'Content-Type':'application/json',Accept:'application/json'}:{Accept:'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'});
      return await readApiResponse(response);
    }catch(error){
      if(method!=='GET'||attempt>0||!(error instanceof ApiResponseError)||!error.retryable)throw error;
      await new Promise(resolve=>setTimeout(resolve,350));
    }
  }
}
export function date(s: string) {
  return new Date(s).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
