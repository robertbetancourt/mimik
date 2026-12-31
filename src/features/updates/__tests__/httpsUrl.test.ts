import { assertHttpsUrl, isValidHttpsUrl, openHttpsUrl } from "../httpsUrl";

describe("httpsUrl", () => {
  it("accepts valid https:// URLs", () => {
    expect(
      isValidHttpsUrl(
        "https://github.com/robertbetancourt/Mimik-Releases/raw/main/releases/Mimik-arm64.apk",
      ),
    ).toBe(true);
    expect(
      isValidHttpsUrl(
        "https://raw.githubusercontent.com/robertbetancourt/Mimik-Releases/main/version.json",
      ),
    ).toBe(true);
    expect(assertHttpsUrl("  https://example.com/app.apk  ")).toBe(
      "https://example.com/app.apk",
    );
  });

  it.each([
    "http://example.com/Mimik-arm64.apk",
    "http://github.com/robertbetancourt/Mimik-Releases/raw/main/releases/Mimik-arm64.apk",
    "javascript:alert(1)",
    "file:///sdcard/Download/Mimik.apk",
    "intent://scan/#Intent;scheme=zxing;end",
    "ftp://example.com/app.apk",
    "https://user:pass@example.com/app.apk",
    "https://",
    "not-a-url",
    "",
  ])("rejects non-HTTPS or unsafe URL: %s", (badUrl) => {
    expect(isValidHttpsUrl(badUrl)).toBe(false);
    expect(() => assertHttpsUrl(badUrl)).toThrow(/https:\/\//i);
  });

  it("opens valid https:// URLs using the provided opener", async () => {
    const opener = jest.fn().mockResolvedValue(undefined);
    const ok = await openHttpsUrl(
      "https://github.com/robertbetancourt/Mimik-Releases/raw/main/releases/Mimik-arm64.apk",
      opener,
    );

    expect(ok).toBe(true);
    expect(opener).toHaveBeenCalledTimes(1);
    expect(opener).toHaveBeenCalledWith(
      "https://github.com/robertbetancourt/Mimik-Releases/raw/main/releases/Mimik-arm64.apk",
    );
  });

  it("blocks http:// and other schemes before calling the opener", async () => {
    const opener = jest.fn().mockResolvedValue(undefined);

    expect(await openHttpsUrl("http://example.com/Mimik.apk", opener)).toBe(false);
    expect(await openHttpsUrl("javascript:alert(1)", opener)).toBe(false);
    expect(await openHttpsUrl("intent://evil", opener)).toBe(false);
    expect(opener).not.toHaveBeenCalled();
  });
});
