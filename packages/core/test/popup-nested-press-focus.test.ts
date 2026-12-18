// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { createStore } from "../src/foundation/kernel/store"
import { createPopupLayer, modalTriple } from "../src/foundation/popups/popup"

Element.prototype.getAnimations ??= () => []
document.head.append(
  Object.assign(document.createElement("style"), {
    textContent: "[popover] { display: block !important }",
  })
)

const cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup())
  document.body.replaceChildren()
})

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

test("opening a popup on pointerdown keeps focus that a portalled nested popup took before the next frame", async () => {
  const trigger = document.body.appendChild(document.createElement("button"))
  const parentEl = document.body.appendChild(document.createElement("div"))
  const parentItem = parentEl.appendChild(document.createElement("button"))
  const childEl = document.body.appendChild(document.createElement("div"))
  const childInput = childEl.appendChild(document.createElement("input"))

  const parentStore = createStore({ open: false, mounted: false }, [])
  const parent = createPopupLayer({
    preset: "popover",
    store: parentStore,
    trigger: () => trigger,
    close: () => parentStore.set({ open: false }),
    modal: () => modalTriple(false),
  })
  const childStore = createStore({ open: false, mounted: false }, [])
  const child = createPopupLayer({
    preset: "popover",
    store: childStore,
    trigger: () => parentItem,
    parent: () => parent.layer(),
    close: () => childStore.set({ open: false }),
    modal: () => modalTriple(false),
  })
  cleanups.push(
    child.bind(childEl, { initialFocus: () => childInput }),
    parent.bind(parentEl, { initialFocus: () => parentItem })
  )

  parent.opening("pointer", new Event("pointerdown"))
  parentStore.set({ open: true })

  child.opening("keyboard")
  childStore.set({ open: true })
  childInput.focus()
  expect(document.activeElement).toBe(childInput)

  await nextFrame()
  await nextFrame()
  expect(document.activeElement).toBe(childInput)
})
