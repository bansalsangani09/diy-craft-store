"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

const TYPE_LABELS = {
  full_time: "Full-Time",
  part_time: "Part-Time",
  internship: "Internship",
  contract: "Contract",
  remote: "Remote",
};

export default function CareersPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [form, setForm] = useState({
    applicantName: "",
    email: "",
    phone: "",
    portfolioUrl: "",
    coverLetter: "",
  });
  const [resume, setResume] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });

  useEffect(() => {
    apiRequest("/cms/jobs")
      .then((res) => setJobs(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return setResume(null);
    if (file.size > 2 * 1024 * 1024) {
      setStatus({ type: "error", text: "Resume file must be under 2 MB." });
      event.target.value = "";
      return setResume(null);
    }
    const reader = new FileReader();
    reader.onload = () => {
      setResume({
        fileName: file.name,
        mimeType: file.type || "application/pdf",
        dataBase64: String(reader.result || ""),
      });
      setStatus({ type: "", text: "" });
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setStatus({ type: "", text: "" });
    try {
      const res = await apiRequest("/careers/apply", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          jobId: selectedJob?._id || null,
          jobTitle: selectedJob?.title || "General Application",
          resume,
        }),
      });
      setStatus({ type: "success", text: res.message || "Application submitted." });
      setForm({ applicantName: "", email: "", phone: "", portfolioUrl: "", coverLetter: "" });
      setResume(null);
      setSelectedJob(null);
    } catch (err) {
      setStatus({ type: "error", text: err.message || "Could not submit application." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
      <header className="border-b border-sand pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">Careers</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-espresso">Build with Hunarloom</h1>
        <p className="mt-2 max-w-2xl text-sm text-charcoal sm:text-base">
          Explore open positions and internships. Resumes are stored privately and visible only to
          authorized Hunarloom staff.
        </p>
      </header>

      <section>
        <h2 className="font-serif text-2xl font-semibold text-espresso">Open Positions</h2>
        {loading ? (
          <div className="mt-4 h-40 animate-pulse rounded-3xl bg-oat" />
        ) : jobs.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-sand bg-white px-6 py-12 text-center shadow-card">
            <h3 className="font-serif text-xl font-semibold text-espresso">
              No open positions right now
            </h3>
            <p className="mt-2 text-sm text-charcoal">
              We do not have active listings at the moment, but you are welcome to share a general
              application below for future opportunities.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {jobs.map((job) => (
              <article
                key={job._id}
                className="rounded-3xl border border-sand bg-white p-6 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-clay-soft px-3 py-1 font-semibold text-clay-dark">
                        {TYPE_LABELS[job.employmentType] || job.employmentType}
                      </span>
                      <span className="rounded-full bg-oat px-3 py-1 font-medium text-espresso">
                        {job.department}
                      </span>
                      <span className="text-charcoal">{job.location}</span>
                    </div>
                    <h3 className="mt-2 font-serif text-2xl font-semibold text-espresso">
                      {job.title}
                    </h3>
                    {job.experience && (
                      <p className="mt-1 text-xs text-charcoal">Experience: {job.experience}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedJob(job);
                      document.getElementById("career-form")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-linen hover:bg-clay"
                  >
                    Apply Now
                  </button>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm text-charcoal">{job.description}</p>
                {job.requirements?.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-charcoal">
                    {job.requirements.map((req, idx) => (
                      <li key={idx}>{req}</li>
                    ))}
                  </ul>
                )}
                {job.applicationDeadline && (
                  <p className="mt-3 text-xs font-medium text-clay-dark">
                    Apply by: {new Date(job.applicationDeadline).toLocaleDateString("en-IN")}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section
        id="career-form"
        className="rounded-3xl border border-sand bg-white p-6 shadow-card sm:p-8"
      >
        <h2 className="font-serif text-2xl font-semibold text-espresso">
          {selectedJob ? `Apply for ${selectedJob.title}` : "Submit a General Application"}
        </h2>
        {selectedJob && (
          <button
            type="button"
            onClick={() => setSelectedJob(null)}
            className="mt-1 text-xs font-semibold text-clay underline"
          >
            Switch to general application
          </button>
        )}

        {status.text && (
          <p
            role="status"
            className={`mt-4 rounded-2xl px-4 py-3 text-sm ${
              status.type === "error"
                ? "bg-clay-soft text-clay-dark"
                : "bg-sage-soft text-sage-dark"
            }`}
          >
            {status.text}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-espresso">
            Full Name *
            <input
              required
              value={form.applicantName}
              onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
              className="mt-1 block w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="text-sm font-medium text-espresso">
            Email *
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 block w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="text-sm font-medium text-espresso">
            Phone
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 block w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="text-sm font-medium text-espresso">
            Portfolio / LinkedIn URL
            <input
              type="url"
              placeholder="https://"
              value={form.portfolioUrl}
              onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
              className="mt-1 block w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="text-sm font-medium text-espresso sm:col-span-2">
            Resume (PDF, DOC, DOCX · max 2 MB)
            <input
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileChange}
              className="mt-1 block w-full rounded-xl border border-sand bg-linen px-3.5 py-2 text-sm"
            />
            {resume && (
              <span className="mt-1 block text-xs text-sage-dark">Selected: {resume.fileName}</span>
            )}
          </label>
          <label className="text-sm font-medium text-espresso sm:col-span-2">
            Why Hunarloom? (Cover Letter)
            <textarea
              rows={4}
              value={form.coverLetter}
              onChange={(e) => setForm({ ...form, coverLetter: e.target.value })}
              className="mt-1 block w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
            />
          </label>
          <div className="sm:col-span-2">
            <button
              disabled={submitting}
              className="rounded-full bg-espresso px-7 py-3 text-sm font-semibold text-linen hover:bg-clay disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
