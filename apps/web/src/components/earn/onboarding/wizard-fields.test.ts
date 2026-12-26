// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { parseAddressString } from "./wizard-fields";

describe("parseAddressString", () => {
  it("reads the state tied to the ZIP instead of a street suffix", () => {
    expect(parseAddressString("123 Main St, Little Rock, AR 72201")).toEqual({
      city: "Little Rock",
      state: "AR",
      streetAddress: "123 Main St",
      zip: "72201",
    });
    expect(parseAddressString("500 Oak Dr, Conway, AR 72032")).toEqual({
      city: "Conway",
      state: "AR",
      streetAddress: "500 Oak Dr",
      zip: "72032",
    });
  });

  it("ignores two-letter street words when there is no state", () => {
    expect(parseAddressString("123 Main St")).toEqual({
      city: "",
      state: "",
      streetAddress: "123 Main St",
      zip: "",
    });
  });

  it("accepts a trailing state with no ZIP", () => {
    expect(parseAddressString("123 Main St, Little Rock, AR")).toEqual({
      city: "Little Rock",
      state: "AR",
      streetAddress: "123 Main St",
      zip: "",
    });
  });
});
