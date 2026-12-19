import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import SmartImage from "@/components/ui/smart-image";

interface ProductCardProps {
  image: string;
  title: string;
  description: string;
  price?: string;
  slug?: string;
}

const ProductCard = ({ image, title, description, price, slug }: ProductCardProps) => {
  const { addItem } = useCart();

  const handleAddToCart = () => {
    if (slug && price) {
      addItem({ slug, title, price, image });
    }
  };

  return (
    <div className="group bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border border-border flex flex-col h-full">
      <Link to={slug ? `/shop/${slug}` : "/shop"} className="block">
        <div className="aspect-[4/3] overflow-hidden">
          <SmartImage
            src={image}
            alt={title}
            wrapperClassName="h-full w-full"
            imageClassName="group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      </Link>
      <div className="p-3 sm:p-4 flex flex-col flex-1">
        <h3 className="font-display font-semibold text-foreground text-base mb-1.5">{title}</h3>
        <p className="text-muted-foreground text-xs leading-relaxed mb-2 flex-1">{description}</p>
        {price && <p className="font-display font-bold text-leaf-text text-base mb-2">{price}</p>}
        <button
          onClick={handleAddToCart}
          className="inline-block rounded-lg bg-cta px-4 py-1.5 font-display text-[0.9rem] font-semibold text-cta-foreground transition-colors hover:bg-cta/85"
        >
          הוסף לעגלה 🐾
        </button>
      </div>
    </div>
  );
};

export default ProductCard;

