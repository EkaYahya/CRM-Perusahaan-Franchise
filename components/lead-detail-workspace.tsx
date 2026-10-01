"use client";

import { useState, type ReactNode } from "react";

type Tab="summary"|"update"|"history";

export function LeadDetailWorkspace({summary,update,history}:{summary:ReactNode;update:ReactNode;history:ReactNode}){
  const [tab,setTab]=useState<Tab>("summary");
  const tabs:[Tab,string][]=[["summary","Detail"],["update","Update"],["history","Aktivitas"]];
  return <div className="lead-workspace">
    <nav className="lead-mobile-tabs" aria-label="Bagian detail lead">{tabs.map(([id,label])=><button type="button" key={id} className={tab===id?"active":""} onClick={()=>setTab(id)}>{label}</button>)}</nav>
    <div className="lead-workspace-grid">
      <div className={`lead-pane lead-pane-summary ${tab==="summary"?"mobile-active":""}`}>{summary}</div>
      <div className={`lead-pane lead-pane-update ${tab==="update"?"mobile-active":""}`}>{update}</div>
      <div className={`lead-pane lead-pane-history ${tab==="history"?"mobile-active":""}`}>{history}</div>
    </div>
  </div>;
}
