// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { menu } from "../src/components/menu/menu"
import { mount } from "../src/testing/mount"

afterEach(() => {
  document.body.replaceChildren()
})

function pointer(type: string, clientX: number, clientY: number) {
  const event = new MouseEvent(type, {
    bubbles: type === "pointermove",
    clientX,
    clientY,
  })
  Object.defineProperty(event, "pointerType", { value: "mouse" })
  return event
}

test("a pointerleave at the same coordinates keeps the highlight and focus", async () => {
  const view = mount(
    menu,
    {},
    `<div><trigger>Actions</trigger><content><item value="rename">Rename</item><item value="delete">Delete</item></content></div>`
  )
  await view.click(view.part("trigger")!)
  const content = view.part("content")!
  const rename = content.querySelector('[role="menuitem"]') as HTMLElement

  rename.dispatchEvent(pointer("pointermove", 100, 120))
  expect(view.state.highlighted).not.toBe(null)
  expect(document.activeElement).toBe(rename)
  const highlighted = view.state.highlighted

  content.dispatchEvent(pointer("pointerleave", 100, 120))
  expect(view.state.highlighted).toBe(highlighted)
  expect(document.activeElement).toBe(rename)

  content.dispatchEvent(pointer("pointerleave", 20, 20))
  expect(view.state.highlighted).toBe(null)
  view.unmount()
})
