import { describe, expect, it } from "vitest";
import { isValidPhone, phoneToEmail } from "@/lib/phone";

describe("phone login", () => {
  it("accepts a 10-digit number starting with 09", () => {
    expect(isValidPhone("0933 112 233")).toBe(true);
  });
  it("rejects numbers that do not start with 09", () => {
    expect(isValidPhone("0812345678")).toBe(false);
  });
  it("maps the same phone to the same sign-in address regardless of spaces", () => {
    expect(phoneToEmail("0933 112 233")).toBe(phoneToEmail("0933112233"));
  });
});
