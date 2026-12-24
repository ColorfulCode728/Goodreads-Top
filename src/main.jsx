import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Search, Shuffle, BookOpen, SlidersHorizontal, ArrowUpRight, ChevronLeft, ChevronRight, X, Star, Library, Sparkles, RotateCcw } from "lucide-react";
import bundledBooks from "./books.json";
import "./style.css";

const fmt = n => new Intl.NumberFormat("en-US").format(n || 0);
function App() {
  const [books,setBooks]=useState(bundledBooks);
  useEffect(()=>{fetch("/api/books").then(r=>r.ok?r.json():null).then(data=>{if(data?.books?.length)setBooks(data.books)}).catch(()=>{});},[]);
  const [query,setQuery]=useState("");
  const [genre,setGenre]=useState("All genres");
  const [sort,setSort]=useState("popular");
  const [minRating,setMinRating]=useState("0");
  const [page,setPage]=useState(1);
  const [picked,setPicked]=useState(null);
  const [showFilters,setShowFilters]=useState(false);
  const [randomMode,setRandomMode]=useState("filtered");
  const perPage=24;
  const genres=useMemo(()=>["All genres",...Array.from(new Set(books.flatMap(b=>b.genres))).sort((a,b)=>a.localeCompare(b))],[ ]);
  const filtered=useMemo(()=>{
    const q=query.trim().toLowerCase();
    let list=books.filter(b=>(!q || [b.title,b.author,...b.genres].join(" ").toLowerCase().includes(q)) &&
      (genre==="All genres" || b.genres.includes(genre)) && (b.rating||0)>=Number(minRating));
    return list.sort((a,b)=>sort==="rating"?(b.rating||0)-(a.rating||0):sort==="title"?a.title.localeCompare(b.title):sort==="newest"?new Date(b.firstPublished)-new Date(a.firstPublished):b.ratingsCount-a.ratingsCount);
  },[query,genre,sort,minRating]);
  const pages=Math.max(1,Math.ceil(filtered.length/perPage));
  const visible=filtered.slice((page-1)*perPage,page*perPage);
  const pick=()=>{
    const pool=randomMode==="all"?books:filtered;
    if(!pool.length)return;
    setPicked(pool[Math.floor(Math.random()*pool.length)]);
  };
  const reset=()=>{setQuery("");setGenre("All genres");setMinRating("0");setSort("popular");setPage(1)};
  const setQ=v=>{setQuery(v);setPage(1)};
  const setG=v=>{setGenre(v);setPage(1)};
  const bookCard=b=><article className="book-card" key={b.id}>
    <div className="cover"><div className="cover-mark"><BookOpen size={22}/></div><span>{b.genres[0]||"BOOK"}</span><strong>{b.title}</strong><small>{b.author}</small></div>
    <div className="book-info"><div className="book-title">{b.title}</div><div className="author">{b.author}</div>
      <div className="meta"><span className="rating"><Star size={13} fill="currentColor"/> {b.rating?.toFixed(2)||"—"}</span><span>{fmt(b.ratingsCount)} ratings</span></div>
      <button className="text-link" onClick={()=>setPicked(b)}>Details <ArrowUpRight size={14}/></button>
    </div>
  </article>;
  return <div className="app">
    <header className="topbar"><a className="brand" href="#"><span className="brand-icon"><BookOpen size={19}/></span>bookorbit<span className="brand-dot">.</span></a><div className="top-note">A little help choosing your next read</div><a className="top-link" href="#library">Explore library <ArrowUpRight size={15}/></a></header>
    <main>
      <section className="hero">
        <div className="eyebrow"><Sparkles size={13}/> YOUR NEXT CHAPTER STARTS HERE</div>
        <h1>Too many books.<br/><em>One next read.</em></h1>
        <p>Explore the catalogue, narrow it down, or let chance decide what you read next.</p>
        <div className="hero-stats"><div><strong>{fmt(books.length)}</strong><span>books to explore</span></div><i/><div><strong>{fmt(books.reduce((s,b)=>s+b.ratingsCount,0))}</strong><span>Goodreads ratings</span></div><i/><div><strong>{genres.length-1}</strong><span>genres</span></div></div>
        <div className="picker-panel">
          <div className="picker-copy"><div className="picker-icon"><Shuffle size={20}/></div><div><strong>Surprise me</strong><span>Let the universe pick your next book.</span></div></div>
          <div className="picker-actions"><select value={randomMode} onChange={e=>setRandomMode(e.target.value)} aria-label="Random selection pool"><option value="filtered">From filtered results</option><option value="all">From all books</option></select><button className="primary" onClick={pick}><Shuffle size={16}/> Pick a book</button></div>
        </div>
      </section>
      <section className="library-section" id="library">
        <div className="section-heading"><div><div className="eyebrow muted">THE COLLECTION</div><h2>Browse the books<span className="period">.</span></h2></div><div className="result-count"><strong>{fmt(filtered.length)}</strong> books found</div></div>
        <div className="toolbar">
          <div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQ(e.target.value)} placeholder="Search titles, authors, genres…"/></div>
          <select value={genre} onChange={e=>setG(e.target.value)} aria-label="Filter by genre" className="genre-select">{genres.map(g=><option key={g}>{g}</option>)}</select>
          <select value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}} aria-label="Sort books"><option value="popular">Most ratings</option><option value="rating">Highest rated</option><option value="title">Title A–Z</option><option value="newest">Newest first</option></select>
          <button className="filter-button" onClick={()=>setShowFilters(true)}><SlidersHorizontal size={16}/> Filters</button>
        </div>
        {Number(minRating)>0&&<div className="active-filter">Minimum rating: {minRating}+ <button onClick={()=>setMinRating("0")}><X size={13}/></button></div>}
        {visible.length?<div className="book-grid">{visible.map(bookCard)}</div>:<div className="empty"><Library size={30}/><h3>No books found</h3><p>Try a different search or clear your filters.</p><button className="secondary" onClick={reset}><RotateCcw size={14}/> Clear filters</button></div>}
        <div className="pagination"><span>Showing {filtered.length?((page-1)*perPage+1):0}–{Math.min(page*perPage,filtered.length)} of {fmt(filtered.length)}</span><div><button disabled={page===1} onClick={()=>{setPage(p=>p-1);document.getElementById("library").scrollIntoView({behavior:"smooth"})}}><ChevronLeft size={17}/></button><span className="page-num">{page} / {pages}</span><button disabled={page===pages} onClick={()=>{setPage(p=>p+1);document.getElementById("library").scrollIntoView({behavior:"smooth"})}}><ChevronRight size={17}/></button></div></div>
      </section>
    </main>
    <footer><a className="brand" href="#"><span className="brand-icon"><BookOpen size={16}/></span>bookorbit<span className="brand-dot">.</span></a><span>Made for readers, powered by curiosity.</span><span>Catalogue: {fmt(books.length)} books</span></footer>
    {(picked||showFilters)&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget){setPicked(null);setShowFilters(false)}}}>
      {picked&&<div className="modal"><button className="close" onClick={()=>setPicked(null)}><X size={19}/></button><div className="modal-label"><Sparkles size={13}/> YOUR NEXT READ</div><div className="modal-book"><div className="cover large"><div className="cover-mark"><BookOpen size={26}/></div><span>{picked.genres[0]||"BOOK"}</span><strong>{picked.title}</strong><small>{picked.author}</small></div><div className="modal-details"><h2>{picked.title}</h2><p className="author">{picked.author}</p><div className="modal-rating"><Star size={15} fill="currentColor"/> {picked.rating?.toFixed(2)||"—"} <span>· {fmt(picked.ratingsCount)} ratings</span></div><p className="summary">{picked.summary||"No description available."}</p><div className="tags">{picked.genres.slice(0,5).map(g=><span key={g}>{g}</span>)}</div><a className="primary goodreads" href={picked.goodreadsUrl} target="_blank" rel="noreferrer">View on Goodreads <ArrowUpRight size={15}/></a><button className="reroll" onClick={pick}><Shuffle size={14}/> Pick another</button></div></div></div>}
      {showFilters&&<div className="filter-modal"><button className="close" onClick={()=>setShowFilters(false)}><X size={19}/></button><div className="eyebrow muted">REFINE THE COLLECTION</div><h2>Filters</h2><label>Minimum Goodreads rating</label><select value={minRating} onChange={e=>{setMinRating(e.target.value);setPage(1)}}><option value="0">Any rating</option><option value="3">3.0+</option><option value="3.5">3.5+</option><option value="4">4.0+</option><option value="4.25">4.25+</option><option value="4.5">4.5+</option></select><div className="filter-footer"><button className="secondary" onClick={reset}>Reset all</button><button className="primary" onClick={()=>setShowFilters(false)}>Show {fmt(filtered.length)} books</button></div></div>}
    </div>}
  </div>
}
createRoot(document.getElementById("root")).render(<App/>);
