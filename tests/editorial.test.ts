import { describe, expect, it } from "vitest";
import { dateOnly, formatDate } from "../src/lib/dates";
import { escapeXml } from "../src/lib/xml";

describe("publication dates and RSS", () => {
  it("formats original calendar days in UTC rather than the host timezone", () => {
    const date = new Date("2023-05-02T00:00:00Z");
    expect(dateOnly(date)).toBe("2023-05-02");
    expect(formatDate(date)).toBe("02 May 2023");
  });
  it("escapes titles and descriptions in XML without losing Chinese", () => {
    expect(escapeXml('C & Python <笔记> "引用"')).toBe("C &amp; Python &lt;笔记&gt; &quot;引用&quot;");
  });
});
