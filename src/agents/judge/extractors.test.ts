import { describe, expect, it } from "vitest";
import { extractText, TEXT_CAP_BYTES } from "./extractors.js";
import { minimalDocx, minimalPdf, multiPagePdf, PNG_1X1 } from "./test-fixtures.js";

describe("extractText (seam 2)", () => {
	it("extracts the embedded text of a generated PDF", async () => {
		const result = await extractText({
			path: "downloads/invoice.pdf",
			mime: "application/pdf",
			bytes: minimalPdf("Invoice INV-2026-09 September 2026"),
		});
		expect(result.error).toBeUndefined();
		expect(result.text).toContain("INV-2026-09");
		expect(result.text).toContain("September 2026");
		expect(result.mime).toBe("application/pdf");
	});

	it("merges the text of every PDF page in page order", async () => {
		const result = await extractText({
			path: "downloads/statement.pdf",
			mime: "application/pdf",
			bytes: multiPagePdf(["Page one opening", "Page two middle", "Page three closing"]),
		});
		expect(result.error).toBeUndefined();
		const positions = ["opening", "middle", "closing"].map((word) => result.text.indexOf(word));
		expect(positions.every((p) => p >= 0)).toBe(true);
		expect(positions).toEqual([...positions].sort((a, b) => a - b));
	});

	it("leaves the caller's PDF bytes intact (the parser gets its own copy)", async () => {
		const bytes = minimalPdf("Invoice INV-2026-09");
		const expectedLength = bytes.byteLength;
		const before = Buffer.from(bytes).toString("base64");
		await extractText({ path: "downloads/invoice.pdf", mime: "application/pdf", bytes });
		expect((bytes.buffer as ArrayBuffer & { detached?: boolean }).detached).toBe(false);
		expect(bytes.buffer.byteLength).toBe(expectedLength);
		expect(bytes.byteLength).toBe(expectedLength);
		expect(Buffer.from(bytes).toString("base64")).toBe(before);
		const again = await extractText({ path: "downloads/invoice.pdf", bytes });
		expect(again.text).toContain("INV-2026-09");
	});

	it("extracts a PDF from a Uint8Array view with non-zero byteOffset without detaching or mutating its ArrayBuffer", async () => {
		const pdf = minimalPdf("Offset buffer check");
		const pad = 16;
		const backing = new ArrayBuffer(pdf.byteLength + pad * 2);
		const full = new Uint8Array(backing);
		full.fill(0xaa);
		full.set(pdf, pad);
		const view = new Uint8Array(backing, pad, pdf.byteLength);
		const snapshot = Buffer.from(full).toString("base64");

		const result = await extractText({
			path: "downloads/offset.pdf",
			mime: "application/pdf",
			bytes: view,
		});
		expect(result.error).toBeUndefined();
		expect(result.text).toContain("Offset buffer check");
		expect((backing as ArrayBuffer & { detached?: boolean }).detached).toBe(false);
		expect(backing.byteLength).toBe(pdf.byteLength + pad * 2);
		expect(Buffer.from(full).toString("base64")).toBe(snapshot);
	});

	it("returns empty text without error for a valid blank PDF", async () => {
		const result = await extractText({
			path: "downloads/blank.pdf",
			mime: "application/pdf",
			bytes: minimalPdf(""),
		});
		expect(result).toEqual({ text: "", mime: "application/pdf" });
	});

	it("extracts multiple multi-page PDFs concurrently without cross-talk", async () => {
		const docs = [
			multiPagePdf(["Alpha page one", "Alpha page two"]),
			multiPagePdf(["Beta page one", "Beta page two", "Beta page three"]),
		];
		const results = await Promise.all(
			docs.map((bytes, i) =>
				extractText({
					path: `downloads/doc-${i}.pdf`,
					mime: "application/pdf",
					bytes,
				}),
			),
		);
		expect(results[0]?.error).toBeUndefined();
		expect(results[0]?.text).toContain("Alpha page one");
		expect(results[0]?.text).toContain("Alpha page two");
		expect(results[0]?.text).not.toContain("Beta");

		expect(results[1]?.error).toBeUndefined();
		const betaPositions = ["Beta page one", "Beta page two", "Beta page three"].map(
			(s) => results[1]?.text.indexOf(s) ?? -1,
		);
		expect(betaPositions.every((p) => p >= 0)).toBe(true);
		expect(betaPositions).toEqual([...betaPositions].sort((a, b) => a - b));
		expect(results[1]?.text).not.toContain("Alpha");
	});

	it("infers the type from the extension when mime is missing", async () => {
		const result = await extractText({ path: "downloads/x.pdf", bytes: minimalPdf("Hello") });
		expect(result.mime).toBe("application/pdf");
		expect(result.text).toContain("Hello");
	});

	it("turns a CSV into its first 50 rows as text", async () => {
		const rows = ["id,amount", ...Array.from({ length: 80 }, (_, i) => `${i + 1},${i * 10}`)];
		const result = await extractText({
			path: "downloads/report.csv",
			mime: "text/csv",
			bytes: new TextEncoder().encode(rows.join("\n")),
		});
		expect(result.error).toBeUndefined();
		const lines = result.text.split("\n");
		expect(lines).toHaveLength(50);
		expect(lines[0]).toBe("id, amount");
		expect(lines[1]).toBe("1, 0");
	});

	it("returns text/* as-is", async () => {
		const result = await extractText({
			path: "downloads/notes.txt",
			mime: "text/plain",
			bytes: new TextEncoder().encode("plain text body"),
		});
		expect(result.text).toBe("plain text body");
	});

	it("returns empty text for images, keeping the mime", async () => {
		const result = await extractText({
			path: "downloads/a.png",
			mime: "image/png",
			bytes: PNG_1X1,
		});
		expect(result).toEqual({ text: "", mime: "image/png" });
	});

	it("never throws: a corrupt PDF yields empty text and an error", async () => {
		const result = await extractText({
			path: "downloads/bad.pdf",
			mime: "application/pdf",
			bytes: new TextEncoder().encode("%PDF-1.4 this is not really a pdf"),
		});
		expect(result.text).toBe("");
		expect(result.error).toMatch(/.+/);
	});

	it("never throws: an empty PDF buffer yields empty text and an error", async () => {
		const result = await extractText({
			path: "downloads/empty.pdf",
			mime: "application/pdf",
			bytes: new Uint8Array(0),
		});
		expect(result.text).toBe("");
		expect(result.mime).toBe("application/pdf");
		expect(result.error).toMatch(/.+/);
	});

	it("keeps extracting valid PDFs after a corrupt PDF fails", async () => {
		const bad = await extractText({
			path: "downloads/bad.pdf",
			mime: "application/pdf",
			bytes: new TextEncoder().encode("%PDF-1.4 broken"),
		});
		expect(bad.text).toBe("");
		expect(bad.error).toMatch(/.+/);

		const good = await extractText({
			path: "downloads/ok.pdf",
			mime: "application/pdf",
			bytes: minimalPdf("Recovered after corrupt PDF"),
		});
		expect(good.error).toBeUndefined();
		expect(good.text).toContain("Recovered after corrupt PDF");
	});

	it("extracts text from a valid DOCX file in paragraph order", async () => {
		const bytes = minimalDocx([
			"Invoice Summary INV-2026-09",
			"Total due: 120.00 EUR",
			"Thank you for your business.",
		]);
		const result = await extractText({
			path: "downloads/summary.docx",
			mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
			bytes,
		});
		expect(result.error).toBeUndefined();
		expect(result.mime).toBe(
			"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
		);
		const positions = ["INV-2026-09", "120.00 EUR", "Thank you"].map((s) => result.text.indexOf(s));
		expect(positions.every((p) => p >= 0)).toBe(true);
		expect(positions).toEqual([...positions].sort((a, b) => a - b));
	});

	it("infers DOCX MIME from the extension and handles non-zero byteOffset views", async () => {
		const docx = minimalDocx(["Offset DOCX payload"]);
		const pad = 12;
		const backing = new ArrayBuffer(docx.byteLength + pad * 2);
		const full = new Uint8Array(backing);
		full.set(docx, pad);
		const view = new Uint8Array(backing, pad, docx.byteLength);

		const result = await extractText({ path: "downloads/report.docx", bytes: view });
		expect(result.error).toBeUndefined();
		expect(result.mime).toBe(
			"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
		);
		expect(result.text).toContain("Offset DOCX payload");
	});

	it("caps extracted DOCX text at 20 kB", async () => {
		const result = await extractText({
			path: "downloads/large.docx",
			bytes: minimalDocx(["a".repeat(TEXT_CAP_BYTES * 2)]),
		});
		expect(result.error).toBeUndefined();
		expect(result.text.length).toBeLessThanOrEqual(TEXT_CAP_BYTES);
		expect(result.truncated).toBe(true);
	});

	it("never throws: a DOCX whose document.xml lacks a root element yields empty text and an error", async () => {
		const result = await extractText({
			path: "downloads/no-root.docx",
			mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
			bytes: minimalDocx([], '<?xml version="1.0" encoding="UTF-8"?>'),
		});
		expect(result.text).toBe("");
		expect(result.mime).toBe(
			"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
		);
		expect(result.error).toMatch(/.+/);
	});

	it("never throws: a corrupt DOCX yields empty text and an error", async () => {
		const result = await extractText({
			path: "downloads/bad.docx",
			mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
			bytes: new TextEncoder().encode("not a zip"),
		});
		expect(result.text).toBe("");
		expect(result.error).toMatch(/.+/);
	});

	it("returns empty text for unknown binary without throwing", async () => {
		const result = await extractText({
			path: "downloads/blob.bin",
			mime: "application/octet-stream",
			bytes: Uint8Array.from([0, 1, 2, 255]),
		});
		expect(result.text).toBe("");
		expect(result.mime).toBe("application/octet-stream");
	});

	it("caps extracted text at 20 kB", async () => {
		const result = await extractText({
			path: "downloads/big.txt",
			mime: "text/plain",
			bytes: new TextEncoder().encode("x".repeat(TEXT_CAP_BYTES * 2)),
		});
		expect(result.text.length).toBeLessThanOrEqual(TEXT_CAP_BYTES);
		expect(result.truncated).toBe(true);
	});
});
