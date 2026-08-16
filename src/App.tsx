import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

type Category = "Marketing" | "Research" | "Coding" | "Content";
type View = "All Prompts" | "Favorites" | Category;
type Prompt = { id: number; title: string; category: Category; description: string; content: string; favorite: boolean; lastUsed: string | null; usedAt: number | null };

const categories: Category[] = ["Marketing", "Research", "Coding", "Content"];
const navItems: View[] = ["All Prompts", "Favorites", ...categories];
const ago = (hours: number) => Date.now() - 1000 * 60 * 60 * hours;
const seedPrompts: Prompt[] = [
  { id: 1, title: "Turn Customer Calls Into Content", category: "Content", description: "Extract sharp, audience-ready ideas from customer conversations.", content: "Review the customer call transcript below. Identify recurring pains, surprising phrases, objections, and outcomes. Turn them into 5 specific content ideas. For each idea, write a hook, the core insight, and a practical takeaway. Keep the customer’s language intact and avoid generic advice.\n\nTranscript:\n[PASTE TRANSCRIPT]", favorite: true, lastUsed: "Today, 9:42 AM", usedAt: ago(0.5) },
  { id: 2, title: "Competitor Research Sprint", category: "Research", description: "Map a market quickly and uncover gaps worth building for.", content: "Act as a product strategist. Research the competitors listed below using only the information I provide. Compare positioning, target customer, core promise, pricing, strengths, and visible weaknesses. Then identify 3 underserved opportunities and propose a differentiated angle for my product. Clearly separate facts from assumptions.\n\nMy product:\n[DESCRIBE PRODUCT]\n\nCompetitors:\n[LIST COMPETITORS]", favorite: false, lastUsed: "Yesterday", usedAt: ago(25) },
  { id: 3, title: "Landing Page Critique", category: "Marketing", description: "Find conversion leaks and rewrite the sections that matter most.", content: "Critique the landing page copy below as a skeptical first-time visitor. Evaluate message clarity, relevance, proof, friction, and call to action. List the 5 highest-impact issues in priority order. Then rewrite the hero, benefits section, and CTA using plain language. Do not invent customer claims or metrics.\n\nPage copy:\n[PASTE COPY]", favorite: false, lastUsed: "Aug 12", usedAt: ago(78) },
  { id: 4, title: "X Thread Generator", category: "Content", description: "Turn one useful idea into a clear, human X thread.", content: "Turn the idea below into a 7-post X thread written from my first-person experience. Open with a concrete result or tension. Make each post advance the argument. Use short paragraphs, specific examples, and natural transitions. Avoid hype, clichés, hashtags, and engagement bait. End with one useful takeaway.\n\nIdea:\n[PASTE IDEA]", favorite: true, lastUsed: "Aug 10", usedAt: ago(140) },
  { id: 5, title: "Feature Spec Reviewer", category: "Coding", description: "Pressure-test a feature brief before engineering starts.", content: "Review this feature specification like a senior product engineer. Find ambiguous requirements, missing states, edge cases, accessibility risks, data assumptions, and test gaps. Ask only the questions that could change implementation. Then provide acceptance criteria in Given/When/Then format.\n\nFeature spec:\n[PASTE SPEC]", favorite: false, lastUsed: null, usedAt: null },
  { id: 6, title: "Weekly AI Research", category: "Research", description: "Turn a week of AI updates into decisions, not noise.", content: "Synthesize the AI updates below for a busy founder. Group related developments, explain what materially changed, and distinguish signal from hype. For each important update, include who it affects, why it matters now, and one action worth considering. End with a 5-bullet executive summary.\n\nUpdates and sources:\n[PASTE NOTES]", favorite: false, lastUsed: "Aug 8", usedAt: ago(190) },
  { id: 7, title: "Product Launch Checklist", category: "Marketing", description: "Create a practical launch plan with owners and dependencies.", content: "Build a product launch checklist from the details below. Organize tasks into strategy, product readiness, content, distribution, customer support, analytics, and post-launch follow-up. Assign a suggested owner, timing, dependency, and definition of done to every task. Flag the critical path.\n\nLaunch details:\n[PASTE DETAILS]", favorite: false, lastUsed: null, usedAt: null },
  { id: 8, title: "Customer Persona Builder", category: "Marketing", description: "Build an evidence-based persona from real customer inputs.", content: "Create a practical customer persona using only the evidence below. Include the customer’s situation, desired outcome, current alternatives, anxieties, buying triggers, objections, and exact language. Mark any inference clearly. End with 5 messaging angles and 3 questions we still need to answer.\n\nCustomer evidence:\n[PASTE EVIDENCE]", favorite: false, lastUsed: null, usedAt: null },
];

type IconName = "grid" | "heart" | "spark" | "search" | "plus" | "clock" | "arrow" | "close";
const Icon = ({ name }: { name: IconName }) => {
  const paths: Record<IconName, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    spark: <path d="m12 3-1.4 4.1a5.5 5.5 0 0 1-3.5 3.5L3 12l4.1 1.4a5.5 5.5 0 0 1 3.5 3.5L12 21l1.4-4.1a5.5 5.5 0 0 1 3.5-3.5L21 12l-4.1-1.4a5.5 5.5 0 0 1-3.5-3.5Z"/>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>, plus: <><path d="M12 5v14M5 12h14"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>, arrow: <><path d="M5 12h14M14 7l5 5-5 5"/></>, close: <><path d="m6 6 12 12M18 6 6 18"/></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
};

export default function App() {
  const [prompts, setPrompts] = useState(seedPrompts);
  const [view, setView] = useState<View>("All Prompts");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ title: "", category: "Marketing" as Category, description: "", content: "" });
  const titleInput = useRef<HTMLInputElement>(null);
  const selected = prompts.find((prompt) => prompt.id === selectedId) ?? null;
  const visiblePrompts = useMemo(() => prompts.filter((prompt) => {
    const belongs = view === "All Prompts" || (view === "Favorites" ? prompt.favorite : prompt.category === view);
    const term = search.trim().toLowerCase();
    return belongs && (!term || `${prompt.title} ${prompt.description} ${prompt.category}`.toLowerCase().includes(term));
  }), [prompts, view, search]);
  const recent = useMemo(() => prompts.filter((p) => p.usedAt).sort((a, b) => (b.usedAt ?? 0) - (a.usedAt ?? 0)).slice(0, 3), [prompts]);

  const resetForm = () => { setErrors({}); setForm({ title: "", category: "Marketing", description: "", content: "" }); };
  const closeModal = () => { setShowModal(false); resetForm(); };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") showModal ? closeModal() : setSelectedId(null); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [showModal]);
  useEffect(() => { if (showModal) titleInput.current?.focus(); }, [showModal]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 3200); return () => window.clearTimeout(timer); }, [toast]);

  const navigate = (item: View) => { setView(item); setSearch(""); setSelectedId(null); };
  const toggleFavorite = (id: number) => setPrompts((items) => items.map((item) => item.id === id ? { ...item, favorite: !item.favorite } : item));
  const openModal = () => { resetForm(); setSelectedId(null); setShowModal(true); };
  const usePrompt = (id: number) => { setPrompts((items) => items.map((item) => item.id === id ? { ...item, lastUsed: "Just now", usedAt: Date.now() } : item)); setToast("Prompt marked as used and moved to Recent."); };
  const submitPrompt = (event: FormEvent) => {
    event.preventDefault(); const nextErrors: Record<string, string> = {};
    if (!form.title.trim()) nextErrors.title = "Enter a title.";
    if (!form.description.trim()) nextErrors.description = "Enter a short description.";
    if (!form.content.trim()) nextErrors.content = "Enter the prompt content.";
    setErrors(nextErrors); if (Object.keys(nextErrors).length) return;
    const prompt: Prompt = { id: Date.now(), title: form.title.trim(), category: form.category, description: form.description.trim(), content: form.content.trim(), favorite: false, lastUsed: null, usedAt: null };
    setPrompts((items) => [prompt, ...items]); closeModal(); setToast(`“${prompt.title}” added to ${prompt.category}.`);
  };

  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark"><Icon name="spark" /></span><span>PromptVault</span></div><p className="nav-label">Workspace</p>
      <nav aria-label="Prompt library navigation">{navItems.map((item) => <button key={item} className={`nav-item ${view === item ? "active" : ""}`} onClick={() => navigate(item)} aria-current={view === item ? "page" : undefined}><Icon name={item === "All Prompts" ? "grid" : item === "Favorites" ? "heart" : "spark"} /><span>{item}</span>{item === "Favorites" && <span className="nav-count">{prompts.filter((p) => p.favorite).length}</span>}</button>)}</nav>
      <div className="sidebar-note"><span className="status-dot" /><div><strong>Local workspace</strong><span>Your prompts stay in this browser session.</span></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><p className="eyebrow">AI workflow library</p><h1>PromptVault</h1><p>Your best AI workflows, organized.</p></div><button className="primary-button" onClick={openModal}><Icon name="plus" />New Prompt</button></header>
      <section className="recent-section" aria-labelledby="recent-heading"><div className="section-heading"><div><p className="eyebrow">Quick access</p><h2 id="recent-heading">Recently Used</h2></div><span>{recent.length} workflows</span></div><div className="recent-grid">{recent.map((prompt, index) => <button className="recent-card" key={prompt.id} onClick={() => setSelectedId(prompt.id)}><span className="recent-index">0{index + 1}</span><span><strong>{prompt.title}</strong><small>{prompt.category} · {prompt.lastUsed}</small></span><Icon name="arrow" /></button>)}</div></section>
      <section className="library-section" aria-labelledby="library-heading"><div className="library-toolbar"><div><p className="eyebrow">Library</p><h2 id="library-heading">{view}</h2><p>{visiblePrompts.length} {visiblePrompts.length === 1 ? "prompt" : "prompts"}</p></div><label className="search-box"><span className="sr-only">Search prompts</span><Icon name="search" /><input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search prompts..." aria-label="Search prompts" /></label></div>
        {visiblePrompts.length ? <div className="prompt-grid">{visiblePrompts.map((prompt) => <article className="prompt-card" key={prompt.id}><div className="card-top"><span className={`category-badge ${prompt.category.toLowerCase()}`}>{prompt.category}</span><button className={`icon-button favorite ${prompt.favorite ? "selected" : ""}`} onClick={() => toggleFavorite(prompt.id)} aria-label={`${prompt.favorite ? "Remove" : "Add"} ${prompt.title} ${prompt.favorite ? "from" : "to"} favorites`}><Icon name="heart" /></button></div><button className="card-body" onClick={() => setSelectedId(prompt.id)} aria-label={`Open ${prompt.title}`}><h3>{prompt.title}</h3><p>{prompt.description}</p></button><div className="card-footer"><span><Icon name="clock" />{prompt.lastUsed ? `Used ${prompt.lastUsed}` : "Not used yet"}</span><button onClick={() => setSelectedId(prompt.id)}>View prompt <Icon name="arrow" /></button></div></article>)}</div> : <div className="empty-state"><span className="empty-icon"><Icon name={view === "Favorites" ? "heart" : "search"} /></span><h3>{search ? "No prompts match your search" : view === "Favorites" ? "No favorites yet" : `No prompts in ${view}`}</h3><p>{search ? `Try a different term or clear “${search}”.` : view === "Favorites" ? "Use the heart button on any prompt to save it here." : "Create a prompt in this category to see it here."}</p>{search && <button className="secondary-button" onClick={() => setSearch("")}>Clear search</button>}</div>}
      </section>
    </main>
    {selected && <><button className="scrim" onClick={() => setSelectedId(null)} aria-label="Close prompt details" /><aside className="detail-panel" role="dialog" aria-modal="true" aria-labelledby="detail-title"><div className="panel-header"><span className={`category-badge ${selected.category.toLowerCase()}`}>{selected.category}</span><button className="icon-button" onClick={() => setSelectedId(null)} aria-label="Close prompt details"><Icon name="close" /></button></div><div className="panel-content"><p className="eyebrow">Prompt details</p><h2 id="detail-title">{selected.title}</h2><p className="panel-description">{selected.description}</p><div className="meta-row"><span>Category<strong>{selected.category}</strong></span><span>Last used<strong>{selected.lastUsed ?? "Never"}</strong></span></div><div className="prompt-copy"><span>Complete prompt</span><p>{selected.content}</p></div></div><div className="panel-footer"><button className="secondary-button" onClick={() => toggleFavorite(selected.id)}><Icon name="heart" />{selected.favorite ? "Remove favorite" : "Add to favorites"}</button><button className="primary-button" onClick={() => usePrompt(selected.id)}><Icon name="spark" />Use Prompt</button></div></aside></>}
    {showModal && <div className="modal-layer"><button className="modal-scrim" onClick={closeModal} aria-label="Close new prompt modal" /><div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><p className="eyebrow">Create workflow</p><h2 id="modal-title">New Prompt</h2><p>Add a reusable prompt to your library.</p></div><button className="icon-button" onClick={closeModal} aria-label="Close new prompt modal"><Icon name="close" /></button></div><form onSubmit={submitPrompt} noValidate><div className="field"><label htmlFor="title">Title <span>*</span></label><input ref={titleInput} id="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-invalid={!!errors.title} aria-describedby={errors.title ? "title-error" : undefined} />{errors.title && <small id="title-error" className="error">{errors.title}</small>}</div><div className="field"><label htmlFor="category">Category <span>*</span></label><select id="category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></div><div className="field"><label htmlFor="description">Description <span>*</span></label><input id="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} aria-invalid={!!errors.description} aria-describedby={errors.description ? "description-error" : undefined} />{errors.description && <small id="description-error" className="error">{errors.description}</small>}</div><div className="field"><label htmlFor="content">Prompt content <span>*</span></label><textarea id="content" rows={7} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} aria-invalid={!!errors.content} aria-describedby={errors.content ? "content-error" : undefined} />{errors.content && <small id="content-error" className="error">{errors.content}</small>}</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={closeModal}>Cancel</button><button type="submit" className="primary-button">Save Prompt</button></div></form></div></div>}
    {toast && <div className="toast" role="status"><span>✓</span>{toast}</div>}
  </div>;
}
