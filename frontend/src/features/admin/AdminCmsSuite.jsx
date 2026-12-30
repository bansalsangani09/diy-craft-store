"use client";

import { useState } from "react";
import { Panel, useResource, useAccess, send } from "./AdminWorkspace";

function BlogsTab() {
  const can = useAccess();
  const { result, notice, run, saving } = useResource("/admin/blogs");
  const [edit, setEdit] = useState(null);
  const [preview, setPreview] = useState(false);
  const [search, setSearch] = useState("");
  const rows = (result?.data || []).filter((b) =>
    `${b.title} ${b.category} ${b.authorName}`.toLowerCase().includes(search.toLowerCase())
  );

  if (edit) {
    return (
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await run(() =>
            send(edit._id ? `/admin/blogs/${edit._id}` : "/admin/blogs", edit, edit._id ? "PATCH" : "POST")
          );
          if (ok) setEdit(null);
        }}
      >
        {notice}
        <label>Title<input required value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></label>
        <label>Slug<input placeholder="auto-generated-from-title" value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} /></label>
        <label>Category<input value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })} /></label>
        <label>Author<input value={edit.authorName} onChange={(e) => setEdit({ ...edit, authorName: e.target.value })} /></label>
        <label>Tags (comma-separated)<input value={Array.isArray(edit.tags) ? edit.tags.join(", ") : edit.tags} onChange={(e) => setEdit({ ...edit, tags: e.target.value })} /></label>
        <label>Featured Image URL<input value={edit.featuredImage?.url || ""} onChange={(e) => setEdit({ ...edit, featuredImage: { ...edit.featuredImage, url: e.target.value } })} /></label>
        <label>Excerpt<textarea rows={2} value={edit.excerpt} onChange={(e) => setEdit({ ...edit, excerpt: e.target.value })} /></label>
        <label>Content (HTML / Text)<textarea required rows={8} value={edit.content} onChange={(e) => setEdit({ ...edit, content: e.target.value })} /></label>
        <label>Sort Order<input type="number" value={edit.sortOrder ?? 0} onChange={(e) => setEdit({ ...edit, sortOrder: e.target.valueAsNumber || 0 })} /></label>
        <label>SEO Title<input value={edit.seo?.title || ""} onChange={(e) => setEdit({ ...edit, seo: { ...edit.seo, title: e.target.value } })} /></label>
        <label>SEO Description<textarea rows={2} value={edit.seo?.description || ""} onChange={(e) => setEdit({ ...edit, seo: { ...edit.seo, description: e.target.value } })} /></label>
        <label>Status<select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(edit.isFeatured)} onChange={(e) => setEdit({ ...edit, isFeatured: e.target.checked })} /> Featured on homepage</label>
        {preview && <iframe
          title="Article preview"
          className="min-h-60 w-full rounded-xl border"
          sandbox=""
          srcDoc={'<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src https: http:; form-action \'none\'; base-uri \'none\'">' + edit.content}
        />}
        <div className="flex flex-wrap gap-2">
          <button disabled={saving}>Save article</button>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>Preview article</button>
          <button type="button" onClick={() => { setPreview(false); setEdit(null); }}>Cancel</button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      {notice}
      <div className="flex flex-wrap gap-2">
        <input placeholder="Search blogs" value={search} onChange={(e) => setSearch(e.target.value)} />
        {can("content:create") && (
          <button
            onClick={() =>
              setEdit({ title: "", slug: "", category: "Craft Guides", authorName: "Hunarloom Editorial", tags: "", excerpt: "", content: "", featuredImage: { url: "", alt: "" }, status: "draft", isFeatured: false })
            }
          >
            New article
          </button>
        )}
      </div>
      {rows.map((post) => (
        <div key={post._id} className="flex flex-wrap items-center gap-2 border-t py-2.5 text-sm">
          <span className="flex-1">
            <strong>{post.title}</strong> · {post.category} · <span className="uppercase text-xs">{post.status}</span>
          </span>
          {post.status === "published" && <a className="underline text-xs" href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">View</a>}
          {can("content:update") && <button onClick={() => setEdit(post)}>Edit</button>}
          {can("content:delete") && (
            <button onClick={() => confirm("Delete article?") && run(() => send(`/admin/blogs/${post._id}`, undefined, "DELETE"))}>
              Delete
            </button>
          )}
        </div>
      ))}
      {result && rows.length === 0 && <p>No blog articles found.</p>}
    </div>
  );
}

function CareersTab() {
  const can = useAccess();
  const [sub, setSub] = useState("jobs");
  const jobsRes = useResource("/admin/jobs");
  const appsRes = useResource("/admin/applications");
  const [editJob, setEditJob] = useState(null);

  async function downloadResume(appId, fileName) {
    const res = await fetch(`/api/admin/media/${appId}/download`, { credentials: "include" });
    if (!res.ok) return alert("Could not download resume.");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName || "resume.pdf";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button aria-pressed={sub === "jobs"} onClick={() => setSub("jobs")}>Job Openings</button>
        <button aria-pressed={sub === "apps"} onClick={() => setSub("apps")}>Applications ({appsRes.result?.data?.length || 0})</button>
      </div>
      {sub === "jobs" ? (
        editJob ? (
          <form
            className="grid gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await jobsRes.run(() =>
                send(editJob._id ? `/admin/jobs/${editJob._id}` : "/admin/jobs", editJob, editJob._id ? "PATCH" : "POST")
              );
              if (ok) setEditJob(null);
            }}
          >
            {jobsRes.notice}
            <label>Title<input required value={editJob.title} onChange={(e) => setEditJob({ ...editJob, title: e.target.value })} /></label>
            <label>Department<input value={editJob.department} onChange={(e) => setEditJob({ ...editJob, department: e.target.value })} /></label>
            <label>Location<input value={editJob.location} onChange={(e) => setEditJob({ ...editJob, location: e.target.value })} /></label>
            <label>Type<select value={editJob.employmentType} onChange={(e) => setEditJob({ ...editJob, employmentType: e.target.value })}><option value="full_time">Full-Time</option><option value="part_time">Part-Time</option><option value="internship">Internship</option><option value="contract">Contract</option><option value="remote">Remote</option></select></label>
            <label>Experience<input value={editJob.experience} onChange={(e) => setEditJob({ ...editJob, experience: e.target.value })} /></label>
            <label>Status<select value={editJob.status} onChange={(e) => setEditJob({ ...editJob, status: e.target.value })}><option value="draft">Draft</option><option value="open">Open</option><option value="closed">Closed</option></select></label>
            <label>Sort Order<input type="number" value={editJob.sortOrder ?? 0} onChange={(e) => setEditJob({ ...editJob, sortOrder: e.target.valueAsNumber || 0 })} /></label>
            <label><input type="checkbox" checked={editJob.isActive !== false} onChange={(e) => setEditJob({ ...editJob, isActive: e.target.checked })} /> Visible when open</label>
            <label>Deadline<input type="date" value={editJob.applicationDeadline?.slice(0, 10) || ""} onChange={(e) => setEditJob({ ...editJob, applicationDeadline: e.target.value || null })} /></label>
            <label>Description<textarea required rows={4} value={editJob.description} onChange={(e) => setEditJob({ ...editJob, description: e.target.value })} /></label>
            <label>Requirements (one per line)<textarea rows={4} value={Array.isArray(editJob.requirements) ? editJob.requirements.join("\n") : editJob.requirements} onChange={(e) => setEditJob({ ...editJob, requirements: e.target.value })} /></label>
            <div className="flex gap-2">
              <button disabled={jobsRes.saving}>Save job</button>
              <button type="button" onClick={() => setEditJob(null)}>Cancel</button>
            </div>
          </form>
        ) : (
          <div className="space-y-2">
            {jobsRes.notice}
            {can("career:manage") && (
              <button onClick={() => setEditJob({ title: "", department: "Operations", location: "Remote / India", employmentType: "full_time", experience: "", description: "", requirements: "", status: "draft", applicationDeadline: null })}>
                New Opening
              </button>
            )}
            {(jobsRes.result?.data || []).map((j) => (
              <div key={j._id} className="flex flex-wrap items-center gap-2 border-t py-2 text-sm">
                <span className="flex-1"><strong>{j.title}</strong> · {j.location} · {j.status}</span>
                {can("career:manage") && <button onClick={() => setEditJob(j)}>Edit</button>}
                {can("career:manage") && <button onClick={() => confirm("Delete opening?") && jobsRes.run(() => send(`/admin/jobs/${j._id}`, undefined, "DELETE"))}>Delete</button>}
              </div>
            ))}
            {jobsRes.result && !(jobsRes.result.data || []).length && <p>No job openings created yet.</p>}
          </div>
        )
      ) : (
        <div className="space-y-3">
          {appsRes.notice}
          {(appsRes.result?.data || []).map((a) => (
            <div key={a._id} className="rounded-xl border border-sand p-3 text-sm space-y-2">
              <div className="flex flex-wrap justify-between gap-2">
                <span><strong>{a.applicantName}</strong> ({a.email}) · {a.jobTitle}</span>
                <span className="text-xs uppercase">{a.referenceNumber} · {a.status}</span>
              </div>
              {a.coverLetter && <p className="text-xs text-charcoal">{a.coverLetter}</p>}
              <div className="flex flex-wrap items-center gap-2">
                {a.resumeMedia && (
                  <button type="button" onClick={() => downloadResume(a.resumeMedia, a.resumeFileName)}>
                    Download Resume ({a.resumeFileName || "file"})
                  </button>
                )}
                {can("career:manage") && (
                  <select aria-label="Application status"
                    value={a.status}
                    onChange={(e) => appsRes.run(() => send(`/admin/applications/${a._id}`, { status: e.target.value }, "PATCH"))}
                  >
                    {["new", "reviewing", "shortlisted", "rejected", "hired"].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          ))}
          {appsRes.result && !(appsRes.result.data || []).length && <p>No applications received yet.</p>}
        </div>
      )}
    </div>
  );
}

function EnquiriesTab() {
  const can = useAccess();
  const { result, notice, run } = useResource("/admin/enquiries");
  const [replyDraft, setReplyDraft] = useState({});
  return (
    <div className="space-y-3">
      {notice}
      {(result?.data || []).map((m) => (
        <div key={m._id} className="rounded-xl border border-sand p-4 text-sm space-y-2">
          <div className="flex flex-wrap justify-between gap-2">
            <strong>{m.subject}</strong>
            <span className="text-xs uppercase">{m.referenceNumber} · {m.status}</span>
          </div>
          <p className="text-xs text-charcoal">{m.name} · {m.email} {m.phone ? `· ${m.phone}` : ""}</p>
          <p>{m.message}</p>
          {can("enquiry:manage") && (
            <div className="space-y-2 pt-2">
              <textarea
                rows={2}
                placeholder="Internal note or response recorded..."
                value={replyDraft[m._id] ?? m.adminResponse ?? ""}
                onChange={(e) => setReplyDraft({ ...replyDraft, [m._id]: e.target.value })}
              />
              <div className="flex flex-wrap gap-2">
                <select aria-label="Enquiry status"
                  value={m.status}
                  onChange={(e) => run(() => send(`/admin/enquiries/${m._id}`, { status: e.target.value }, "PATCH"))}
                >
                  {["new", "read", "in_progress", "resolved", "closed"].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <button onClick={() => run(() => send(`/admin/enquiries/${m._id}`, { adminResponse: replyDraft[m._id] ?? m.adminResponse ?? "", status: "resolved" }, "PATCH"))}>
                  Save & Mark Resolved
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
      {result && !(result.data || []).length && <p>No contact enquiries yet.</p>}
    </div>
  );
}

function PartnersTab() {
  const can = useAccess();
  const { result, notice, run, saving } = useResource("/admin/partners");
  const [edit, setEdit] = useState(null);
  if (edit) {
    return (
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(() => send(edit._id ? `/admin/partners/${edit._id}` : "/admin/partners", edit, edit._id ? "PATCH" : "POST"))) setEdit(null);
        }}
      >
        {notice}
        <label>Name<input required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
        <label>Category<select value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}><option value="client">Client</option><option value="partner">Partner</option><option value="alliance">Alliance</option><option value="collaboration">Collaboration</option></select></label>
        <label>Logo URL<input value={edit.logoUrl} onChange={(e) => setEdit({ ...edit, logoUrl: e.target.value })} /></label>
        <label>Website URL<input value={edit.websiteUrl} onChange={(e) => setEdit({ ...edit, websiteUrl: e.target.value })} /></label>
        <label>Description<textarea rows={3} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></label>
        <label>Sort Order<input type="number" value={edit.sortOrder} onChange={(e) => setEdit({ ...edit, sortOrder: Number(e.target.value) || 0 })} /></label>
        <label><input type="checkbox" checked={edit.isActive !== false} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} /> Visible when published</label>
        <label>Status<select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        <div className="flex gap-2"><button disabled={saving}>Save</button><button type="button" onClick={() => setEdit(null)}>Cancel</button></div>
      </form>
    );
  }
  return (
    <div className="space-y-3">
      {notice}
      {can("content:create") && <button onClick={() => setEdit({ name: "", category: "partner", logoUrl: "", websiteUrl: "", description: "", sortOrder: 0, status: "draft" })}>New Partner</button>}
      {(result?.data || []).map((p) => (
        <div key={p._id} className="flex flex-wrap items-center gap-2 border-t py-2 text-sm">
          <span className="flex-1"><strong>{p.name}</strong> · {p.category} · {p.status}</span>
          {can("content:update") && <button onClick={() => setEdit(p)}>Edit</button>}
          {can("content:delete") && <button onClick={() => confirm("Delete partner?") && run(() => send(`/admin/partners/${p._id}`, undefined, "DELETE"))}>Delete</button>}
        </div>
      ))}
      {result && !(result.data || []).length && <p>No partners added yet.</p>}
    </div>
  );
}

function TestimonialsTab() {
  const can = useAccess();
  const { result, notice, run, saving } = useResource("/admin/testimonials");
  const [edit, setEdit] = useState(null);
  if (edit) {
    return (
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(() => send(edit._id ? `/admin/testimonials/${edit._id}` : "/admin/testimonials", edit, edit._id ? "PATCH" : "POST"))) setEdit(null);
        }}
      >
        {notice}
        <label>Customer Name<input required value={edit.customerName} onChange={(e) => setEdit({ ...edit, customerName: e.target.value })} /></label>
        <label>Role / City<input value={edit.roleOrCity} onChange={(e) => setEdit({ ...edit, roleOrCity: e.target.value })} /></label>
        <label>Quote<textarea required rows={3} value={edit.quote} onChange={(e) => setEdit({ ...edit, quote: e.target.value })} /></label>
        <label>Story (optional)<textarea rows={3} value={edit.story} onChange={(e) => setEdit({ ...edit, story: e.target.value })} /></label>
        <label>Rating (1-5)<input type="number" min={1} max={5} value={edit.rating} onChange={(e) => setEdit({ ...edit, rating: Number(e.target.value) || 5 })} /></label>
        <label>Sort Order<input type="number" value={edit.sortOrder ?? 0} onChange={(e) => setEdit({ ...edit, sortOrder: e.target.valueAsNumber || 0 })} /></label>
        <label>Avatar URL<input value={edit.avatarUrl} onChange={(e) => setEdit({ ...edit, avatarUrl: e.target.value })} /></label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(edit.isAuthorized)} onChange={(e) => setEdit({ ...edit, isAuthorized: e.target.checked })} /> Customer authorized photo use</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(edit.isFeatured)} onChange={(e) => setEdit({ ...edit, isFeatured: e.target.checked })} /> Feature on homepage</label>
        <label>Status<select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}><option value="draft">Draft</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
        <div className="flex gap-2"><button disabled={saving}>Save</button><button type="button" onClick={() => setEdit(null)}>Cancel</button></div>
      </form>
    );
  }
  return (
    <div className="space-y-3">
      {notice}
      {can("content:create") && <button onClick={() => setEdit({ customerName: "", roleOrCity: "", quote: "", story: "", rating: 5, avatarUrl: "", isAuthorized: false, isFeatured: false, status: "pending" })}>New Testimonial</button>}
      {(result?.data || []).map((t) => (
        <div key={t._id} className="flex flex-wrap items-center gap-2 border-t py-2 text-sm">
          <span className="flex-1"><strong>{t.customerName}</strong> · {t.rating}★ · {t.status} {t.isFeatured ? "· Featured" : ""}</span>
          {can("content:update") && <button onClick={() => setEdit(t)}>Edit</button>}
          {can("content:delete") && <button onClick={() => confirm("Delete testimonial?") && run(() => send(`/admin/testimonials/${t._id}`, undefined, "DELETE"))}>Delete</button>}
        </div>
      ))}
      {result && !(result.data || []).length && <p>No testimonials added yet.</p>}
    </div>
  );
}

function MediaTab() {
  const can = useAccess();
  const { result, notice, run, saving } = useResource("/admin/media");
  const [form, setForm] = useState({ title: "", kind: "image", url: "", alt: "" });
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [editing, setEditing] = useState(null);
  return (
    <div className="space-y-4">
      {notice}
      <p className="text-xs text-charcoal">
        Cloudinary: {result?.cloudinaryConfigured ? "Configured" : "Not configured (add external HTTPS URLs or set CLOUDINARY_* env vars on Render)"}
      </p>
      {can("media:manage") && (
        <form
          className="grid gap-2 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const element = e.currentTarget;
            if (await run(async () => {
              const payload = file ? {
                ...form,
                mimeType: file.type,
                originalName: file.name,
                fileDataBase64: await new Promise((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(reader.result);
                  reader.onerror = () => reject(new Error("Could not read media file"));
                  reader.readAsDataURL(file);
                }),
              } : form;
              await send("/admin/media", payload, "POST");
            })) {
              setForm({ title: "", kind: "image", url: "", alt: "" });
              setFile(null);
              element.reset();
            }
          }}
        >
          <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}><option value="image">Image</option><option value="banner">Banner</option><option value="video">Video</option><option value="document">Document</option></select>
          <input required={!file} aria-label="Media URL" placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <input placeholder="Alt text" value={form.alt} onChange={(e) => setForm({ ...form, alt: e.target.value })} />
          {result?.cloudinaryConfigured && <label>Upload file (under 3 MB)
            <input type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.pdf" onChange={(e) => {
              const selected = e.target.files[0];
              if (selected?.size > 3 * 1024 * 1024 - 1024) {
                setFileError("Choose a file under 3 MB.");
                setFile(null);
                e.target.value = "";
              } else {
                setFileError("");
                setFile(selected || null);
              }
            }} />
          </label>}
          {fileError && <p role="alert">{fileError}</p>}
          <button disabled={saving} className="sm:col-span-2">Add Media Asset</button>
        </form>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(result?.data || []).map((m) => (
          <div key={m._id} className="rounded-2xl border border-sand p-3 text-xs space-y-2">
            {m.kind === "image" || m.kind === "banner" ? <img src={m.url} alt={m.alt || m.title} className="h-28 w-full rounded-xl object-cover bg-oat" /> : <p className="rounded-xl bg-oat p-3 uppercase">{m.kind}</p>}
            {editing?._id === m._id ? (
              <form className="grid gap-2" onSubmit={async (e) => {
                e.preventDefault();
                if (await run(() => send(`/admin/media/${m._id}`, { title: editing.title, alt: editing.alt }, "PATCH"))) setEditing(null);
              }}>
                <label>Media title<input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></label>
                <label>Media alt text<input value={editing.alt} onChange={(e) => setEditing({ ...editing, alt: e.target.value })} /></label>
                <button disabled={saving}>Save media</button>
                <button type="button" onClick={() => setEditing(null)}>Cancel</button>
              </form>
            ) : <p className="font-semibold truncate">{m.title}</p>}
            <input readOnly value={m.url} className="text-[11px]" />
            {can("media:manage") && editing?._id !== m._id && (
              <div className="flex gap-2">
                <button onClick={() => setEditing(m)}>Edit</button>
                <button onClick={() => confirm("Remove media record?") && run(() => send(`/admin/media/${m._id}`, undefined, "DELETE"))}>Delete</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {result && !(result.data || []).length && <p>No media assets yet.</p>}
    </div>
  );
}

function JsonGroupTab({ group }) {
  const can = useAccess();
  const { result, notice, run, saving } = useResource(`/admin/cms-settings/${group}`);
  const [raw, setRaw] = useState(null);
  const current = raw ?? (result?.data ? JSON.stringify(result.data, null, 2) : "");
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          const parsed = JSON.parse(current);
          if (await run(() => send(`/admin/cms-settings/${group}`, parsed, "PATCH"))) setRaw(null);
        } catch {
          alert("Invalid JSON syntax.");
        }
      }}
    >
      {notice}
      <p className="text-xs text-charcoal">
        Edit structured <strong>{group}</strong> configuration (saved live to MongoDB without redeploying).
      </p>
      <textarea aria-label={group + " configuration"} rows={14} value={current} onChange={(e) => setRaw(e.target.value)} className="font-mono text-xs" readOnly={!can("content:update") && !can("settings:update")} />
      <button disabled={saving || !result || (!can("content:update") && !can("settings:update"))}>Save {group}</button>
    </form>
  );
}

const MODULES = [
  { id: "blogs", label: "Blogs" },
  { id: "careers", label: "Careers & Apps" },
  { id: "enquiries", label: "Enquiries" },
  { id: "partners", label: "Clients & Partners" },
  { id: "testimonials", label: "Testimonials" },
  { id: "media", label: "Media Library" },
  { id: "about", label: "About Us" },
  { id: "navigation", label: "Nav & Footer" },
  { id: "seo", label: "SEO Settings" },
];

export default function AdminCmsSuite() {
  const [tab, setTab] = useState("blogs");
  return (
    <Panel title="Dynamic CMS Hub">
      <div className="mb-4 flex flex-wrap gap-1.5">
        {MODULES.map((m) => (
          <button key={m.id} aria-pressed={tab === m.id} onClick={() => setTab(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      {tab === "blogs" && <BlogsTab />}
      {tab === "careers" && <CareersTab />}
      {tab === "enquiries" && <EnquiriesTab />}
      {tab === "partners" && <PartnersTab />}
      {tab === "testimonials" && <TestimonialsTab />}
      {tab === "media" && <MediaTab />}
      {tab === "about" && <JsonGroupTab group="about" />}
      {tab === "navigation" && <JsonGroupTab group="navigation" />}
      {tab === "seo" && <JsonGroupTab group="seo" />}
    </Panel>
  );
}
