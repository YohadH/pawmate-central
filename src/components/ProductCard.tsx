import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";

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
    <div className="group bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border border-border">
      <Link to={slug ? `/shop/${slug}` : "/shop"} className="block">
        <div className="aspect-square overflow-hidden">
          <img
            src={image}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      </Link>
      <div className="p-4 sm:p-5">
        <h3 className="font-display font-semibold text-foreground text-lg mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed mb-3">{description}</p>
        {price && <p className="font-display font-bold text-accent text-lg mb-3">{price}</p>}
        <button
          onClick={handleAddToCart}
          className="inline-block bg-cta text-cta-foreground px-5 py-2 rounded-lg text-sm font-display font-semibold hover:bg-cta/85 transition-colors"
        >
          הוסף לעגלה 🐾
        </button>
      </div>
    </div>
  );
};

export default ProductCard;
