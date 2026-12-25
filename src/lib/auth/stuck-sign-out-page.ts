/**
 * The page for a sign-out that cannot be completed because the marker cookie stays (design offline
 * 8.5, mockup `g1-aanmelden.html?state=vaste-pagina`). Fixed HTML: no script and nothing of an
 * account. It does not claim that the phone has been wiped, because the server cannot know.
 */
import { telHref } from "@/lib/phone";

import { LOGIN_SIGNED_OUT_PATH } from "./routes";

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (character) => ENTITIES[character]);
}

const STYLE = `
body{margin:0;background:#f8fafc;color:#0f172a;font-family:system-ui,sans-serif;line-height:1.5}
main{max-width:24rem;margin:0 auto;padding:2.5rem 1rem}
.company{text-align:center;font-weight:600}
.box{margin-top:1.5rem;padding:1.5rem;background:#fff;border:1px solid #cbd5e1;border-radius:.5rem}
h1{margin:0;font-size:1.25rem}
a{display:flex;align-items:center;justify-content:center;min-height:2.75rem;margin-top:.75rem;border:1px solid #cbd5e1;border-radius:.375rem;color:#0f172a;font-weight:600;text-decoration:none}
a.main{border-color:#0f172a;background:#0f172a;color:#fff}
a:focus-visible{outline:2px solid #0f172a;outline-offset:2px}
`;

export function stuckSignOutPage({
  companyName,
  companyPhone,
}: {
  companyName?: string;
  companyPhone?: string;
}): string {
  const company = companyName ? `<p class="company">${escapeHtml(companyName)}</p>` : "";
  const call = companyPhone ? `<a href="${escapeHtml(telHref(companyPhone))}">Bel kantoor</a>` : "";
  return `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Uitloggen is nog niet helemaal klaar</title>
<style>${STYLE}</style>
</head>
<body>
<main>
${company}
<div class="box">
<h1>Uitloggen is nog niet helemaal klaar</h1>
<p>De app kon het uitloggen niet afronden. Tik op <strong>Opnieuw proberen</strong>. Lukt het niet, sluit de app dan helemaal en open ze opnieuw. Lukt het dan nog niet, bel kantoor.</p>
<a class="main" href="${LOGIN_SIGNED_OUT_PATH}">Opnieuw proberen</a>
${call}
</div>
</main>
</body>
</html>`;
}
