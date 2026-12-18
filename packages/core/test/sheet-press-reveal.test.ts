// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { attachSheet } from "../src/foundation/popups/sheet"

class NoopResizeObserver {
  observe() {}
  disconnect() {}
}

globalThis.ResizeObserver ??= NoopResizeObserver as never

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

function setup() {
  const host = document.body.appendChild(document.createElement("div"))
  const el = host.appendChild(document.createElement("div"))
  const area = el.appendChild(document.createElement("div"))
  const button = area.appendChild(document.createElement("button"))
  const scrollBy = vi.fn()
  Object.defineProperties(area, {
    scrollHeight: { value: 400 },
    clientHeight: { value: 200 },
    scrollTop: { value: 0, writable: true },
  })
  area.scrollBy = scrollBy
  area.getBoundingClientRect = () => new DOMRect(0, 0, 300, 200)
  el.getBoundingClientRect = () => new DOMRect(0, 0, 300, 200)
  button.getBoundingClientRect = () => new DOMRect(0, 190, 100, 30)
  vi.stubGlobal("getComputedStyle", (target: Element) => ({
    overflowY: target === area ? "auto" : "visible",
    overflowX: "visible",
  }))
  const sheet = attachSheet(el, {
    host,
    side: () => "right",
    snapPoints: () => [1],
    snapPoint: () => 1,
    dismissible: () => true,
    expandOnScroll: () => false,
    canMouseDrag: () => false,
    driver: () => "pointer",
    onSnap: () => {},
    onRest: () => {},
    onDismiss: () => {},
    onDismissAttempt: () => {},
    onDragChange: () => {},
    onLayout: () => {},
  })
  return { el, button, scrollBy, destroy: () => sheet.destroy() }
}

function pointer(type: string, pointerType: string, pointerId = 1) {
  const event = new Event(type, { bubbles: true })
  Object.defineProperties(event, {
    pointerType: { value: pointerType },
    pointerId: { value: pointerId },
  })
  return event
}

test("mouse press skips focus reveal while keyboard and touch still reveal", () => {
  const { el, button, scrollBy, destroy } = setup()

  button.dispatchEvent(pointer("pointerdown", "mouse"))
  button.focus()
  expect(scrollBy).not.toHaveBeenCalled()

  document.dispatchEvent(pointer("pointerup", "mouse"))
  button.blur()
  button.focus()
  expect(scrollBy).toHaveBeenCalledOnce()

  scrollBy.mockClear()
  button.dispatchEvent(pointer("pointerdown", "mouse", 2))
  window.dispatchEvent(new Event("blur"))
  button.blur()
  button.focus()
  expect(scrollBy).toHaveBeenCalledOnce()

  scrollBy.mockClear()
  button.dispatchEvent(pointer("pointerdown", "touch", 3))
  button.blur()
  button.focus()
  expect(scrollBy).toHaveBeenCalledOnce()
  expect(el.isConnected).toBe(true)
  destroy()
})
