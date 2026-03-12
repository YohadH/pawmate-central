import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { contentStore } from "@/lib/contentStore";

interface WishlistContextType {
  wishlist: string[]; // provider IDs
  toggleWishlist: (providerId: string) => void;
  isInWishlist: (providerId: string) => boolean;
  totalWishlist: number;
}

const WishlistContext = createContext<WishlistContextType | null>(null);
const WISHLIST_KEY = "services_wishlist";

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
  const [wishlist, setWishlist] = useState<string[]>([]);

  useEffect(() => {
    contentStore.get<string[]>(WISHLIST_KEY).then((w) => {
      if (w) setWishlist(w);
    });
  }, []);

  const toggleWishlist = (providerId: string) => {
    setWishlist((prev) => {
      const next = prev.includes(providerId)
        ? prev.filter((id) => id !== providerId)
        : [...prev, providerId];
      contentStore.set(WISHLIST_KEY, next);
      return next;
    });
  };

  const isInWishlist = (providerId: string) => wishlist.includes(providerId);

  return (
    <WishlistContext.Provider value={{ wishlist, toggleWishlist, isInWishlist, totalWishlist: wishlist.length }}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be inside WishlistProvider");
  return ctx;
};
