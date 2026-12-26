// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getCoverCrop, PhotoThumbnail } from "./photo-thumbnail";

const photo = () => new File(["fake"], "driveway.jpg", { type: "image/jpeg" });

describe("getCoverCrop", () => {
  it("crops the sides of a wide photo into a square", () => {
    expect(getCoverCrop(400, 200, 100, 100)).toEqual({
      height: 200,
      width: 200,
      x: 100,
      y: 0,
    });
  });

  it("crops the top and bottom of a tall photo into a square", () => {
    expect(getCoverCrop(300, 900, 150, 150)).toEqual({
      height: 300,
      width: 300,
      x: 0,
      y: 300,
    });
  });
});

describe("PhotoThumbnail", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows the file name when the browser cannot draw previews", async () => {
    vi.stubGlobal("createImageBitmap", null);
    render(<PhotoThumbnail file={photo()} label="driveway.jpg" />);
    const canvas = screen.getByTestId("pressure-washing-photo-canvas");
    await waitFor(() => {
      expect(canvas.dataset.state).toBe("unsupported");
    });
    expect(screen.getByText("driveway.jpg")).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
  });

  it("draws the bitmap onto the canvas and frees it right after", async () => {
    const close = vi.fn();
    const drawImage = vi.fn();
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.resolve({ close, height: 200, width: 400 }))
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage,
    } as unknown as CanvasRenderingContext2D);

    const { unmount } = render(
      <PhotoThumbnail file={photo()} label="driveway.jpg" />
    );
    const canvas = screen.getByTestId("pressure-washing-photo-canvas");
    await waitFor(() => {
      expect(canvas.dataset.state).toBe("ready");
    });
    expect(drawImage).toHaveBeenCalledTimes(1);
    unmount();
    expect(close).toHaveBeenCalledTimes(1);
  });
});
