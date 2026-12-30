function retry() {
  if (location.pathname === "/offline.html") location.replace("/");
  else location.reload();
}
document.querySelector("button").onclick = retry;
window.addEventListener("online", retry);
for (const slug of ["about", "shipping", "returns", "faq", "privacy", "terms"]) {
  const saved = localStorage.getItem("craft:reading:" + slug);
  if (!saved) continue;
  const link = document.createElement("a");
  link.href = "/" + slug;
  link.textContent = slug === "faq" ? "FAQ" : slug[0].toUpperCase() + slug.slice(1);
  document.querySelector("nav").append(link);
  if (location.pathname === link.pathname) {
    document.querySelector("article").textContent = "Saved copy · " + link.textContent + "\n\n" + saved.replace(/Craft (?:&(?:amp;)?|and) Create/gi, "Hunarloom");
  }
}
