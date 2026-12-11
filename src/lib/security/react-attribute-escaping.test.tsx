import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

// Evidence for the OWASP ZAP rule 10031 ("User Controllable HTML Element Attribute"), accepted in
// .zap/rules.tsv: user input that comes back in an attribute (e.g. the e-mail address in the
// login form's `defaultValue`) is escaped by React, so it cannot break out of the attribute.
describe("React attribute escaping", () => {
  const attack = `"><script>alert(1)</script><x a="`;

  it("escapes quotes and tags in an input value", () => {
    const html = renderToStaticMarkup(<input defaultValue={attack} name="email" />);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&quot;&gt;&lt;script&gt;");
  });

  it("escapes quotes and tags in other attributes", () => {
    const html = renderToStaticMarkup(<p title={attack} data-x={attack} aria-label={attack} />);
    expect(html).not.toContain("<script>");
    expect(html).not.toMatch(/="[^"]*"><script/);
  });
});
