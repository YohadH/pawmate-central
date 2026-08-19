import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { ReactNode } from "react";
import { CartProvider, useCart } from "@/contexts/CartContext";

const wrapper = ({ children }: { children: ReactNode }) => (
  <CartProvider>{children}</CartProvider>
);

const sampleItem = {
  slug: "premium-dog-food",
  title: "מזון פרימיום לכלבים",
  price: "₪120",
  image: "/img/food.jpg",
};

describe("CartContext persistence (PAW-DEF-012)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("persists the cart across a full remount (simulated page reload)", () => {
    // First mount: add an item.
    const first = renderHook(() => useCart(), { wrapper });
    act(() => {
      first.result.current.addItem(sampleItem);
    });
    expect(first.result.current.items).toHaveLength(1);
    expect(first.result.current.totalItems).toBe(1);

    // Tear the tree down — this is what a page reload / hard nav to /checkout does
    // to React state. Without persistence, the next mount would start empty.
    first.unmount();

    // Second mount (fresh React state, same localStorage) = the reloaded page.
    const second = renderHook(() => useCart(), { wrapper });
    expect(second.result.current.items).toHaveLength(1);
    expect(second.result.current.items[0].slug).toBe("premium-dog-food");
    expect(second.result.current.totalItems).toBe(1);
    expect(second.result.current.totalPrice).toBe(120);
  });

  it("writes the cart to localStorage so it survives reload", () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    act(() => {
      result.current.addItem(sampleItem);
    });
    const raw = window.localStorage.getItem("pawmate_cart");
    expect(raw).toBeTruthy();
    const stored = JSON.parse(raw!);
    expect(stored).toHaveLength(1);
    expect(stored[0].slug).toBe("premium-dog-food");
    expect(stored[0].quantity).toBe(1);
  });

  it("clearCart empties the persisted cart too", () => {
    const first = renderHook(() => useCart(), { wrapper });
    act(() => {
      first.result.current.addItem(sampleItem);
    });
    act(() => {
      first.result.current.clearCart();
    });
    first.unmount();

    const second = renderHook(() => useCart(), { wrapper });
    expect(second.result.current.items).toHaveLength(0);
  });

  it("ignores corrupt localStorage instead of crashing", () => {
    window.localStorage.setItem("pawmate_cart", "{not valid json");
    const { result } = renderHook(() => useCart(), { wrapper });
    expect(result.current.items).toHaveLength(0);
  });

  it("increments quantity across reload for the same item", () => {
    const first = renderHook(() => useCart(), { wrapper });
    act(() => {
      first.result.current.addItem(sampleItem);
      first.result.current.addItem(sampleItem);
    });
    expect(first.result.current.items[0].quantity).toBe(2);
    first.unmount();

    const second = renderHook(() => useCart(), { wrapper });
    expect(second.result.current.items[0].quantity).toBe(2);
    expect(second.result.current.totalItems).toBe(2);
    expect(second.result.current.totalPrice).toBe(240);
  });
});
